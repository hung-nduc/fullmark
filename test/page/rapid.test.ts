import { describe, expect, it } from "vitest";
import { pageQuizOf } from "../../src/build/page";
import { firstOpen, numberTarget, rapidKey } from "../../src/page/rapid";
import { statusFor } from "../../src/page/status";
import { createStore, type QuizState } from "../../src/page/store";
import { build, setup } from "../helpers/page";

const SOURCE = (front = "view: rapid") =>
  [
    "---",
    "title: Drill",
    "id: drill",
    front,
    "---",
    "",
    "# One {id=one}",
    "",
    "Intro of one.",
    "",
    "::: passage",
    "A passage for part one.",
    ":::",
    "",
    "## First? {type=single id=a1}",
    "",
    "- [x] right",
    "- [ ] wrong",
    "",
    "## Second? {type=truefalse id=a2}",
    "",
    "```answer",
    "value: true",
    "```",
    "",
    "# Two {id=two}",
    "",
    "## Third? {type=numeric id=b1}",
    "",
    "```answer",
    "value: 3",
    "```",
    "",
    "## Fourth? {type=short id=b2}",
    "",
    "```answer",
    'accept: ["four"]',
    "```",
    "",
  ].join("\n");

const open = (front?: string) => {
  const t = setup(SOURCE(front));
  t.store.start(t.id, { seed: "s" });
  return t;
};
type T = ReturnType<typeof open>;
const answer2 = (t: { store: ReturnType<typeof createStore> }, question: string, a: unknown) =>
  t.store.dispatch("drill", { type: "answer", question, answer: a } as never);
const answer = (t: T, question: string, a: unknown) =>
  t.store.dispatch(t.id, { type: "answer", question, answer: a } as never);

describe("rapid view: the page's data", () => {
  it("carries `view`, and each section's passage on every view (G12)", () => {
    const page = pageQuizOf(build(SOURCE()));
    expect(page.view).toBe("rapid");
    expect(page.sections[0]?.passageHtml).toContain("A passage for part one.");
    expect(page.sections[1]?.passageHtml).toBeUndefined();
    const normal = pageQuizOf(build(SOURCE("")));
    expect(normal).not.toHaveProperty("view");
    expect(normal.sections[0]?.passageHtml).toContain("A passage for part one.");
  });
});
});

describe("rapidKey", () => {
  const press = (key: string, over: Record<string, unknown> = {}) =>
    rapidKey({ key, ctrlKey: false, metaKey: false, altKey: false, target: { tagName: "BODY" }, ...over });

  it("takes 1 to 9 as a pick and Enter as a commit", () => {
    expect(press("1")).toEqual({ kind: "number", n: 1 });
    expect(press("9")).toEqual({ kind: "number", n: 9 });
    expect(press("0")).toBeNull();
    expect(press("Enter")).toEqual({ kind: "enter" });
    expect(press("a")).toBeNull();
  });

  it("acts in no text field but Enter", () => {
    const field = { tagName: "INPUT", type: "text" };
    expect(press("2", { target: field })).toBeNull();
    expect(press("Enter", { target: field })).toEqual({ kind: "enter" });
    expect(press("Enter", { target: { tagName: "INPUT", type: "radio" } })).toEqual({ kind: "enter" });
    expect(press("3", { target: { tagName: "INPUT", type: "checkbox" } })).toEqual({ kind: "number", n: 3 });
  });

  it("leaves Enter on a button or a link to the control itself", () => {
    expect(press("Enter", { target: { tagName: "BUTTON" } })).toBeNull();
    expect(press("Enter", { target: { tagName: "A" } })).toBeNull();
  });

  it("ignores a modifier, a held key and an input method composing", () => {
    expect(press("1", { ctrlKey: true })).toBeNull();
    expect(press("Enter", { metaKey: true })).toBeNull();
    expect(press("Enter", { altKey: true })).toBeNull();
    expect(press("Enter", { repeat: true })).toBeNull();
    expect(press("Enter", { isComposing: true })).toBeNull();
    expect(press("Enter", { keyCode: 229 })).toBeNull();
  });
});

