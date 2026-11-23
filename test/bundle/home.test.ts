import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { pageQuizOf } from "../../src/build/page";
import { loadQuiz } from "../../src/cli/load";
import { bundleHash } from "../../src/core/bundle/hash";
import type { GradedQuestion } from "../../src/core/grade";
import { papersOf } from "../../src/page/bundle/info";
import { arcsOf, fragmentOf, isOpen, opens, paperOfFragment } from "../../src/page/bundle/logic";
import type { PageBundle, PageData } from "../../src/page/data";
import { createStore, type Store } from "../../src/page/store";

/**
 * A bundle page's own state (step 9, slice 9b): unlocking under `level`, the sitting under `free` and `level`, the
 * clocks of the papers, the fragment of each view. The clock and the storage are injected: no real timers.
 */
const root = resolve(import.meta.dirname, "..", "..");
const fixture = (...path: string[]) => {
  const loaded = loadQuiz(join(root, "test", "fixtures", "bundle", ...path));
  if (loaded.quiz === null || loaded.hash === null) throw new Error(`${path.join("/")} does not load`);
  return { quiz: loaded.quiz, hash: loaded.hash, assets: loaded.assets };
};
const a = fixture("papers", "a.md");
const b = fixture("papers", "b.md");
const timed = fixture("papers", "exam-timed.md");
const essay = fixture("page", "essay.md");
const onlyEssay = fixture("page", "only-essay.md");
type Paper = typeof a;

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

const T0 = Date.UTC(2026, 10, 24, 3, 0, 0);

/** A place for the fragment, as the window's `location` is: assigning `hash` adds a step, `replace` does not. */
class Place {
  hash = "";
  steps: string[] = [];
  replace(url: string) {
    this.hash = url === "#" ? "" : url;
  }
  set(hash: string) {
    this.hash = hash;
    this.steps.push(hash);
  }
}

type Page = { store: Store; clock: { now: number }; memory: Memory; place: Place };

function page(papers: Paper[], mode: PageBundle["mode"], extra: Partial<PageBundle> = {}, memory = new Memory()): Page {
  const bundle: PageBundle = {
    id: "course",
    title: "The course",
    mode,
    hash: bundleHash(
      mode,
      papers.map((p) => p.hash),
    ),
    ...extra,
  };
  const data: PageData = { version: 1, quizzes: papers.map((p) => pageQuizOf(p)), bundle };
  const clock = { now: T0 };
  const place = new Place();
  const location = {
    get hash() {
      return place.hash;
    },
    set hash(h: string) {
      place.set(h === "" ? "" : `#${h.replace(/^#/, "")}`);
    },
    replace: (url: string) => place.replace(url),
  };
  const store = createStore(data, { storage: () => memory as unknown as Storage, now: () => clock.now, location });
  store.restore();
  return { store, clock, memory, place };
}

const state = (p: Page, id: string) => {
  const s = p.store.quizzes.get(id);
  if (!s) throw new Error(id);
  return s;
};
/** Starts a paper, gives `closest` (right or wrong) and `star` if asked, and submits it. */
function take(p: Page, id: string, right: { closest?: boolean; star?: boolean } = {}) {
  if (state(p, id).attempt.value.phase === "submitted") p.store.newAttempt(id);
  p.store.start(id);
  if (right.closest !== undefined) {
    p.store.dispatch(id, { type: "answer", question: "closest", answer: { choice: right.closest ? 0 : 1 } });
  }
  if (right.star !== undefined)
    p.store.dispatch(id, { type: "answer", question: "star", answer: { value: right.star } });
  p.store.submit(id);
}

