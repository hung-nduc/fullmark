import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildPage, type PageOptions, pageQuizOf } from "../../src/build/page";
import { loadQuiz } from "../../src/cli/load";
import { parseResults } from "../../src/core/attempt";
import { bundleHash } from "../../src/core/bundle/hash";
import type { PageBundle, PageData } from "../../src/page/data";
import { createStore, exportFor } from "../../src/page/store";

const root = resolve(import.meta.dirname, "..", "..");
const papers = join(root, "test", "fixtures", "bundle", "papers");

function load(name: string) {
  const loaded = loadQuiz(join(papers, name));
  if (loaded.quiz === null || loaded.hash === null) throw new Error(`${name} does not load`);
  return { quiz: loaded.quiz, hash: loaded.hash, assets: loaded.assets };
}
const a = load("a.md");
const b = load("b.md");
const hashes = [a.hash, b.hash];
const bundle: PageBundle = { id: "course", title: "The course", mode: "free", hash: bundleHash("free", hashes) };

/** A `Storage` in memory, which a second store can share, as a second visit to the page does. */
class Memory {
  items = new Map<string, string>();
  get length() {
    return this.items.size;
  }
  key(i: number) {
    return [...this.items.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.items.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.items.set(k, v);
  }
  removeItem(k: string) {
    this.items.delete(k);
  }
}

const T0 = Date.UTC(2026, 10, 23, 3, 0, 0);
function open(memory: Memory, quizzes: (typeof a)[], withBundle: PageBundle | null, at = T0) {
  const data: PageData = {
    version: 1,
    quizzes: quizzes.map((q) => pageQuizOf(q)),
    ...(withBundle ? { bundle: withBundle } : {}),
  };
  const store = createStore(data, { storage: () => memory as unknown as Storage, now: () => at });
  store.restore();
  return store;
}
const answer = (store: ReturnType<typeof open>, id: string) => {
  store.start(id);
  store.dispatch(id, { type: "answer", question: "closest", answer: { choice: 0 } });
};

describe("a bundle page: the storage keys", () => {
  it("prefixes every key of a paper with the bundle's id", () => {
    const memory = new Memory();
    const store = open(memory, [a, b], bundle);
    answer(store, "a");
    store.sidebar("a", false);
    const keys = [...memory.items.keys()].filter((k) => k !== "fullmark:v1:probe");
    expect(keys.sort()).toEqual(
      [
        `fullmark:v1:course/a:${a.hash}:attempt`,
        `fullmark:v1:course/a:${a.hash}:sidebar`,
        // the sidebar is one for the whole bundle (9b): closing it on one paper closes it on every paper
        `fullmark:v1:course/b:${b.hash}:sidebar`,
        "fullmark:v1:course/:sitting",
      ].sort(),
    );
    expect(keys.some((k) => k.startsWith("fullmark:v1:a:"))).toBe(false);
  });

  it("the same quiz alone and inside a bundle keep two saved attempts apart", () => {
    const memory = new Memory();
    // alone: one answer
    const alone = open(memory, [a], null);
    answer(alone, "a");
    expect([...memory.items.keys()].some((k) => k === `fullmark:v1:a:${a.hash}:attempt`)).toBe(true);
    // in the bundle: nothing to continue, and the single page's attempt is untouched
    const inBundle = open(memory, [a, b], bundle);
    expect(inBundle.quizzes.get("a")?.resume.value).toBeNull();
    expect(inBundle.quizzes.get("a")?.attempt.value.phase).toBe("start");
    answer(inBundle, "a");
    inBundle.dispatch("a", { type: "answer", question: "star", answer: { value: true } });
    // both are there, each with its own answers
    const again = open(memory, [a], null);
    const resumed = again.quizzes.get("a")?.resume.value;
    expect(resumed?.attempt.state.answers).toEqual({ closest: { choice: 0 } });
    // inside a bundle an attempt in progress goes on at once (9b): there is no start screen to continue it from
    const bundled = open(memory, [a, b], bundle).quizzes.get("a")?.attempt.value;
    expect(Object.keys(bundled?.state.answers ?? {}).sort()).toEqual(["closest", "star"]);
  });

  it("the keys of a single-quiz page do not change", () => {
    const memory = new Memory();
    const store = open(memory, [a], null);
    answer(store, "a");
    expect([...memory.items.keys()].filter((k) => k !== "fullmark:v1:probe")).toEqual([
      `fullmark:v1:a:${a.hash}:attempt`,
    ]);
  });
});

describe("a bundle page: the sitting and the export", () => {
  it("mints the sitting when any paper first starts, and keeps it for every paper and every visit", () => {
    const memory = new Memory();
    const store = open(memory, [a, b], bundle);
    expect(memory.getItem("fullmark:v1:course/:sitting")).toBeNull();
    store.start("b");
    const sitting = memory.getItem("fullmark:v1:course/:sitting");
    expect(sitting).toMatch(/^[a-z0-9]{16}$/);
    store.start("a");
    expect(memory.getItem("fullmark:v1:course/:sitting")).toBe(sitting);
    expect(store.bundleStamp("a")).toEqual({ hash: bundle.hash, sitting });
    expect(store.bundleStamp("b")).toEqual({ hash: bundle.hash, sitting });
    // a second visit reads it back
    expect(open(memory, [a, b], bundle).bundleStamp("a")).toEqual({ hash: bundle.hash, sitting });
  });

  it("writes the bundle field into every export: hash and sitting", () => {
    const store = open(new Memory(), [a, b], bundle);
    for (const id of ["a", "b"]) {
      answer(store, id);
      store.submit(id);
    }
    const files = ["a", "b"].map((id) => {
      const state = store.quizzes.get(id);
      if (!state) throw new Error(id);
      return exportFor(state, new Date(2026, 10, 23, 10, 0, 0), store.bundleStamp(id));
    });
    const read = files.map((f) => {
      const r = parseResults(f.text);
      if (!r.ok) throw new Error(r.message);
      return r.results;
    });
    expect(read[0]?.bundle).toEqual({ hash: bundle.hash, sitting: expect.stringMatching(/^[a-z0-9]{16}$/) });
    expect(read[1]?.bundle).toEqual(read[0]?.bundle);
    expect(read.map((r) => r.quizHash)).toEqual(hashes);
  });

  it("a single-quiz export has no bundle key, and a single-quiz store has no stamp", () => {
    const store = open(new Memory(), [a], null);
    answer(store, "a");
    store.submit("a");
    expect(store.bundleStamp("a")).toBeNull();
    const state = store.quizzes.get("a");
    if (!state) throw new Error("a");
    const file = exportFor(state, new Date(), store.bundleStamp("a"));
    expect(Object.keys(JSON.parse(file.text))).not.toContain("bundle");
  });
});

describe("a bundle page: the build", () => {
  const options: PageOptions = {
    runtime: "/* runtime */",
    css: "/* css */",
    builtAt: "2026-11-23T10:00:00+07:00",
    version: "1.3.0-test",
  };
  const dataOf = (html: string): PageData =>
    JSON.parse(/<script type="application\/json" id="fm-data">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? "null");

  it("carries the bundle in the page data, and the bundle's title as the page's", () => {
    const html = buildPage([a, b], { ...options, bundle });
    expect(dataOf(html).bundle).toEqual(bundle);
    expect(dataOf(html).quizzes.map((q) => q.id)).toEqual(["a", "b"]);
    expect(html).toContain("<title>The course</title>");
  });

  it("a page of one quiz has no bundle key at all, and is the page it was without the option", () => {
    const html = buildPage([a], options);
    expect(dataOf(html)).not.toHaveProperty("bundle");
    expect(html).toBe(buildPage([a], { ...options }));
    expect(html).toContain("<title>Paper a</title>");
  });
});