describe("numberTarget", () => {
  const choices = Array.from({ length: 11 }, (_, i) => `- [${i === 0 ? "x" : " "}] choice ${i}`);
  const page = pageQuizOf(
    build(
      [
        "---",
        "title: T",
        "view: rapid",
        "---",
        "",
        "## Many {type=multi id=many}",
        ...choices,
        "",
        "## Truth {type=truefalse id=truth}",
        "",
        "```answer",
        "value: true",
        "```",
        "",
        "## Num {type=numeric id=num}",
        "",
        "```answer",
        "value: 1",
        "```",
        "",
      ].join("\n"),
    ),
  );
  const [many, truth, num] = page.sections[0]?.questions ?? [];
  if (!many || !truth || !num) throw new Error("fixture");

  it("follows the order on screen, not the source", () => {
    const order = [4, 3, 2, 1, 0, 5, 6, 7, 8, 9, 10];
    expect(numberTarget(many, "t/many", order, 1)).toBe("t/many/c4");
    expect(numberTarget(many, "t/many", order, 5)).toBe("t/many/c0");
    expect(numberTarget(many, "t/many", undefined, 2)).toBe("t/many/c1");
  });

  it("has no number past the ninth choice", () => {
    expect(numberTarget(many, "t/many", undefined, 9)).toBe("t/many/c8");
  });

  it("makes 1 True and 2 False, and gives a typed answer no number", () => {
    expect(numberTarget(truth, "t/truth", undefined, 1)).toBe("t/truth/true");
    expect(numberTarget(truth, "t/truth", undefined, 2)).toBe("t/truth/false");
    expect(numberTarget(truth, "t/truth", undefined, 3)).toBeNull();
    expect(numberTarget(num, "t/num", undefined, 1)).toBeNull();
  });
});

describe("rapid view: moving on", () => {
  it("does nothing on an empty answer, and moves on once it is committed", () => {
    const t = open();
    t.store.advance(t.id);
    expect(t.state().current.value).toBeNull();
    answer(t, "a1", { choice: 0 });
    t.store.advance(t.id);
    expect(t.state().current.value).toBe("a2");
  });

  it("leaves a skipped question unanswered, even one that had an answer", () => {
    const t = open();
    answer(t, "a1", { choice: 1 });
    t.store.skip(t.id);
    expect(t.state().current.value).toBe("a2");
    expect(t.state().attempt.value.state.answers.a1 ?? null).toBeNull();
  });

  it("submits at once from the last question, committed or skipped", () => {
    for (const how of ["advance", "skip"] as const) {
      const t = open();
      for (const [id, a] of [
        ["a1", { choice: 0 }],
        ["a2", { value: true }],
        ["b1", { raw: "3" }],
      ] as const) {
        answer(t, id, a);
        t.store.advance(t.id);
      }
      expect(t.state().attempt.value.phase).toBe("answering");
      if (how === "advance") answer(t, "b2", { text: "four" });
      t.store[how](t.id);
      expect(t.state().attempt.value.phase).toBe("submitted");
    }
  });

  it("does nothing on a page that is not the rapid view", () => {
    const t = setup(SOURCE(""));
    t.store.start(t.id, { seed: "s" });
    answer(t, "a1", { choice: 0 });
    t.store.advance(t.id);
    expect(t.state().attempt.value.phase).toBe("answering");
  });
});

describe("rapid view: feedback: instant", () => {
  it("checks on the first commit, locks the answer, and moves on at the second", () => {
    const t = open("view: rapid\nfeedback: instant");
    answer(t, "a1", { choice: 1 });
    t.store.advance(t.id);
    expect(t.state().attempt.value.state.checked).toEqual(["a1"]);
    answer(t, "a1", { choice: 0 });
    expect(t.state().attempt.value.state.answers.a1).toEqual({ choice: 1 });
    t.store.skip(t.id);
    expect(t.state().attempt.value.state.answers.a1).toEqual({ choice: 1 });
    t.store.advance(t.id);
    expect(t.state().current.value).toBe("a2");
  });

  it("checks nothing under end", () => {
    const t = open();
    answer(t, "a1", { choice: 1 });
    t.store.advance(t.id);
    expect(t.state().attempt.value.state.checked).toEqual([]);
  });
});

