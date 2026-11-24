import { describe, expect, it } from "vitest";
import { applyQuery, FIELD_NAMES, fold, parseQuery, SORT_FIELDS } from "../src/cli/library-query";
import type { ListRow } from "../src/cli/library-row";

/**
 * The filters and the sort of `quiz library list` (step 10, G6; COMMANDS.md, "Filters (new in 1.5)"): the parser and the
 * matching are pure, so they are tested on rows made here, one field at a time.
 */
const row = (over: Partial<ListRow>): ListRow => ({
  name: "q",
  id: "q",
  title: "Q",
  kind: "quiz",
  lang: "en",
  profile: "default",
  tags: [],
  types: ["single"],
  shelves: [],
  questions: 10,
  points: 10,
  versions: 1,
  attempts: 0,
  score: null,
  best: null,
  weak: [],
  added: "2026-09-01",
  updated: "2026-09-01",
  taken: null,
  changed: false,
  ungraded: false,
  flagged: 0,
  ...over,
});

const rows: ListRow[] = [
  row({
    name: "laplace",
    title: "Ước lượng và Laplace",
    tags: ["laplace", "z-transform"],
    types: ["essay", "single"],
    lang: "vi",
    kind: "exam",
    profile: "exam",
    shelves: ["public", "dtech-class"],
    questions: 20,
    points: 40,
    versions: 3,
    attempts: 5,
    score: 62.5,
    best: 80,
    weak: ["z-transform", "poles"],
    added: "2026-08-01",
    updated: "2026-10-15",
    taken: "2026-11-02",
    changed: true,
    ungraded: true,
  }),
  row({
    name: "fourier",
    title: "Fourier series",
    tags: ["fourier"],
    types: ["numeric", "single"],
    questions: 12,
    points: 12,
    versions: 1,
    attempts: 2,
    score: 90,
    best: 95,
    weak: ["fourier"],
    added: "2026-09-10",
    updated: "2026-09-10",
    taken: "2026-09-12",
  }),
  row({ name: "never-taken", title: "Never taken", tags: ["draft"], questions: 5, points: 5 }),
];

/** The names of the rows the terms keep, in the order shown. */
function names(terms: string[], sort: string | null = null): string[] {
  const q = parseQuery(terms, sort);
  if (!q.ok) throw new Error(`${q.message}`);
  return applyQuery(rows, q.query).map((r) => r.name);
}
const refusal = (terms: string[], sort: string | null = null) => {
  const q = parseQuery(terms, sort);
  if (q.ok) throw new Error(`${terms.join(" ")} was accepted`);
  return q;
};

describe("a term is field:value, and every term must match", () => {
  it("no terms keep every quiz, by name", () => {
    expect(names([])).toEqual(["fourier", "laplace", "never-taken"]);
  });

  it("name and title match a substring, tag any question tag, type a question of the type", () => {
    expect(names(["name:lap"])).toEqual(["laplace"]);
    expect(names(["title:series"])).toEqual(["fourier"]);
    expect(names(["tag:z-transform"])).toEqual(["laplace"]);
    // a tag is a whole tag, not a part of one
    expect(names(["tag:laplac"])).toEqual([]);
    expect(names(["type:numeric"])).toEqual(["fourier"]);
    expect(names(["type:single"])).toEqual(["fourier", "laplace", "never-taken"]);
  });

  it("kind, lang and profile are exact; shelf is an entry on the shelf; weak a tag among the weakest", () => {
    expect(names(["kind:exam"])).toEqual(["laplace"]);
    expect(names(["lang:vi"])).toEqual(["laplace"]);
    expect(names(["lang:v"])).toEqual([]);
    expect(names(["profile:exam"])).toEqual(["laplace"]);
    expect(names(["shelf:public"])).toEqual(["laplace"]);
    expect(names(["shelf:private"])).toEqual([]);
    expect(names(["weak:poles"])).toEqual(["laplace"]);
    expect(names(["weak:fourier"])).toEqual(["fourier"]);
  });

  it("terms are ANDed", () => {
    expect(names(["type:single", "lang:vi"])).toEqual(["laplace"]);
    expect(names(["type:single", "lang:vi", "tag:fourier"])).toEqual([]);
  });

  it("a field name is not case sensitive, and the value of a text field is not either", () => {
    expect(names(["TAG:Laplace"])).toEqual(["laplace"]);
  });
});

