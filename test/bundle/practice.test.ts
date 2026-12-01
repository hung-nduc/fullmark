import { join, resolve } from "node:path";
import { h } from "preact";
import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { pageQuizOf } from "../../src/build/page";
import { loadQuiz } from "../../src/cli/load";
import { bundleHash } from "../../src/core/bundle/hash";
import { grade } from "../../src/core/grade";
import { App } from "../../src/page/App";
import "../../src/page/bundle/register";
import { PRACTICE } from "../../src/page/bundle/logic";
import { missedAcross, resultsOf } from "../../src/page/bundle/practice";
import { sittingFor } from "../../src/page/bundle/store";
import type { PageBundle, PageData } from "../../src/page/data";
import { bundleKey } from "../../src/page/saved";
import { createStore, type Store } from "../../src/page/store";

/**
 * Retry missed across a course (step 11, slice 11c; TECHNICAL_DESIGN.md, section 8, "Retry missed across a course";
 * G8 to G13): which questions the finished course offers, and the practice, which never touches a paper's attempt,
 * saved state, record or result, the overall score or a `level` lock. The clock and the storage are injected.
 */
const root = resolve(import.meta.dirname, "..", "..");
const fixture = (...path: string[]) => {
  const loaded = loadQuiz(join(root, "test", "fixtures", ...path));
  if (loaded.quiz === null || loaded.hash === null) throw new Error(`${path.join("/")} does not load`);
  return { quiz: loaded.quiz, hash: loaded.hash, assets: loaded.assets };
};
const a = fixture("bundle", "papers", "a.md");
const b = fixture("bundle", "papers", "b.md");
const parted = fixture("bundle", "papers", "parted.md");
const essay = fixture("bundle", "page", "essay.md");
const bank = fixture("page", "parts.md");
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

const T0 = Date.UTC(2026, 11, 1, 3, 0, 0);
const HOUR = 3600;

type Page = { store: Store; clock: { now: number }; memory: Memory; place: { hash: string } };

function page(
  papers: Paper[],
  mode: PageBundle["mode"],
  extra: Partial<PageBundle> = {},
  memory = new Memory(),
  hash = "",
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
  const clock = { now: T0 };
  const place = {
    hash,
    replace(url: string) {
      place.hash = url === "#" ? "" : url;
    },
  };
  const store = createStore(data, {
    storage: () => memory as unknown as Storage,
    now: () => clock.now,
    location: place,
    bytes: (n) => new Uint8Array(n).map((_, i) => (i * 7 + 3) % 256),
  });
  store.restore();
  return { store, clock, memory, place };
}

const state = (p: Page, id: string) => {
  const s = p.store.quizzes.get(id);
  if (!s) throw new Error(id);
  return s;
};
/** "closest" wrong, "star" right, on paper a or b */
const half = (p: Page, id: string) => {
  p.store.dispatch(id, { type: "answer", question: "closest", answer: { choice: 1 } });
  p.store.dispatch(id, { type: "answer", question: "star", answer: { value: true } });
};
const right = (p: Page, id: string) => {
  p.store.dispatch(id, { type: "answer", question: "closest", answer: { choice: 0 } });
  p.store.dispatch(id, { type: "answer", question: "star", answer: { value: true } });
};
const take = (p: Page, id: string, answer: (p: Page, id: string) => void) => {
  p.store.start(id);
  answer(p, id);
  p.store.submit(id);
};
const html = (p: Page) => renderToString(h(App, { store: p.store }));
const missed = (p: Page) => missedAcross(resultsOf(p.store));

/** A finished course of a and b: on a, "closest" wrong; on b, "star" left unanswered. */
function finished(mode: PageBundle["mode"], extra: Partial<PageBundle> = {}): Page {
  const p = page([a, b], mode, extra);
  if (mode === "exam") {
    p.store.startSitting();
    half(p, "a");
    p.store.dispatch("b", { type: "answer", question: "closest", answer: { choice: 0 } });
    p.store.submitAll();
  } else {
    take(p, "a", half);
    take(p, "b", (q, id) => q.store.dispatch(id, { type: "answer", question: "closest", answer: { choice: 0 } }));
  }
  expect(p.store.finished.value).toBe(true);
  return p;
}

