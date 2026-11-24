import { suggest } from "../core/parse/report";
import type { ListRow } from "./library-row";

/**
 * The filters and the sort of `quiz library list` (COMMANDS.md, "Filters (new in 1.5)"; proposals/library-query.md). Pure:
 * the terms are parsed to a small structure and applied to the rows `--json` already reports, so the table, `--plain`,
 * `--json` and `--names` show the same quizzes. Only `library list` loads this module.
 */

type Kind = "text" | "exact" | "list" | "number" | "date" | "bool";

type Field = {
  name: string;
  kind: Kind;
  /** what the field says, as the Tab completion shows it beside the field */
  hint: string;
  /** the row's value: a string, a number or null, a list, or a boolean */
  get(row: ListRow): string | number | boolean | string[] | null;
};

/** Every field a term can name, in the order the error message lists them. */
export const FIELDS: readonly Field[] = [
  { name: "name", hint: "a word in the name", kind: "text", get: (r) => r.name },
  { name: "title", hint: "a word in the title", kind: "text", get: (r) => r.title },
  { name: "tag", hint: "a question tag", kind: "list", get: (r) => r.tags },
  { name: "type", hint: "a question type", kind: "list", get: (r) => r.types },
  { name: "kind", hint: "quiz or exam", kind: "exact", get: (r) => r.kind },
  { name: "lang", hint: "the quiz's language", kind: "exact", get: (r) => r.lang },
  { name: "profile", hint: "the profile", kind: "exact", get: (r) => r.profile },
  { name: "shelf", hint: "a shelf the quiz is on", kind: "list", get: (r) => r.shelves },
  { name: "questions", hint: "number of questions", kind: "number", get: (r) => r.questions },
  { name: "points", hint: "number of points", kind: "number", get: (r) => r.points },
  { name: "versions", hint: "number of versions", kind: "number", get: (r) => r.versions },
  { name: "attempts", hint: "number of attempts", kind: "number", get: (r) => r.attempts },
  { name: "score", hint: "last score, percent", kind: "number", get: (r) => r.score },
  { name: "best", hint: "best score, percent", kind: "number", get: (r) => r.best },
  { name: "weak", hint: "a tag among the three weakest", kind: "list", get: (r) => r.weak },
  { name: "added", hint: "first version, YYYY-MM-DD", kind: "date", get: (r) => r.added },
  { name: "updated", hint: "current version, YYYY-MM-DD", kind: "date", get: (r) => r.updated },
  { name: "taken", hint: "last attempt, YYYY-MM-DD or never", kind: "date", get: (r) => r.taken },
  { name: "changed", hint: "source changed, yes or no", kind: "bool", get: (r) => r.changed },
  { name: "ungraded", hint: "an attempt waits for a grader, yes or no", kind: "bool", get: (r) => r.ungraded },
];

export const FIELD_NAMES: readonly string[] = FIELDS.map((f) => f.name);

/** What Tab offers for a term: every field with its colon, and the negated form (`-tag:`), each with what it says. */
export const termCandidates = (): { value: string; description: string }[] =>
  FIELDS.flatMap((f) => [
    { value: `${f.name}:`, description: f.hint },
    { value: `-${f.name}:`, description: `not ${f.hint}` },
  ]);

/** What Tab offers for `--sort`: every field a quiz has one value of, and `-field` for descending. */
export const sortCandidates = (): { value: string; description: string }[] =>
  FIELDS.filter((f) => f.kind !== "list").flatMap((f) => [
    { value: f.name, description: f.hint },
    { value: `-${f.name}`, description: `${f.hint}, descending` },
  ]);

/** The fields `--sort` takes: those with one value per quiz (a list has no order). */
export const SORT_FIELDS: readonly string[] = FIELDS.filter((f) => f.kind !== "list").map((f) => f.name);

type Op = "=" | "<" | "<=" | ">" | ">=";

/** One of the values of a term (a comma means any of them). */
type Wanted =
  | { kind: "text"; text: string }
  | { kind: "number"; op: Op; n: number }
  | { kind: "date"; op: Op; day: string }
  | { kind: "never" }
  | { kind: "bool"; yes: boolean };