describe("negation and any-of", () => {
  it("a dash before a term negates it", () => {
    expect(names(["-tag:laplace"])).toEqual(["fourier", "never-taken"]);
    expect(names(["-lang:vi", "-tag:draft"])).toEqual(["fourier"]);
    expect(names(["-fourier"])).toEqual(["laplace", "never-taken"]);
  });

  it("a comma means any of the values", () => {
    expect(names(["tag:laplace,fourier"])).toEqual(["fourier", "laplace"]);
    expect(names(["tag:laplace,z-transform"])).toEqual(["laplace"]);
    expect(names(["-tag:laplace,fourier"])).toEqual(["never-taken"]);
    expect(names(["questions:5,12"])).toEqual(["fourier", "never-taken"]);
    expect(names(["questions:<6,>=20"])).toEqual(["laplace", "never-taken"]);
  });
});

describe("numbers", () => {
  it("equal, <, <=, > and >= on questions, points, versions and attempts", () => {
    expect(names(["questions:12"])).toEqual(["fourier"]);
    expect(names(["questions:<12"])).toEqual(["never-taken"]);
    expect(names(["questions:<=12"])).toEqual(["fourier", "never-taken"]);
    expect(names(["questions:>12"])).toEqual(["laplace"]);
    expect(names(["questions:>=12"])).toEqual(["fourier", "laplace"]);
    expect(names(["points:>=40"])).toEqual(["laplace"]);
    expect(names(["versions:>1"])).toEqual(["laplace"]);
    expect(names(["attempts:0"])).toEqual(["never-taken"]);
    expect(names(["attempts:>=2", "attempts:<5"])).toEqual(["fourier"]);
  });

  it("score and best are percents, and a quiz never taken matches neither", () => {
    expect(names(["score:<70"])).toEqual(["laplace"]);
    expect(names(["score:>=62.5"])).toEqual(["fourier", "laplace"]);
    expect(names(["best:>90"])).toEqual(["fourier"]);
    expect(names(["best:<=80"])).toEqual(["laplace"]);
    // never taken matches no comparison, so it is left out of every one of them
    expect(names(["score:<100"])).toEqual(["fourier", "laplace"]);
    expect(names(["best:>=0"])).toEqual(["fourier", "laplace"]);
    // and a negated one keeps it
    expect(names(["-score:<70"])).toEqual(["fourier", "never-taken"]);
  });
});

describe("dates", () => {
  it("added, updated and taken take YYYY-MM-DD, with the comparisons", () => {
    expect(names(["added:2026-09-10"])).toEqual(["fourier"]);
    expect(names(["added:<2026-09-01"])).toEqual(["laplace"]);
    expect(names(["updated:>=2026-10-01"])).toEqual(["laplace"]);
    expect(names(["taken:>=2026-09-01"])).toEqual(["fourier", "laplace"]);
    expect(names(["taken:<2026-10-01"])).toEqual(["fourier"]);
    expect(names(["taken:2026-11-02"])).toEqual(["laplace"]);
  });

  it("taken:never is a quiz never taken, and a never taken quiz has no date to compare", () => {
    expect(names(["taken:never"])).toEqual(["never-taken"]);
    expect(names(["-taken:never"])).toEqual(["fourier", "laplace"]);
    expect(names(["taken:never,2026-09-12"])).toEqual(["fourier", "never-taken"]);
    expect(names(["taken:<2099-01-01"])).toEqual(["fourier", "laplace"]);
  });
});

describe("yes and no", () => {
  it("changed and ungraded", () => {
    expect(names(["changed:yes"])).toEqual(["laplace"]);
    expect(names(["changed:no"])).toEqual(["fourier", "never-taken"]);
    expect(names(["ungraded:yes"])).toEqual(["laplace"]);
    expect(names(["-ungraded:yes"])).toEqual(["fourier", "never-taken"]);
  });
});

describe("a bare word", () => {
  it("matches the name or the title, ignoring case", () => {
    expect(names(["FOURIER"])).toEqual(["fourier"]);
    expect(names(["series"])).toEqual(["fourier"]);
    expect(names(["taken"])).toEqual(["never-taken"]);
  });

  it("ignores Vietnamese diacritics on both sides: luong finds Ước lượng", () => {
    expect(names(["luong"])).toEqual(["laplace"]);
    expect(names(["ước"])).toEqual(["laplace"]);
    expect(names(["uoc"])).toEqual(["laplace"]);
    expect(names(["ƯỚC", "LƯỢNG"])).toEqual(["laplace"]);
    expect(names(["title:luong"])).toEqual(["laplace"]);
    expect(fold("Đường đi Ước lượng")).toBe("duong di uoc luong");
  });
});

