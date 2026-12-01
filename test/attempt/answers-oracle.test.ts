import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import * as z from "zod/mini";
import { answerProblem, readAnswer } from "../../src/core/attempt/answers";
import type { Answer } from "../../src/core/attempt/schema";
import { QUESTION_TYPES, type QuestionType } from "../../src/core/ir";

/**
 * The oracle of `readAnswer` and `answerProblem` (step 12, G1): the `zod/mini` shapes they were written from, kept here
 * unchanged. Both readers run over every answer in the test fixtures and goldens, and over a generated set of good and
 * malformed answers per question type, and must agree on each: the same answer returned (unknown keys dropped, a key
 * present or absent alike), or the same refusal with the same words.
 */
const index = z.int().check(z.gte(0));
const inputs = z.record(z.string(), z.string());
const ORACLE = {
  single: z.object({ choice: z.nullish(index), inputs: z.optional(inputs) }),
  multi: z.object({ choices: z.optional(z.array(index)), inputs: z.optional(inputs) }),
  truefalse: z.object({ value: z.nullish(z.boolean()) }),
  numeric: z.object({ raw: z.optional(z.string()) }),
  short: z.object({ text: z.optional(z.string()) }),
  blanks: z.object({ blanks: z.optional(z.array(z.string())) }),
  fields: z.object({ fields: z.optional(z.array(z.string())) }),
  ordering: z.object({ order: z.optional(z.array(index)) }),
  matching: z.object({ pairs: z.optional(z.array(z.nullable(index))) }),
  essay: z.object({ text: z.optional(z.string()) }),
  code: z.object({ code: z.optional(z.string()), language: z.optional(z.string()) }),
  scale: z.object({ value: z.nullish(z.int()) }),
} as const satisfies Record<QuestionType, z.ZodMiniType>;

// The CLI's messages are zod's English ones (the CLI loads zod's English locale with its other schemas).
z.config(z.locales.en());

function oracleRead(type: QuestionType, answer: unknown): unknown {
  if (answer === null || answer === undefined) return null;
  const parsed = ORACLE[type].safeParse(answer);
  return parsed.success ? parsed.data : null;
}

function oracleProblem(type: QuestionType, answer: unknown): string | null {
  if (answer === null || answer === undefined) return null;
  const parsed = ORACLE[type].safeParse(answer);
  if (parsed.success) return null;
  const first = parsed.error.issues[0];
  const where = first && first.path.length > 0 ? `\`${first.path.join(".")}\`` : "the answer";
  return `${where} does not fit a ${type} question: ${first?.message ?? "wrong shape"}`;
}

/** The keys of each type's shape, with a good value or two for each. */
const GOOD: Record<QuestionType, Record<string, unknown[]>> = {
  single: { choice: [0, 3, null], inputs: [{}, { "0": "x", "2": "" }] },
  multi: { choices: [[], [0], [2, 0, 1]], inputs: [{}, { "1": "y" }] },
  truefalse: { value: [true, false, null] },
  numeric: { raw: ["", "1,5", "1e-3"] },
  short: { text: ["", "Paris"] },
  blanks: { blanks: [[], ["a", ""]] },
  fields: { fields: [[], ["x", "", "z"]] },
  ordering: { order: [[], [2, 0, 1]] },
  matching: { pairs: [[], [0, null, 2], [null]] },
  essay: { text: ["", "Some words here."] },
  code: { code: ["", "print(1)"], language: ["", "python"] },
  scale: { value: [0, 5, -2, null] },
};

/** Values that fit somewhere or nowhere: every JSON kind, numbers out of range, and the few non-JSON values a page could hold. */
const holey: unknown[] = [0];
holey[2] = 1;
const PALETTE: unknown[] = [
  null,
  undefined,
  0,
  -0,
  1,
  7,
  -1,
  1.5,
  -1.5,
  2 ** 53,
  2 ** 53 - 1,
  -(2 ** 53),
  1e300,
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
  "",
  "1",
  "x",
  true,
  false,
  [],
  [0],
  [0, 1],
  [-1],
  [1.5],
  ["a"],
  [null],
  [0, null],
  [undefined],
  holey,
  [true],
  [[0]],
  [{}],
  {},
  { "0": "a" },
  { "0": 1 },
  { a: "x", b: 2, c: 3 },
  { "0": null },
  JSON.parse('{"__proto__": "x", "1": "y"}'),
  JSON.parse('{"__proto__": 5}'),
  Object.create(null),
  new Date(0),
  new Map(),
];

/** Wrapping a value in each container the shapes use, so element and record-value checks are reached too. */
const nested = (v: unknown): unknown[] => [v, [v], [0, v], { "0": v }, { "0": "a", "1": v }];

