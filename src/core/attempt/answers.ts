import type { QuestionType } from "../ir";
import type { Answer } from "./schema";

export type { Answer } from "./schema";

/**
 * The answer shapes of `results-v2` (TECHNICAL_DESIGN.md, section 4, "`results-v2`"): one per question type, all kept from 0.x's
 * `response` objects except where noted. Every index refers to the **source order** of the quiz (the order in the
 * Markdown), never to the shuffled order a page showed (`optionOrder`), so grading never depends on the shuffle.
 * An unanswered question is `null` in `state.answers` (or has no entry); a key left out of an answer, or `null`,
 * means the learner gave nothing there. Unknown keys are ignored.
 *
 * Read by hand, with no schema library, so the page carries none (step 12, G1): the CLI's grader and the page read an
 * answer with this same code. It accepts, refuses and returns what the `zod/mini` shapes it replaced did, and says why
 * in their words; test/attempt/answers-oracle.test.ts holds those shapes and checks the two agree.
 */
type Inputs = Record<string, string>;
type AnswerShapes = {
  /** the index of the picked choice; `inputs` is the text typed after picking a choice (`{input}`), by the choice's index */
  single: { choice?: number | null | undefined; inputs?: Inputs | undefined };
  /** the indices of the picked choices, in any order */
  multi: { choices?: number[] | undefined; inputs?: Inputs | undefined };
  truefalse: { value?: boolean | null | undefined };
  /** the text as typed: the grader reads it (fractions, `1e-3`, a decimal comma in a `vi` quiz) */
  numeric: { raw?: string | undefined };
  short: { text?: string | undefined };
  /** one text per blank, in order of appearance */
  blanks: { blanks?: string[] | undefined };
  /** one text per field (the ungraded ones too), in order */
  fields: { fields?: string[] | undefined };
  /** `order[i]` is the source index of the item the learner put at position `i`; the right order is 0, 1, 2... */
  ordering: { order?: number[] | undefined };
  /**
   * `pairs[i]` is the index of the right-hand item chosen for the left item `i`: the pairs' right-hand items in
   * source order, then the distractors; null for a left item left empty
   */
  matching: { pairs?: (number | null)[] | undefined };
  /** the text as typed. 0.x also stored `word_count`; the grader counts the words itself */
  essay: { text?: string | undefined };
  /** the code as typed; `language` is what the page showed (the grader uses the question's own) */
  code: { code?: string | undefined; language?: string | undefined };
  /** the picked value of the scale */
  scale: { value?: number | null | undefined };
};

export type AnswerOf<T extends QuestionType> = AnswerShapes[T];

type Path = (string | number)[];

/**
 * Where an answer stops fitting its shape: the first place, in the shape's order, and what was expected there. Thrown
 * by the readers below and caught by `shapeOf`. `expected` is a kind of value, or `safe` (an integer past the safe
 * range) or `index` (a negative index).
 */
type Misfit = { path: Path; expected: string; input: unknown };

/** Reads one value at `path`: returns it as the answer keeps it, or throws a `Misfit`. */
type Read = (v: unknown, path: Path) => unknown;

const misfit = (path: Path, expected: string, input: unknown): never => {
  throw { path, expected, input } satisfies Misfit;
};

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const kind =
  (type: "string" | "boolean"): Read =>
  (v, p) =>
    typeof v === type ? v : misfit(p, type, v);
const text = kind("string");

/** An integer in the safe range; from 0 for an index. */
const int =
  (min: number): Read =>
  (v, p) => {
    if (typeof v !== "number" || !Number.isFinite(v)) return misfit(p, "number", v);
    if (!Number.isInteger(v)) return misfit(p, "int", v);
    if (!Number.isSafeInteger(v)) return misfit(p, "safe", v);
    return v < min ? misfit(p, "index", v) : v;
  };
const index = int(0);

const nullable =
  (read: Read): Read =>
  (v, p) =>
    v === null ? v : read(v, p);

const array =
  (read: Read): Read =>
  (v, p) =>
    Array.isArray(v) ? Array.from(v, (x, i) => read(x, [...p, i])) : misfit(p, "array", v);

/** The `{input}` texts: a plain object of strings. A `__proto__` key is dropped, never copied. */
const inputs: Read = (v, p) => {
  const proto = isObject(v) && Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) return misfit(p, "record", v);
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(v as object)) if (k !== "__proto__") out[k] = text((v as Inputs)[k], [...p, k]);
  return out;
};

/** An object of these keys, every one optional: a key that is there is kept (even when undefined), any other dropped. */
const shape =
  (keys: Record<string, Read>): Read =>
  (v, p) => {
    if (!isObject(v)) return misfit(p, "object", v);
    const out: Record<string, unknown> = {};
    for (const k in keys) if (k in v) out[k] = v[k] === undefined ? undefined : keys[k]!(v[k], [...p, k]);
    return out;
  };

const SHAPES = {
  single: shape({ choice: nullable(index), inputs }),
  multi: shape({ choices: array(index), inputs }),
  truefalse: shape({ value: nullable(kind("boolean")) }),
  numeric: shape({ raw: text }),
  short: shape({ text }),
  blanks: shape({ blanks: array(text) }),
  fields: shape({ fields: array(text) }),
  ordering: shape({ order: array(index) }),
  matching: shape({ pairs: array(nullable(index)) }),
  essay: shape({ text }),
  code: shape({ code: text, language: text }),
  scale: shape({ value: nullable(int(Number.MIN_SAFE_INTEGER)) }),
} as const satisfies Record<QuestionType, Read>;

/** The question types that have an answer shape: every one. */
export const ANSWER_SHAPES: Readonly<Record<QuestionType, unknown>> = SHAPES;

/** The answer as its shape keeps it, or the first place it does not fit. */
function shapeOf(type: QuestionType, answer: unknown): { value: unknown } | { misfit: Misfit } {
  try {
    return { value: SHAPES[type](answer, []) };
  } catch (e) {
    return { misfit: e as Misfit };
  }
}

/** The answer for a question of this type, or null when there is none or it does not fit the shape. */
export function readAnswer<T extends QuestionType>(type: T, answer: Answer | null | undefined): AnswerOf<T> | null {
  if (answer === null || answer === undefined) return null;
  const read = shapeOf(type, answer);
  return "value" in read ? (read.value as AnswerOf<T>) : null;
}

/** How a value is named in a message: its kind, or its class for an object made by one. */
function named(v: unknown): string {
  if (typeof v === "number") return Number.isNaN(v) ? "NaN" : Number.isFinite(v) ? "number" : String(v);
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  if (typeof v === "object" && Object.getPrototypeOf(v) !== Object.prototype && "constructor" in v && v.constructor)
    return (v.constructor as { name: string }).name;
  return typeof v;
}

/** Why an answer does not fit its question's type, or null when it does (or is empty). */
export function answerProblem(type: QuestionType, answer: Answer | null | undefined): string | null {
  if (answer === null || answer === undefined) return null;
  const read = shapeOf(type, answer);
  if ("value" in read) return null;
  const { path, expected, input } = read.misfit;
  const where = path.length > 0 ? `\`${path.join(".")}\`` : "the answer";
  const why =
    expected === "index"
      ? "Too small: expected number to be >=0"
      : expected === "safe"
        ? (input as number) > 0
          ? `Too big: expected int to be <=${Number.MAX_SAFE_INTEGER}`
          : `Too small: expected int to be >=${Number.MIN_SAFE_INTEGER}`
        : `Invalid input: expected ${expected}, received ${named(input)}`;
  return `${where} does not fit a ${type} question: ${why}`;
}
