import { join, resolve } from "node:path";
import { h } from "preact";
import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { pageQuizOf } from "../../src/build/page";
import { loadQuiz } from "../../src/cli/load";
import { bundleHash } from "../../src/core/bundle/hash";
import { enPage } from "../../src/core/i18n/en";
import { viPage } from "../../src/core/i18n/vi";
import { App } from "../../src/page/App";
import "../../src/page/bundle/register";
import { papersOf } from "../../src/page/bundle/info";
import type { PageBundle, PageData } from "../../src/page/data";
import { statusFor } from "../../src/page/status";
import { createStore, type Store } from "../../src/page/store";

/**
 * The `exam` sitting and the finished course (step 9, slice 9c): one clock with one absolute deadline, Submit all, the
 * overall score, Retry missed after the sitting, taking the sitting again; the finished course in every mode; G30's
 * fourth tile and G33's colour. The clock and the storage are injected: no real timers.
 */
const root = resolve(import.meta.dirname, "..", "..");
const fixture = (...path: string[]) => {
  const loaded = loadQuiz(join(root, "test", "fixtures", "bundle", ...path));
  if (loaded.quiz === null || loaded.hash === null) throw new Error(`${path.join("/")} does not load`);
  return { quiz: loaded.quiz, hash: loaded.hash, assets: loaded.assets };
};
const a = fixture("papers", "a.md");
const b = fixture("papers", "b.md");
const essay = fixture("page", "essay.md");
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
const HOUR = 3600;

type Page = { store: Store; clock: { now: number }; memory: Memory };

function page(
  papers: Paper[],
  mode: PageBundle["mode"],
  extra: Partial<PageBundle> = {},
  memory = new Memory(),
  at = T0,
): Page {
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
  const clock = { now: at };
  let hash = "";
  const location = {
    get hash() {
      return hash;
    },
    set hash(value: string) {
      hash = value;
    },
    replace: (url: string) => {
      hash = url === "#" ? "" : url;
    },
  };
  const store = createStore(data, { storage: () => memory as unknown as Storage, now: () => clock.now, location });
  store.restore();
  return { store, clock, memory };
}

const state = (p: Page, id: string) => {
  const s = p.store.quizzes.get(id);
  if (!s) throw new Error(id);
  return s;
};
const right = (p: Page, id: string) => {
  p.store.dispatch(id, { type: "answer", question: "closest", answer: { choice: 0 } });
  p.store.dispatch(id, { type: "answer", question: "star", answer: { value: true } });
};
const take = (p: Page, id: string) => {
  if (state(p, id).attempt.value.phase === "submitted") p.store.newAttempt(id);
  p.store.start(id);
  right(p, id);
  p.store.submit(id);
};
const html = (p: Page) => renderToString(h(App, { store: p.store }));