describe("unlocking under level (G9, G26)", () => {
  it("unlock: done opens the next paper on any submit, and the state is kept in the page's storage", () => {
    const p = page([a, b, essay], "level", { unlock: "done" });
    expect([p.store.unlocked("a"), p.store.unlocked("b"), p.store.unlocked("essay")]).toEqual([true, false, false]);
    take(p, "a");
    expect([p.store.unlocked("b"), p.store.unlocked("essay")]).toEqual([true, false]);
    expect(p.memory.getItem("fullmark:v1:course/:unlock")).toBe('["a"]');
    // a second visit reads it back; clearing the storage locks it again (a learning aid, never a control)
    expect(page([a, b, essay], "level", { unlock: "done" }, p.memory).store.unlocked("b")).toBe(true);
    expect(page([a, b, essay], "level", { unlock: "done" }).store.unlocked("b")).toBe(false);
  });

  it("unlock: 80% needs 80% of the automatically graded points; a lower retake never relocks", () => {
    const p = page([a, b], "level", { unlock: 80 });
    take(p, "a", { closest: true, star: false });
    expect(p.store.unlocked("b")).toBe(false);
    take(p, "a", { closest: true, star: true });
    expect(p.store.unlocked("b")).toBe(true);
    take(p, "a", { closest: false });
    expect(state(p, "a").graded.value?.total.earned).toBe(0);
    expect(p.store.unlocked("b")).toBe(true);
  });

  it("points waiting for a grader are left out of both sides, and the home says so", () => {
    const p = page([essay, a], "level", { unlock: 80 });
    // the essay is answered and waits: the single question alone counts, right
    p.store.start("essay");
    p.store.dispatch("essay", { type: "answer", question: "closest", answer: { choice: 0 } });
    p.store.dispatch("essay", { type: "answer", question: "why", answer: { text: "It shines by fusion." } });
    expect(papersOf(p.store)[1]?.why).toBe("Opens at 80% on Paper essay · points waiting for a grader do not count");
    p.store.submit("essay");
    expect(state(p, "essay").graded.value?.total.pending).toBe(4);
    expect(p.store.unlocked("a")).toBe(true);
    // the same with the single question wrong: 0% of what was graded
    const q = page([essay, a], "level", { unlock: 80 });
    take(q, "essay", { closest: false });
    expect(q.store.unlocked("a")).toBe(false);
  });

  it("a paper with no automatically graded points opens the next on submit, and the home says so", () => {
    const p = page([onlyEssay, a], "level", { unlock: 80 });
    expect(papersOf(p.store)[1]?.why).toBe(
      "Opens when Paper only-essay is submitted · points waiting for a grader do not count",
    );
    take(p, "only-essay");
    expect(p.store.unlocked("a")).toBe(true);
  });

  it("a retry of the missed questions is no submit of the paper: it opens nothing", () => {
    const p = page([a, b], "level", { unlock: 80 });
    take(p, "a", { closest: false, star: false });
    p.store.retry("a", "retry1");
    p.store.dispatch("a", { type: "answer", question: "closest", answer: { choice: 0 } });
    p.store.dispatch("a", { type: "answer", question: "star", answer: { value: true } });
    p.store.submit("a");
    expect(state(p, "a").graded.value?.total.earned).toBe(2);
    expect(p.store.unlocked("b")).toBe(false);
  });

  it("the pure rules", () => {
    const q = (earned: number, points: number, type = "single") =>
      ({ type, points, earned, status: "correct" }) as unknown as GradedQuestion;
    expect(opens("done", [q(0, 5)])).toBe(true);
    expect(opens(80, [q(4, 5), q(0, 10, "essay")])).toBe(true);
    expect(opens(80, [q(3.9, 5)])).toBe(false);
    expect(opens(80, [q(0, 4, "essay")])).toBe(true);
    const level: PageBundle = { id: "c", title: "c", mode: "level", hash: "h" };
    expect([0, 1, 2].map((i) => isOpen(level, ["x", "y", "z"], ["x"], i))).toEqual([true, true, false]);
    expect(isOpen({ ...level, mode: "free" }, ["x", "y"], [], 1)).toBe(true);
  });
});

describe("the sitting under free and level (section 4, G22)", () => {
  it("begins with the first Start, holds while papers are retaken, and begins again once every paper was submitted", () => {
    const p = page([a, b], "free");
    take(p, "a");
    const first = p.memory.getItem("fullmark:v1:course/:sitting");
    expect(first).toMatch(/^[a-z0-9]{16}$/);
    // a paper retaken before every paper is submitted keeps the sitting
    take(p, "a");
    expect(p.store.bundleStamp("a")?.sitting).toBe(first);
    take(p, "b");
    expect(p.store.bundleStamp("b")?.sitting).toBe(first);
    expect(JSON.parse(p.memory.getItem("fullmark:v1:course/:submitted") ?? "[]").sort()).toEqual(["a", "b"]);
    // every paper is submitted: starting one again begins a new sitting; the other paper's file keeps its own
    take(p, "a");
    const second = p.store.bundleStamp("a")?.sitting;
    expect(second).toMatch(/^[a-z0-9]{16}$/);
    expect(second).not.toBe(first);
    expect(p.store.bundleStamp("b")?.sitting).toBe(first);
    expect(p.memory.getItem("fullmark:v1:course/:submitted")).toBe('["a"]');
    // a second visit gives each paper the sitting its attempt began in
    const again = page([a, b], "free", {}, p.memory);
    expect(again.store.bundleStamp("a")?.sitting).toBe(second);
    expect(again.store.bundleStamp("b")?.sitting).toBe(first);
  });
});