/** JSON with its keys sorted, so that an object read back from storage compares with the one written. */
const canon = (value: unknown): string =>
  JSON.stringify(value, (_k, v: unknown) =>
    v !== null && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([x], [y]) => (x < y ? -1 : 1)))
      : v,
  );

/** What the practice must never change: every paper's state, saved keys, record and result, the overall card, locks. */
function untouched(p: Page) {
  const papers = ["a", "b"].filter((id) => p.store.quizzes.has(id));
  return canon({
    attempts: papers.map((id) => state(p, id).attempt.value),
    graded: papers.map((id) => state(p, id).graded.value),
    results: papers.map((id) => p.store.result(id)?.graded.total),
    record: p.store.record.value,
    submitted: p.store.submitted.value,
    reached: p.store.reached.value,
    keys: [...p.memory.items].filter(([k]) => k !== bundleKey("course", PRACTICE)).sort(),
  });
}

describe("which questions (G9, G13)", () => {
  for (const mode of ["free", "level", "exam"] as const) {
    it(`each paper's last whole submit, the questions not fully right, in the course's order: ${mode}`, () => {
      const p = finished(mode, mode === "exam" ? { timeLimit: HOUR } : mode === "level" ? { unlock: "done" } : {});
      expect(missed(p)).toEqual({ missed: ["a/closest", "b/star"], pending: [] });
    });
  }

  it("a paper with a bank draw: the questions of its draw only, in the order it showed them", () => {
    const p = page([bank, a], "free");
    p.store.start("parts");
    p.store.submit("parts");
    take(p, "a", right);
    const plan = state(p, "parts").attempt.value.plan.questions;
    expect(state(p, "parts").attempt.value.plan.source).toBe("bank");
    expect(missed(p).missed).toEqual(plan.map((id) => `parts/${id}`));
    // the bank drew 2 of its 3: the one left out is not offered
    expect(missed(p).missed.filter((id) => id.startsWith("parts/al"))).toHaveLength(2);
  });

  it("a paper with a newer one-part attempt: the whole submit counts, as the paper's card shows it", () => {
    const p = page([parted, a], "free");
    take(p, "parted", (q, id) => q.store.dispatch(id, { type: "answer", question: "star", answer: { value: true } }));
    // then part two alone, wrong, in the same sitting
    p.store.newAttempt("parted");
    p.store.start("parted", { part: "two" });
    p.store.dispatch("parted", { type: "answer", question: "star", answer: { value: false } });
    p.store.submit("parted");
    take(p, "a", right);
    expect(p.store.finished.value).toBe(true);
    expect(state(p, "parted").attempt.value.plan.source).toBe("section");
    expect(missed(p)).toEqual({ missed: ["parted/closest"], pending: [] });
  });

  it("nothing missed: nothing offered, and no Retry N missed on the overall card", () => {
    const p = page([a, b], "free");
    take(p, "a", right);
    take(p, "b", right);
    expect(missed(p)).toEqual({ missed: [], pending: [] });
    expect(html(p)).not.toContain('data-action="retry-across"');
  });

  it("an essay waiting for a grade is left out and its square says why; one graded below full marks is in", () => {
    const p = page([essay, a], "free");
    take(p, "essay", (q, id) => {
      q.store.dispatch(id, { type: "answer", question: "closest", answer: { choice: 0 } });
      q.store.dispatch(id, { type: "answer", question: "why", answer: { text: "It shines by its own light." } });
    });
    take(p, "a", half);
    expect(missed(p)).toEqual({ missed: ["a/closest"], pending: ["essay/why"] });
    const home = html(p);
    expect(home).toContain('title="Waiting for a grade, so not in the retry"');
    expect(home).toContain("Question 2, waiting for a grader. Waiting for a grade, so not in the retry");
    // graded (from the paper's grades): below full marks it is in, at full marks it is not
    const attempt = state(p, "essay").attempt.value;
    const quiz = p.store.key("essay").quiz;
    const graded = (marks: number) => ({ attempt, graded: grade(quiz, attempt, { why: marks }) });
    expect(missedAcross([{ id: "essay", result: graded(2) }]).missed).toEqual(["essay/why"]);
    expect(missedAcross([{ id: "essay", result: graded(4) }]).missed).toEqual([]);
  });

  it("a paper with no result yet offers nothing", () => {
    expect(missedAcross([{ id: "a", result: null }])).toEqual({ missed: [], pending: [] });
  });
});