describe("the exam sitting's clock (G5)", () => {
  it("Start starts every paper at once on one deadline, and opens the first paper", () => {
    const p = page([a, b], "exam", { timeLimit: HOUR });
    expect(p.store.running.value).toBe(false);
    p.store.startSitting();
    expect([state(p, "a").attempt.value.phase, state(p, "b").attempt.value.phase]).toEqual(["answering", "answering"]);
    expect([state(p, "a").startedAt, state(p, "b").startedAt]).toEqual([T0, T0]);
    expect(p.store.paper.value).toBe("a");
    expect(p.store.running.value).toBe(true);
    // the clock runs on every paper, whichever is on show
    p.clock.now = T0 + 600_000;
    p.store.tick();
    expect([state(p, "a").elapsed.value, state(p, "b").elapsed.value]).toEqual([600, 600]);
    // the status line says it is the sitting's
    const s = state(p, "b");
    const line = statusFor({
      page: s.page,
      attempt: s.attempt.value,
      elapsed: s.elapsed.value,
      sectionSeconds: {},
      current: null,
      fullscreenClock: null,
      sitting: true,
    });
    expect(line[0]?.text).toBe("Sitting 50:00 left");
    expect(papersOf(p.store)[1]?.text).toBe("0 of 2 answered · on the sitting's clock");
  });

  it("a reload resumes the sitting with the time used; the deadline is absolute", () => {
    const p = page([a, b], "exam", { timeLimit: HOUR });
    p.store.startSitting();
    right(p, "b");
    const later = page([a, b], "exam", { timeLimit: HOUR }, p.memory, T0 + 1_200_000);
    expect(state(later, "b").attempt.value.phase).toBe("answering");
    expect(state(later, "b").elapsed.value).toBe(1200);
    expect(state(later, "b").attempt.value.state.answers.closest).toEqual({ choice: 0 });
    expect(later.store.running.value).toBe(true);
  });

  it("the deadline submits every paper as of the deadline, with the timed-out note; the page closed too", () => {
    const p = page([a, b], "exam", { timeLimit: HOUR });
    p.store.startSitting();
    right(p, "a");
    p.clock.now = T0 + HOUR * 1000 + 3000;
    p.store.tick();
    for (const id of ["a", "b"]) {
      const attempt = state(p, id).attempt.value;
      expect(attempt.phase).toBe("submitted");
      expect(attempt.state.timedOut).toBe(true);
      expect(attempt.state.timeUsed).toBe(HOUR);
    }
    expect(state(p, "a").attempt.value.state.submittedAt).toBe(state(p, "b").attempt.value.state.submittedAt);
    expect(p.store.finished.value).toBe(true);
    expect(p.store.running.value).toBe(false);
    // closed past the deadline: opened again, every paper is submitted at once
    const q = page([a, b], "exam", { timeLimit: HOUR });
    q.store.startSitting();
    const reopened = page([a, b], "exam", { timeLimit: HOUR }, q.memory, T0 + 2 * HOUR * 1000);
    expect([
      state(reopened, "a").attempt.value.state.timedOut,
      state(reopened, "b").attempt.value.state.timedOut,
    ]).toEqual([true, true]);
    expect(reopened.store.finished.value).toBe(true);
  });
});

describe("one Submit (G6) and the overall score (G7, G27)", () => {
  it("Submit all submits every paper together and the home shows the overall card", () => {
    const p = page([a, b], "exam", { timeLimit: HOUR });
    p.store.startSitting();
    right(p, "a");
    p.clock.now = T0 + 300_000;
    p.store.tick();
    // no paper has a Submit of its own: the bar has Submit all
    p.store.go("b");
    const open = html(p);
    expect(open).toContain('data-action="submit-all"');
    expect(open).not.toContain('data-action="submit"');
    p.store.submitAll();
    expect(state(p, "b").attempt.value.state.timedOut).toBe(false);
    expect(p.store.paper.value).toBeNull();
    expect(p.store.finished.value).toBe(true);
    const done = html(p);
    expect(done).toContain("data-overall");
    expect(done).toContain("The sitting is over");
    // the score is said once, not as a line under the title (G38)
    expect(done).not.toContain("points, 50% overall");
    expect(done).not.toContain("fm-overall-line");
    expect(done).toContain("05:00 / 1:00:00");
    expect(done).toContain('data-action="sitting-again"');
    // no overall pass mark; Review on each card, no Take again under exam
    expect(done).not.toContain("Goal");
    expect(done).not.toContain('data-action="take-again"');
  });

  it("pending points are shown as on a single quiz's results card", () => {
    const p = page([essay, a], "exam", { timeLimit: HOUR });
    p.store.startSitting();
    p.store.dispatch("essay", { type: "answer", question: "closest", answer: { choice: 0 } });
    p.store.dispatch("essay", { type: "answer", question: "why", answer: { text: "Fusion." } });
    p.store.submitAll();
    const done = html(p);
    expect(done).toMatch(/<i>\d+%\*<\/i>/);
    expect(done).toContain("data-pending-note");
  });

  it("Retry missed after the sitting is untimed practice and never changes it; Take the sitting again mints a new one", () => {
    const p = page([a, b], "exam", { timeLimit: HOUR });
    p.store.startSitting();
    right(p, "a");
    p.store.submitAll();
    const sitting = state(p, "b").sitting;
    const before = p.store.result("b");
    p.store.retry("b");
    expect(state(p, "b").attempt.value.plan.source).toBe("retry");
    expect(p.store.inSitting("b")).toBe(false);
    expect(p.store.running.value).toBe(false);
    right(p, "b");
    p.store.submit("b");
    expect(p.store.finished.value).toBe(true);
    expect(p.store.result("b")?.graded.total.earned).toBe(before?.graded.total.earned);
    // the record outlives a reload
    const reopened = page([a, b], "exam", { timeLimit: HOUR }, p.memory);
    expect(reopened.store.result("b")?.attempt.plan.source).toBe("full");
    // taking the sitting again (G39): a new sitting, every paper new, the home shown with the sitting not started
    p.store.newSitting();
    expect(p.store.paper.value).toBeNull();
    expect(p.store.finished.value).toBe(false);
    expect(p.store.running.value).toBe(false);
    expect([state(p, "a").attempt.value.phase, state(p, "b").attempt.value.phase]).toEqual(["start", "start"]);
    expect(state(p, "a").startedAt).toBeNull();
    // Start begins the clock
    p.store.startSitting();
    expect(state(p, "a").sitting).not.toBe(sitting);
    expect(state(p, "a").attempt.value.state.answers).toEqual({});
    expect(p.store.running.value).toBe(true);
  });
});