describe("--sort", () => {
  it("is by name unless asked", () => {
    expect(names([], "name")).toEqual(["fourier", "laplace", "never-taken"]);
    expect(names([], "-name")).toEqual(["never-taken", "laplace", "fourier"]);
  });

  it("takes a field, and - for descending, a quiz without a value last either way", () => {
    expect(names([], "score")).toEqual(["laplace", "fourier", "never-taken"]);
    expect(names([], "-score")).toEqual(["fourier", "laplace", "never-taken"]);
    expect(names([], "-best")).toEqual(["fourier", "laplace", "never-taken"]);
    expect(names([], "taken")).toEqual(["fourier", "laplace", "never-taken"]);
    expect(names([], "-taken")).toEqual(["laplace", "fourier", "never-taken"]);
    expect(names([], "-questions")).toEqual(["laplace", "fourier", "never-taken"]);
    expect(names([], "added")).toEqual(["laplace", "never-taken", "fourier"]);
    expect(names([], "-changed")).toEqual(["laplace", "fourier", "never-taken"]);
  });

  it("ties fall back to the name, and a sort comes after the filters", () => {
    expect(names([], "versions")).toEqual(["fourier", "never-taken", "laplace"]);
    expect(names(["-tag:laplace"], "-questions")).toEqual(["fourier", "never-taken"]);
  });
});

describe("what is refused, with the fields and the nearest", () => {
  it("an unknown field names the nearest and lists the fields", () => {
    const e = refusal(["tags:laplace"]);
    expect(e.message).toBe("unknown field `tags` in `tags:laplace` (did you mean `tag:`?)");
    expect(e.fix).toBe(`the fields are: ${FIELD_NAMES.join(", ")}`);
    expect(refusal(["scor:5"]).message).toContain("did you mean `score:`?");
    expect(refusal(["colour:red"]).message).toBe("unknown field `colour` in `colour:red`");
    expect(refusal([":red"]).message).toContain("no field before the colon");
  });

  it("a malformed value says what it should be", () => {
    expect(refusal(["score:abc"]).message).toBe("`score:abc`: `abc` is not a number");
    expect(refusal(["questions:1.2.3"]).message).toContain("is not a number");
    expect(refusal(["questions:<"]).message).toContain("is not a number");
    expect(refusal(["taken:12-11-2026"]).message).toContain("is not a date");
    expect(refusal(["added:2026-13-01"]).message).toContain("is not a date");
    expect(refusal(["added:2026-02-30"]).message).toContain("is not a date");
    expect(refusal(["added:never"]).message).toContain("is not a date");
    expect(refusal(["taken:<never"]).message).toContain("is not a date");
    expect(refusal(["changed:maybe"]).message).toContain("is not yes or no");
    expect(refusal(["tag:"]).message).toContain("has no value");
    expect(refusal(["tag:a,,b"]).message).toContain("empty value");
  });

  it("a comparison on text, a list or a yes/no is refused", () => {
    expect(refusal(["tag:>a"]).message).toBe("`tag:>a`: tag does not take >");
    expect(refusal(["name:<=a"]).message).toContain("does not take <=");
    expect(refusal(["changed:>yes"]).message).toContain("does not take >");
  });

  it("an option the command does not know, and a bare dash", () => {
    expect(refusal(["--nope"]).message).toBe("unknown option `--nope`");
    expect(refusal(["-"]).message).toContain("not a term");
  });

  it("a sort by an unknown field, or by one a quiz has many of", () => {
    const e = refusal([], "scor");
    expect(e.message).toBe("unknown field `scor` in `--sort scor` (did you mean `score`?)");
    expect(e.fix).toBe(`sort by one of: ${SORT_FIELDS.join(", ")}`);
    expect(refusal([], "-tag").message).toBe("cannot sort by `tag`: a quiz has many");
    expect(SORT_FIELDS).not.toContain("tag");
  });

  it("every field is documented: the list is COMMANDS.md's", () => {
    expect(FIELD_NAMES).toEqual([
      "name",
      "title",
      "tag",
      "type",
      "kind",
      "lang",
      "profile",
      "shelf",
      "questions",
      "points",
      "versions",
      "attempts",
      "score",
      "best",
      "weak",
      "added",
      "updated",
      "taken",
      "changed",
      "ungraded",
    ]);
  });
});