describe("the offer and the grid (G9, G10)", () => {
  it("only on the finished course: Retry N missed, and every missed square carries its toggle", () => {
    const p = page([a, b], "free");
    take(p, "a", half);
    expect(html(p)).not.toContain('data-action="retry-across"');
    take(p, "b", (q, id) => q.store.dispatch(id, { type: "answer", question: "closest", answer: { choice: 0 } }));
    const home = html(p);
    expect(home).toContain('data-action="retry-across" data-count="2"');
    expect(home).toContain("Retry 2 missed");
    expect(home).toContain(
      'data-pick="a/closest" aria-label="Question 1: in the retry" title="Leave out of the retry"',
    );
    expect(home).toContain('data-pick="b/star"');
    expect(home).not.toContain('data-pick="a/star"');
  });

  it("never while an exam sitting runs; after Submit all beside Download results and Take the sitting again", () => {
    const p = page([a, b], "exam", { timeLimit: HOUR });
    p.store.startSitting();
    half(p, "a");
    p.store.go(null);
    expect(html(p)).not.toContain('data-action="retry-across"');
    p.store.submitAll();
    const home = html(p);
    expect(home).toMatch(
      /data-action="retry-across"[^>]*>.*data-action="download-sitting".*data-action="sitting-again"/s,
    );
  });

  it("Vietnamese: the offer and the toggles in the page's language", () => {
    const p = page([a, b], "free");
    for (const s of p.store.quizzes.values()) s.page.uiLang = "vi";
    take(p, "a", half);
    take(p, "b", right);
    const home = html(p);
    expect(home).toContain("Làm lại 1 câu sai");
    expect(home).toContain("Câu 1: có trong lượt làm lại");
  });
});