describe("the finished course in every mode (G18, G35, G36)", () => {
  it("free: every paper submitted shows Course's card and a card per paper; Take again starts a new sitting", () => {
    const p = page([a, b], "free");
    take(p, "a");
    expect(p.store.finished.value).toBe(false);
    take(p, "b");
    expect(p.store.finished.value).toBe(true);
    const done = html(p);
    expect(done).toContain("Every paper is submitted");
    expect(done).toContain("2 of 2 submitted");
    expect(done).not.toContain('data-action="sitting-again"');
    expect(done.match(/data-action="take-again"/g)?.length).toBe(2);
    // every question a square of its paper's map
    expect(done.match(/class="fm-cell" data-cell=/g)?.length).toBe(4);
    const sitting = state(p, "a").sitting;
    p.store.again("a");
    expect(state(p, "a").attempt.value.phase).toBe("answering");
    expect(state(p, "a").sitting).not.toBe(sitting);
    expect(p.store.paper.value).toBe("a");
    expect(p.store.finished.value).toBe(false);
  });

  it("level: finished too, the score in the pass colour only at the share that opens the next (G33)", () => {
    const p = page([a, b], "level", { unlock: 80 });
    p.store.start("a");
    p.store.dispatch("a", { type: "answer", question: "closest", answer: { choice: 0 } });
    p.store.submit("a");
    // 50% is under 80%: the text colour
    expect(papersOf(p.store)[0]?.pass).toBe(false);
    take(p, "a");
    expect(papersOf(p.store)[0]?.pass).toBe(true);
    take(p, "b");
    expect(p.store.finished.value).toBe(true);
  });
});

describe("the home's fourth tile (G30)", () => {
  it("free: Time in all, a dash when no paper is timed; level: To unlock; exam: Time limit", () => {
    expect(html(page([a, b], "free"))).toMatch(/Time in all<\/span><span class="fm-tile-value">–/);
    expect(html(page([a, b], "level", { unlock: 80 }))).toMatch(/To unlock<\/span><span class="fm-tile-value">80%/);
    expect(html(page([a, b], "level", { unlock: "done" }))).toMatch(
      /To unlock<\/span><span class="fm-tile-value">Submit/,
    );
    expect(html(page([a, b], "exam", { timeLimit: HOUR }))).toMatch(
      /Time limit<\/span><span class="fm-tile-value">1 h/,
    );
  });
});