describe("rapid view: what is on the page", () => {
  it("shows one question card with its part, intro and passage; no flag", () => {
    const html = open().html();
    expect(html.match(/<article/g)).toHaveLength(1);
    expect(html).toContain("Intro of one.");
    expect(html).toContain("A passage for part one.");
    expect(html).toContain('data-action="rapid-skip"');
    expect(html).toContain('data-action="rapid-next"');
    expect(html).not.toContain('data-action="flag"');
  });

  it("is the normal page after Submit", () => {
    const t = open();
    t.store.submit(t.id);
    const html = t.html();
    expect(html.match(/<article/g)).toHaveLength(4);
    expect(html).not.toContain("fm-rapid");
  });
});

describe("firstOpen", () => {
  it("is the first question neither committed nor skipped, else the last", () => {
    const plan = ["a1", "a2", "b1"];
    expect(firstOpen(plan, [])).toBe("a1");
    expect(firstOpen(plan, ["a1"])).toBe("a2");
    expect(firstOpen(plan, ["a1", "a2"])).toBe("b1");
    expect(firstOpen(plan, ["a2"])).toBe("a1");
    expect(firstOpen(plan, plan)).toBe("b1");
  });
});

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

describe("rapid view: the committed and skipped questions are saved (G11)", () => {
  const visit = (memory: Memory, front?: string) => {
    const page = pageQuizOf(build(SOURCE(front)));
    const store = createStore({ version: 1, quizzes: [page] }, { storage: () => memory as unknown as Storage });
    store.restore();
    return { store, state: () => store.quizzes.get("drill") as QuizState };
  };
  const keyOf = (memory: Memory) => [...memory.items.keys()].find((k) => k.endsWith(":attempt")) ?? "";

  it("a skip survives a reload: Continue opens the next question, and the record is not in the attempt", () => {
    const memory = new Memory();
    const first = visit(memory);
    first.store.start("drill", { seed: "s" });
    first.store.skip("drill");
    answer2(first, "a2", { value: true });
    first.store.advance("drill");
    const saved = JSON.parse(memory.getItem(keyOf(memory)) as string);
    expect(saved.moved).toEqual(["a1", "a2"]);
    expect(JSON.stringify(saved.attempt)).not.toContain("moved");
    const second = visit(memory);
    expect(second.state().resume.value?.answered).toBe(1);
    second.store.continueAttempt("drill");
    expect(second.state().current.value).toBe("b1");
    expect(second.state().moved.value).toEqual(["a1", "a2"]);
  });

  it("a pick not committed is not counted, and is still scored at Submit", () => {
    const memory = new Memory();
    const { store, state } = visit(memory);
    store.start("drill", { seed: "s" });
    store.dispatch("drill", { type: "answer", question: "a1", answer: { choice: 0 } } as never);
    const input = {
      page: state().page,
      attempt: state().attempt.value,
      elapsed: 0,
      sectionSeconds: {},
      current: null,
      fullscreenClock: null,
    };
    const text = (moved: string[]) =>
      statusFor({ ...input, moved })
        .map((x) => x.text)
        .join("|");
    expect(text([])).toContain("0 of 4 answered");
    expect(text(["a1"])).toContain("1 of 4 answered");
    store.submit("drill");
    expect(state().graded.value?.total.earned).toBe(1);
  });

  it("a save with no record (an older one, a served file) counts what has an answer as committed", () => {
    const memory = new Memory();
    const first = visit(memory);
    first.store.start("drill", { seed: "s" });
    first.store.dispatch("drill", { type: "answer", question: "a1", answer: { choice: 0 } } as never);
    const key = keyOf(memory);
    const saved = JSON.parse(memory.getItem(key) as string);
    delete saved.moved;
    memory.setItem(key, JSON.stringify(saved));
    const second = visit(memory);
    second.store.continueAttempt("drill");
    expect(second.state().current.value).toBe("a2");
  });

  it("a new attempt forgets the record", () => {
    const memory = new Memory();
    const { store, state } = visit(memory);
    store.start("drill", { seed: "s" });
    store.skip("drill");
    store.submit("drill");
    store.newAttempt("drill");
    expect(state().moved.value).toEqual([]);
  });
});