describe("the practice (G8, G11)", () => {
  it("one attempt of the chosen questions, paper by paper, held apart from the papers and saved beside the sitting", () => {
    const p = finished("free");
    const before = untouched(p);
    p.store.practise(["a/closest", "b/star"]);
    const practice = state(p, PRACTICE);
    expect(p.store.paper.value).toBe(PRACTICE);
    expect(p.place.hash).toBe(`#${PRACTICE}`);
    const attempt = practice.attempt.value;
    expect(attempt.phase).toBe("answering");
    expect(attempt.plan.source).toBe("retry");
    expect(attempt.plan.questions).toEqual(["a/closest", "b/star"]);
    // options shuffled again, by each paper's rules: a single choice keeps an order only when its paper shuffles
    expect(attempt.plan.seed).toMatch(/^[a-z0-9]{1,8}$/);
    // untimed
    expect(practice.page.timeLimit).toBeUndefined();
    expect(p.memory.items.has(bundleKey("course", PRACTICE))).toBe(true);
    // a question shows its paper and its number there; the papers are its parts
    const shown = html(p);
    expect(shown).toContain("Paper 1 · 1");
    expect(shown).toContain("Paper 2 · 2");
    expect(shown).toContain("Practice · The course");
    expect(untouched(p)).toBe(before);
  });

  it("answered, reloaded, submitted: its own card, graded by each paper's grader, and nothing of the course changes", () => {
    const p = finished("free");
    const before = untouched(p);
    p.store.practise(["a/closest", "b/star"]);
    p.store.dispatch(PRACTICE, { type: "answer", question: "a/closest", answer: { choice: 0 } });
    // a reload brings it back, as it was, and shows it
    const later = page([a, b], "free", {}, p.memory, p.place.hash);
    expect(later.store.paper.value).toBe(PRACTICE);
    const back = state(later, PRACTICE);
    expect(back.attempt.value.phase).toBe("answering");
    expect(back.attempt.value.state.answers["a/closest"]).toEqual({ choice: 0 });
    expect(untouched(later)).toBe(before);
    later.store.dispatch(PRACTICE, { type: "answer", question: "b/star", answer: { value: false } });
    later.store.submit(PRACTICE);
    const graded = back.graded.value;
    expect(graded?.questions.map((q) => [q.id, q.status])).toEqual([
      ["a/closest", "correct"],
      ["b/star", "incorrect"],
    ]);
    expect(graded?.sections.map((s) => [s.id, s.title, s.earned, s.points])).toEqual([
      ["a", "Paper 1 · Paper a", 1, 1],
      ["b", "Paper 2 · Paper b", 0, 1],
    ]);
    // the practice's own section of the page (the papers' stay in the page, hidden)
    const all = html(later);
    const card = all.slice(all.indexOf(`data-quiz="${PRACTICE}"`));
    expect(card).toContain("Practice · 1 of 2 right");
    expect(card).toContain('data-action="retry-missed"');
    expect(card).not.toContain('data-action="export"');
    expect(card).not.toContain('data-action="new-attempt"');
    expect(untouched(later)).toBe(before);
    // and reloaded after its submit, its card comes back
    const again = page([a, b], "free", {}, later.memory, later.place.hash);
    expect(state(again, PRACTICE).attempt.value.phase).toBe("submitted");
    expect(untouched(again)).toBe(before);
    // its own Retry missed runs its misses the same way
    again.store.retry(PRACTICE);
    expect(state(again, PRACTICE).attempt.value.plan.questions).toEqual(["b/star"]);
    expect(untouched(again)).toBe(before);
  });

  it("an essay in the practice shows its sample answer and is never graded again", () => {
    const p = page([essay, a], "free");
    take(p, "essay", (q, id) => q.store.dispatch(id, { type: "answer", question: "closest", answer: { choice: 1 } }));
    take(p, "a", right);
    // the essay left unanswered is missed, as on a single paper
    expect(missed(p).missed).toEqual(["essay/closest", "essay/why"]);
    p.store.practise(missed(p).missed);
    p.store.dispatch(PRACTICE, { type: "answer", question: "essay/why", answer: { text: "Fusion." } });
    p.store.submit(PRACTICE);
    const graded = state(p, PRACTICE).graded.value;
    expect(graded?.questions.find((q) => q.id === "essay/why")).toMatchObject({ status: "ungraded", points: 0 });
    expect(graded?.total.pending).toBe(0);
    expect(html(p)).toContain("Practice · 0 of 1 right");
  });

  it("level: a practice all right opens nothing; the locks and the reached papers stay as they were", () => {
    const p = page([a, b], "level", { unlock: 80 });
    take(p, "a", right);
    take(p, "b", half);
    const before = untouched(p);
    p.store.practise(["b/closest"]);
    p.store.dispatch(PRACTICE, { type: "answer", question: "b/closest", answer: { choice: 0 } });
    p.store.submit(PRACTICE);
    expect(p.store.reached.value).toEqual(["a"]);
    expect(untouched(p)).toBe(before);
  });

  it("leaving it for the home ends it, and its saved state goes", () => {
    const p = finished("free");
    p.store.practise(["a/closest"]);
    p.store.go(null);
    expect(p.store.quizzes.has(PRACTICE)).toBe(false);
    expect(p.memory.items.has(bundleKey("course", PRACTICE))).toBe(false);
    const later = page([a, b], "free", {}, p.memory);
    expect(later.store.quizzes.has(PRACTICE)).toBe(false);
    expect(later.store.paper.value).toBeNull();
  });

  it("Take again ends it, as it starts a new sitting", () => {
    const p = finished("free");
    p.store.practise(["a/closest"]);
    p.store.again("a");
    expect(p.store.quizzes.has(PRACTICE)).toBe(false);
    expect(p.memory.items.has(bundleKey("course", PRACTICE))).toBe(false);
  });

  it("exam: never exported, and Take the sitting again ends it", () => {
    const p = finished("exam", { timeLimit: HOUR });
    const file = sittingFor(p.store, new Date(T0));
    p.store.practise(["a/closest", "b/star"]);
    p.store.submit(PRACTICE);
    expect(sittingFor(p.store, new Date(T0))).toEqual(file);
    expect(JSON.parse(file?.text ?? "{}").results).toHaveLength(2);
    p.store.newSitting();
    expect(p.store.quizzes.has(PRACTICE)).toBe(false);
    expect(p.memory.items.has(bundleKey("course", PRACTICE))).toBe(false);
    expect(p.store.finished.value).toBe(false);
  });

  it("a single-quiz page has no practice", () => {
    const store = createStore({ version: 1, quizzes: [pageQuizOf(a)] });
    store.practise(["a/closest"]);
    expect(store.quizzes.has(PRACTICE)).toBe(false);
  });
});