describe("a paper's result in the sitting is its last whole submit (step 10, G12)", () => {
  const parted = fixture("papers", "parted.md");
  const planOf = (p: Page, id: string) => p.store.record.value[id]?.attempt.plan.source;

  it("a one-part attempt submitted after the whole paper changes neither the record nor the paper's card", () => {
    const p = page([parted, b], "free");
    p.store.start("parted");
    p.store.dispatch("parted", { type: "answer", question: "closest", answer: { choice: 0 } });
    p.store.dispatch("parted", { type: "answer", question: "star", answer: { value: true } });
    p.store.submit("parted");
    expect(planOf(p, "parted")).toBe("full");
    expect(p.store.result("parted")?.graded.total.earned).toBe(2);
    // one part, nothing answered
    p.store.newAttempt("parted");
    p.store.start("parted", { part: "one" });
    p.store.submit("parted");
    expect(state(p, "parted").attempt.value.plan.source).toBe("section");
    expect(planOf(p, "parted")).toBe("full");
    expect(p.store.result("parted")?.graded.total.earned).toBe(2);
    expect(p.store.submitted.value).toEqual(["parted"]);
    // and a reload keeps it
    const again = page([parted, b], "free", {}, p.memory);
    expect(again.store.record.value.parted?.attempt.plan.source).toBe("full");
  });

  it("a paper submitted only as one part is not in the record, nor in the papers submitted, and the course is not finished", () => {
    const p = page([parted, b], "free");
    p.store.start("parted", { part: "one" });
    p.store.dispatch("parted", { type: "answer", question: "closest", answer: { choice: 0 } });
    p.store.submit("parted");
    expect(p.store.record.value.parted).toBeUndefined();
    expect(p.store.submitted.value).toEqual([]);
    take(p, "b");
    expect(p.store.finished.value).toBe(false);
    expect(p.store.submitted.value).toEqual(["b"]);
  });
});

describe("a paper's home row after a one-part attempt (step 10, G15)", () => {
  const parted = fixture("papers", "parted.md");
  const row = (p: Page) => {
    const x = papersOf(p.store)[0];
    if (x === undefined) throw new Error("no row");
    return x;
  };
  /** the whole paper, both answers right (2 of 2) */
  const whole = (p: Page) => {
    if (state(p, "parted").attempt.value.phase === "submitted") p.store.newAttempt("parted");
    p.store.start("parted");
    p.store.dispatch("parted", { type: "answer", question: "closest", answer: { choice: 0 } });
    p.store.dispatch("parted", { type: "answer", question: "star", answer: { value: true } });
    p.store.submit("parted");
  };
  /** part two alone, answered wrong (0 of 1) */
  const partTwo = (p: Page) => {
    if (state(p, "parted").attempt.value.phase === "submitted") p.store.newAttempt("parted");
    p.store.start("parted", { part: "two" });
    p.store.dispatch("parted", { type: "answer", question: "star", answer: { value: false } });
    p.store.submit("parted");
  };

  it("never taken: not started, no second line", () => {
    const p = page([parted, b], "level", { unlock: 80 });
    expect([row(p).text, row(p).part, row(p).pass]).toEqual(["Not started", null, false]);
  });

  it("whole only: the whole result, no second line, in the pass colour", () => {
    const p = page([parted, b], "level", { unlock: 80 });
    whole(p);
    expect([row(p).text, row(p).part, row(p).pass]).toEqual(["Submitted · 100%", null, true]);
  });

  it("one part only (G18): Not started over the part's score, not done, its ring not the done disc, no pass colour", () => {
    const p = page([parted, b], "level", { unlock: 80 });
    partTwo(p);
    expect([row(p).text, row(p).part, row(p).pass, row(p).done]).toEqual(["Not started", "Part 2 · 0%", false, false]);
    expect(row(p).parts.every((q) => q.got === 0)).toBe(true);
    expect(p.store.record.value.parted).toBeUndefined();
    // the row says both on the page, and a reload keeps it
    expect(html(p)).toContain('<span class="fm-home-part">Part 2 · 0%</span>');
    expect(html(p)).not.toContain('data-done="true"');
  });

  it("whole, then a newer part: the whole result on the first line, the part's on the second; the pass colour follows the whole", () => {
    const p = page([parted, b], "level", { unlock: 80 });
    whole(p);
    partTwo(p);
    expect([row(p).text, row(p).part, row(p).pass]).toEqual(["Submitted · 100%", "Part 2 · 0%", true]);
    // the row says it on the page, and a reload keeps it
    expect(html(p)).toContain('<span class="fm-home-part">Part 2 · 0%</span>');
    const again = page([parted, b], "level", { unlock: 80 }, p.memory);
    expect([row(again).text, row(again).part]).toEqual(["Submitted · 100%", "Part 2 · 0%"]);
  });

  it("a part, then a newer whole: the whole result alone", () => {
    const p = page([parted, b], "level", { unlock: 80 });
    partTwo(p);
    whole(p);
    expect([row(p).text, row(p).part]).toEqual(["Submitted · 100%", null]);
  });

  it("the second line has its words in Vietnamese", () => {
    expect(viPage.bundle.partScore(2, "60")).toBe("Phần 2 · 60%");
    expect(enPage.bundle.partScore(2, "60")).toBe("Part 2 · 60%");
  });
});