/** Answers that are not objects at all, and objects with only unknown keys. */
const NON_OBJECTS: unknown[] = [0, 1, "x", "", true, false, [], [1], [{ choice: 0 }], new Date(0), new Map(), () => 0];

function generated(type: QuestionType): unknown[] {
  const keys = Object.keys(GOOD[type]);
  const out: unknown[] = [...NON_OBJECTS, {}, { word_count: 3 }, { extra: 1, other: [1] }];
  const base = Object.fromEntries(keys.map((k) => [k, GOOD[type][k]?.[0]]));
  // good answers: each good value of each key alone, with the others, and with unknown keys besides
  for (const k of keys)
    for (const v of GOOD[type][k] ?? []) {
      out.push({ [k]: v }, { ...base, [k]: v }, { ...base, [k]: v, word_count: 1, extra: "x" });
    }
  // each key missing, null or undefined, alone and beside the others
  for (const k of keys) {
    const { [k]: _, ...rest } = base;
    out.push(rest, { ...base, [k]: null }, { ...base, [k]: undefined }, { [k]: null }, { [k]: undefined });
  }
  // wrong types and values out of range, at the key and inside its arrays and records
  for (const k of keys)
    for (const p of PALETTE)
      for (const v of nested(p)) {
        out.push({ [k]: v }, { ...base, [k]: v });
        // two bad keys: the first in the shape's order is the one named
        for (const j of keys) if (j !== k) out.push({ ...base, [k]: v, [j]: "bad" });
      }
  // an answer whose keys come in another order than the shape's
  out.push(Object.fromEntries(Object.entries(base).reverse()));
  return out;
}

/** Every answer in the fixtures and goldens: each `state.answers` of every JSON file under test/ and e2e/. */
function answersInFiles(): unknown[] {
  const root = resolve(import.meta.dirname, "../..");
  const found: unknown[] = [];
  const visit = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(visit);
    else if (v !== null && typeof v === "object") {
      const o = v as Record<string, unknown>;
      const state = o.state as Record<string, unknown> | undefined;
      if (state && typeof state === "object" && state.answers && typeof state.answers === "object")
        found.push(...Object.values(state.answers as Record<string, unknown>));
      Object.values(o).forEach(visit);
    }
  };
  const walk = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".json")) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(readFileSync(p, "utf8"));
        } catch {
          continue;
        }
        visit(parsed);
      }
    }
  };
  walk(join(root, "test"));
  walk(join(root, "e2e"));
  return found;
}

/** What a reader gives for an answer, for comparing: the returned value with its exact keys, or null. */
function agree(type: QuestionType, answer: unknown): string[] {
  const wrong: string[] = [];
  const label = () => {
    try {
      return JSON.stringify(answer) ?? String(answer);
    } catch {
      return String(answer);
    }
  };
  const want = oracleRead(type, answer);
  const got = readAnswer(type, answer as Answer);
  try {
    expect(got).toStrictEqual(want);
    // the reader returns its own copy, as zod does, never the answer it was given
    if (got !== null) expect(got).not.toBe(answer);
  } catch {
    wrong.push(`${type} ${label()}: read ${JSON.stringify(got)}, the oracle ${JSON.stringify(want)}`);
  }
  const problem = answerProblem(type, answer as Answer);
  const wanted = oracleProblem(type, answer);
  if (problem !== wanted) wrong.push(`${type} ${label()}: problem ${problem}, the oracle ${wanted}`);
  return wrong;
}

describe("readAnswer and answerProblem agree with the zod/mini shapes (step 12, G1)", () => {
  it("on every answer in the fixtures and goldens, read as each type", () => {
    const answers = answersInFiles();
    expect(answers.length).toBeGreaterThan(500);
    const wrong: string[] = [];
    for (const type of QUESTION_TYPES) for (const a of answers) wrong.push(...agree(type, a));
    console.log(
      `answers oracle: ${answers.length} answers from the fixtures and goldens, each read as all ${QUESTION_TYPES.length} types`,
    );
    expect(wrong).toEqual([]);
  });

  for (const type of QUESTION_TYPES) {
    it(`on good and malformed ${type} answers`, () => {
      const answers = generated(type);
      let accepted = 0;
      const wrong: string[] = [];
      for (const a of answers) {
        wrong.push(...agree(type, a));
        if (oracleRead(type, a) !== null) accepted++;
      }
      console.log(
        `answers oracle (${type}): ${answers.length} answers, ${accepted} accepted, ${answers.length - accepted} refused`,
      );
      expect(accepted).toBeGreaterThan(5);
      expect(answers.length - accepted).toBeGreaterThan(50);
      expect(wrong).toEqual([]);
    });
  }
});