type Term = {
  negate: boolean;
  /** null: a bare word, on the name or the title */
  field: Field | null;
  wanted: Wanted[];
};

export type Query = {
  terms: Term[];
  sort: { field: Field; descending: boolean } | null;
};

export type QueryError = { message: string; fix: string };

/** `Ước lượng` as `uoc luong`: case, accents and `đ` set aside, so a word typed without them finds the title. */
export function fold(text: string): string {
  return text
    .replaceAll("đ", "d")
    .replaceAll("Đ", "d")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase();
}

const FIELD_LIST = `the fields are: ${FIELD_NAMES.join(", ")}`;

/** `unknown field` with the nearest field, and the list of all of them. */
function unknownField(name: string, where: string, withColon: boolean): QueryError {
  const near = suggest(name.toLowerCase(), FIELD_NAMES);
  const hint = near === undefined ? "" : ` (did you mean \`${near}${withColon ? ":" : ""}\`?)`;
  return { message: `unknown field \`${name}\` in \`${where}\`${hint}`, fix: FIELD_LIST };
}

const OPS: readonly Op[] = ["<=", ">=", "<", ">"];

/** A value's leading comparison, and the rest. */
function splitOp(value: string): { op: Op; rest: string } {
  for (const op of OPS) if (value.startsWith(op)) return { op, rest: value.slice(op.length) };
  return { op: "=", rest: value };
}

/** A real calendar day, `YYYY-MM-DD` and nothing else. */
function isDay(text: string): boolean {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text);
  if (m === null) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]);
}

function parseValue(field: Field, value: string, term: string): Wanted | QueryError {
  const { op, rest } = splitOp(value);
  const comparing = op !== "=";
  if (comparing && field.kind !== "number" && field.kind !== "date") {
    return {
      message: `\`${term}\`: ${field.name} does not take ${op}`,
      fix: "< <= > >= work on numbers and dates (questions:>=10, taken:<2026-09-01)",
    };
  }
  if (field.kind === "number") {
    if (!/^\d+(\.\d+)?$/.test(rest)) {
      return {
        message: `\`${term}\`: \`${value}\` is not a number`,
        fix: `write a number, with < <= > >= if you like: ${field.name}:${field.name === "score" || field.name === "best" ? "<70" : ">=10"}`,
      };
    }
    return { kind: "number", op, n: Number(rest) };
  }
  if (field.kind === "date") {
    if (rest === "never" && field.name === "taken" && !comparing) return { kind: "never" };
    if (!isDay(rest)) {
      return {
        message: `\`${term}\`: \`${value}\` is not a date`,
        fix: `write the date as YYYY-MM-DD, as in ${field.name}:>=2026-09-01${field.name === "taken" ? " (or taken:never)" : ""}`,
      };
    }
    return { kind: "date", op, day: rest };
  }
  if (field.kind === "bool") {
    if (rest !== "yes" && rest !== "no") {
      return {
        message: `\`${term}\`: \`${value}\` is not yes or no`,
        fix: `write ${field.name}:yes or ${field.name}:no`,
      };
    }
    return { kind: "bool", yes: rest === "yes" };
  }
  return { kind: "text", text: fold(rest) };
}

const isError = (x: Wanted | QueryError): x is QueryError => "message" in x;

/** One word of the command line as a term: `tag:laplace,z-transform`, `-taken:never`, `luong`. */
function parseTerm(word: string): Term | QueryError {
  if (word.startsWith("--")) {
    return { message: `unknown option \`${word}\``, fix: "the options are --sort FIELD, --names, --plain and --json" };
  }
  const negate = word.startsWith("-") && word.length > 1;
  const body = negate ? word.slice(1) : word;
  const colon = body.indexOf(":");
  if (colon < 0) {
    if (body === "-")
      return { message: "`-` alone is not a term", fix: "a term is field:value, or a word in the name or title" };
    return { negate, field: null, wanted: [{ kind: "text", text: fold(body) }] };
  }
  const name = body.slice(0, colon);
  const field = FIELDS.find((f) => f.name === name.toLowerCase());
  if (name === "") return { message: `\`${word}\` has no field before the colon`, fix: FIELD_LIST };
  if (field === undefined) return unknownField(name, word, true);
  const value = body.slice(colon + 1);
  if (value === "")
    return { message: `\`${word}\` has no value`, fix: `write a value after the colon, as in ${field.name}:...` };
  const wanted: Wanted[] = [];
  for (const one of value.split(",")) {
    if (one === "")
      return { message: `\`${word}\` has an empty value between commas`, fix: "write each value, as in tag:a,b" };
    const parsed = parseValue(field, one, word);
    if (isError(parsed)) return parsed;
    wanted.push(parsed);
  }
  return { negate, field, wanted };
}