describe("a sitting partly saved (step 10, G13)", () => {
  const lose = (p: Page, id: string) => {
    const key = `fullmark:v1:course/${id}:${state(p, id).page.hash}:attempt`;
    expect(p.memory.getItem(key)).not.toBeNull();
    p.memory.removeItem(key);
  };

  it("a paper whose saved attempt is gone counts as started at the sitting's start, so Submit all ends the sitting whole", () => {
    const p = page([a, b], "exam", { timeLimit: HOUR });
    p.store.startSitting();
    right(p, "a");
    lose(p, "b");
    const later = page([a, b], "exam", { timeLimit: HOUR }, p.memory, T0 + 600_000);
    // the lost paper is answering, on the sitting's clock, with no answers
    expect(state(later, "b").attempt.value.phase).toBe("answering");
    expect(state(later, "b").startedAt).toBe(T0);
    expect(state(later, "b").elapsed.value).toBe(600);
    expect(state(later, "b").attempt.value.state.answers).toEqual({});
    expect(state(later, "a").attempt.value.state.answers.closest).toEqual({ choice: 0 });
    expect(later.store.running.value).toBe(true);
    later.store.submitAll();
    expect(later.store.finished.value).toBe(true);
    expect(later.store.running.value).toBe(false);
    expect(later.store.result("a")?.graded.total.earned).toBe(2);
    expect(later.store.result("b")?.graded.total.earned).toBe(0);
    expect([...later.store.submitted.value].sort()).toEqual(["a", "b"]);
  });

  it("the deadline, passed while the page was closed, ends the sitting whole too", () => {
    const p = page([a, b], "exam", { timeLimit: HOUR });
    p.store.startSitting();
    right(p, "a");
    lose(p, "b");
    const later = page([a, b], "exam", { timeLimit: HOUR }, p.memory, T0 + 2 * HOUR * 1000);
    later.store.tick();
    expect([state(later, "a").attempt.value.phase, state(later, "b").attempt.value.phase]).toEqual([
      "submitted",
      "submitted",
    ]);
    expect(state(later, "b").attempt.value.state.timedOut).toBe(true);
    expect(later.store.finished.value).toBe(true);
  });

  it("the other papers' answers are kept, a sitting not started stays not started, and a finished one stays finished", () => {
    const fresh = page([a, b], "exam", { timeLimit: HOUR });
    expect([state(fresh, "a").attempt.value.phase, state(fresh, "b").attempt.value.phase]).toEqual(["start", "start"]);
    const p = page([a, b], "exam", { timeLimit: HOUR });
    p.store.startSitting();
    right(p, "a");
    lose(p, "b");
    const later = page([a, b], "exam", { timeLimit: HOUR }, p.memory, T0 + 1000);
    expect(state(later, "a").attempt.value.state.answers.star).toEqual({ value: true });
    later.store.submitAll();
    const done = page([a, b], "exam", { timeLimit: HOUR }, later.memory, T0 + 2000);
    expect(done.store.finished.value).toBe(true);
    expect([state(done, "a").attempt.value.phase, state(done, "b").attempt.value.phase]).toEqual([
      "submitted",
      "submitted",
    ]);
  });
});