describe("the clocks under free and level (G4)", () => {
  it("a timed paper keeps running on another paper, and is submitted at its deadline while that one is open", () => {
    const p = page([timed, a], "free");
    p.store.start("exam-timed");
    p.store.go("exam-timed");
    p.clock.now = T0 + 60_000;
    p.store.start("a");
    p.store.go("a");
    p.clock.now = T0 + 300_000;
    p.store.tick();
    expect(state(p, "exam-timed").elapsed.value).toBe(300);
    expect(papersOf(p.store)[0]?.text).toBe("0 of 2 answered · 05:00 left");
    p.clock.now = T0 + 601_000;
    p.store.tick();
    const t = state(p, "exam-timed");
    expect(t.attempt.value.phase).toBe("submitted");
    expect(t.attempt.value.state.timedOut).toBe(true);
    expect(t.attempt.value.state.timeUsed).toBe(600);
    // the learner stays where they are; the timed paper shows as submitted on the home
    expect(p.store.paper.value).toBe("a");
    expect(state(p, "a").attempt.value.phase).toBe("answering");
    expect(papersOf(p.store)[0]?.text).toBe("Submitted · 0%");
  });

  it("an untimed paper counts its time only while it is the paper on show", () => {
    const p = page([a, b], "free");
    p.store.start("a");
    p.store.go("a");
    p.store.start("b");
    p.store.go("b");
    p.clock.now = T0 + 10_000;
    p.store.tick();
    expect(state(p, "b").elapsed.value).toBe(10);
    expect(state(p, "a").elapsed.value).toBe(0);
  });

  it("an attempt in progress goes on after a reload: no paper waits at a start screen", () => {
    const p = page([timed, a], "free");
    p.store.start("exam-timed");
    p.store.dispatch("exam-timed", { type: "answer", question: "closest", answer: { choice: 0 } });
    p.clock.now = T0 + 120_000;
    const again = page([timed, a], "free", {}, p.memory);
    const t = state(again, "exam-timed");
    expect(t.attempt.value.phase).toBe("answering");
    expect(t.resume.value).toBeNull();
    expect(again.store.paper.value).toBeNull();
    again.clock.now = T0 + 600_000;
    again.store.tick();
    expect(t.attempt.value.phase).toBe("submitted");
  });
});

describe("the fragment of each view (G25)", () => {
  it("a paper shown is #<quiz id>, a step in the history; the home has none; a paper not started opens the home on it", () => {
    const p = page([a, b], "free");
    p.store.go("a");
    expect(p.store.paper.value).toBeNull();
    expect(p.store.chosen.value).toBe("a");
    expect(p.place.hash).toBe("");
    p.store.start("a");
    p.store.go("a");
    expect(p.store.paper.value).toBe("a");
    expect(p.place.hash).toBe("#a");
    p.store.go(null);
    expect(p.place.hash).toBe("");
    expect(p.place.steps).toEqual(["#a", ""]);
    // Back: the browser's own fragment names the paper; it is shown, and no step is added
    p.place.hash = "#a";
    p.store.go("a", false);
    expect(p.store.paper.value).toBe("a");
    expect(p.place.steps).toEqual(["#a", ""]);
    // a link to a paper that cannot show is replaced by the home's, not added
    p.place.hash = "#b";
    p.store.go("b", false);
    expect(p.store.paper.value).toBeNull();
    expect(p.place.hash).toBe("");
    expect(p.place.steps).toEqual(["#a", ""]);
  });

  it("under level a locked paper never shows, whatever the link", () => {
    const p = page([a, b], "level", { unlock: "done" });
    p.store.go("b");
    expect(p.store.paper.value).toBeNull();
    expect(p.store.chosen.value).toBe("b");
  });

  it("the pure parts", () => {
    expect(fragmentOf(null)).toBe("");
    expect(fragmentOf("waves")).toBe("#waves");
    expect(paperOfFragment("#waves", ["waves", "drill"])).toBe("waves");
    expect(paperOfFragment("", ["waves"])).toBeNull();
    expect(paperOfFragment("#other", ["waves"])).toBeNull();
    expect(paperOfFragment("#%E0%A4%A", ["waves"])).toBeNull();
  });
});

describe("one sidebar, one set of materials, one sign per paper", () => {
  it("the sidebar is open or closed on every paper at once", () => {
    const p = page([a, b], "free");
    p.store.sidebar("a", true);
    expect(state(p, "b").sidebar.value).toBe(true);
    p.store.paperList.value = true;
    p.store.sidebar("b", false);
    expect(state(p, "a").sidebar.value).toBe(false);
    expect(p.store.paperList.value).toBe(false);
  });

  it("a segmented ring: one arc per part, as long as its share less the gap, filled by its share answered", () => {
    const arcs = arcsOf([
      { n: 6, got: 6 },
      { n: 2, got: 0 },
    ]);
    const ring = 2 * Math.PI * 10;
    expect(arcs).toHaveLength(2);
    const [first, second] = arcs.map((x) => ({
      track: Number(x.track.split(" ")[0]),
      fill: Number(x.fill.split(" ")[0]),
      off: Number(x.off),
    }));
    expect(first?.track).toBeCloseTo(ring * 0.75 - 2.6, 2);
    expect(first?.fill).toBeCloseTo(ring * 0.75 - 2.6, 2);
    expect(second?.track).toBeCloseTo(ring * 0.25 - 2.6, 2);
    expect(second?.fill).toBe(0);
    expect(second?.off).toBeCloseTo(-(ring * 0.75 + 1.3), 2);
  });
});