/** The terms, and `--sort FIELD` (`-FIELD` for descending). */
export function parseQuery(
  words: readonly string[],
  sort: string | null,
): { ok: true; query: Query } | ({ ok: false } & QueryError) {
  const terms: Term[] = [];
  for (const word of words) {
    const term = parseTerm(word);
    if ("message" in term) return { ok: false, ...term };
    terms.push(term);
  }
  if (sort === null) return { ok: true, query: { terms, sort: null } };
  const descending = sort.startsWith("-");
  const name = descending ? sort.slice(1) : sort;
  const field = FIELDS.find((f) => f.name === name.toLowerCase());
  if (field === undefined) {
    const e = unknownField(name, `--sort ${sort}`, false);
    return { ok: false, message: e.message, fix: `sort by one of: ${SORT_FIELDS.join(", ")}` };
  }
  if (field.kind === "list") {
    return {
      ok: false,
      message: `cannot sort by \`${name}\`: a quiz has many`,
      fix: `sort by one of: ${SORT_FIELDS.join(", ")}`,
    };
  }
  return { ok: true, query: { terms, sort: { field, descending } } };
}

const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

function holds(op: Op, c: number): boolean {
  return op === "=" ? c === 0 : op === "<" ? c < 0 : op === "<=" ? c <= 0 : op === ">" ? c > 0 : c >= 0;
}

/** Whether one value of a term matches the row's value of the field. */
function matchesOne(field: Field, have: ReturnType<Field["get"]>, want: Wanted): boolean {
  if (want.kind === "never") return have === null;
  // a quiz never taken has no score, best or date: it matches no comparison
  if (have === null) return false;
  switch (want.kind) {
    case "number":
      return typeof have === "number" && holds(want.op, have - want.n);
    case "date":
      return typeof have === "string" && holds(want.op, compare(have, want.day));
    case "bool":
      return have === want.yes;
    case "text":
      if (Array.isArray(have)) return have.some((v) => fold(v) === want.text);
      if (field.kind === "text") return fold(String(have)).includes(want.text);
      return fold(String(have)) === want.text;
  }
}

function termMatches(row: ListRow, term: Term): boolean {
  const hit =
    term.field === null
      ? term.wanted.some(
          (w) => w.kind === "text" && (fold(row.name).includes(w.text) || fold(row.title).includes(w.text)),
        )
      : term.wanted.some((w) => matchesOne(term.field as Field, (term.field as Field).get(row), w));
  return hit !== term.negate;
}

/** The rows every term matches, and then in the order asked for (by name by default), the fixed comparison. */
export function applyQuery(rows: readonly ListRow[], query: Query): ListRow[] {
  const kept = rows.filter((row) => query.terms.every((t) => termMatches(row, t)));
  const byName = (a: ListRow, b: ListRow): number => compare(a.name, b.name);
  if (query.sort === null) return kept.sort(byName);
  const { field, descending } = query.sort;
  return kept.sort((a, b) => {
    const x = field.get(a);
    const y = field.get(b);
    // a quiz with no value (never taken) goes last, whichever way the sort runs
    if (x === null || y === null) return x === y ? byName(a, b) : x === null ? 1 : -1;
    const c =
      typeof x === "number" && typeof y === "number"
        ? x - y
        : typeof x === "boolean" && typeof y === "boolean"
          ? Number(x) - Number(y)
          : compare(String(x), String(y));
    return c === 0 ? byName(a, b) : descending ? -c : c;
  });
}
