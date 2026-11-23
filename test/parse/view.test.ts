import { describe, expect, it } from "vitest";
import { parse } from "../../src/core/parse";
import { found, parseBody, quizText } from "./helpers";

const Q = "## Q {type=single id=q}\n\n- [x] a\n- [ ] b";

describe("front matter: view", () => {
  it("reads `view: rapid` into the IR, and a quiz without the key has no `view` at all", () => {
    expect(parseBody(Q, "title: T\nview: rapid").quiz?.frontMatter.view).toBe("rapid");
    const plain = parseBody(Q).quiz?.frontMatter;
    expect(plain).not.toHaveProperty("view");
    // the IR serialises as it did before the key existed
    expect(JSON.stringify(plain)).not.toContain("view");
  });

  it("refuses any other value as syntax.value, at the key's line", () => {
    for (const bad of ["slow", "normal", '""', "true", "[rapid]"]) {
      expect(found(Q, `title: T\nview: ${bad}`), bad).toEqual(["syntax.value@3"]);
    }
  });

  it("is forbidden in a survey (survey.forbidden), as `feedback: instant` is", () => {
    const body = "## Q {type=single id=q}\n\n- [ ] a\n- [ ] b";
    expect(found(body, "title: T\nkind: survey\nview: rapid")).toEqual(["survey.forbidden@4"]);
  });
});

describe("view.type", () => {
  const TYPES: Record<string, string> = {
    fields: "## F {type=fields id=f}\n\n```answer\nfields:\n  - {label: A, value: 1}\n```",
    ordering: "## O {type=ordering id=o}\n\n1. one\n2. two",
    matching: "## M {type=matching id=m}\n\n- a :: 1\n- b :: 2",
    essay: "## E {type=essay id=e}\n\nExplain.",
    code: "## C {type=code id=c language=python}\n\nWrite it.",
  };
  const SHORT = [
    Q,
    "## T {type=truefalse id=t}\n\n```answer\nvalue: true\n```",
    "## N {type=numeric id=n}\n\n```answer\nvalue: 1\n```",
    '## S {type=short id=s}\n\n```answer\naccept: ["a"]\n```',
    "## B {type=blanks id=b}\n\nThe [[sky]] is blue.",
    "## U {type=multi id=u}\n\n- [x] a\n- [x] b\n- [ ] c",
  ].join("\n\n");

  it("lets every short type through", () => {
    const result = parse(quizText(SHORT, "title: T\nview: rapid"), "t.md");
    expect(result.issues.map((i) => i.rule)).toEqual([]);
    expect(result.quiz?.frontMatter.view).toBe("rapid");
  });

  it("gives one finding per question of another type, at the question's line", () => {
    const body = `${Q}\n\n${TYPES.essay}\n\n${TYPES.ordering}\n\n${TYPES.matching}\n\n${TYPES.code}\n\n${TYPES.fields}`;
    const text = quizText(body, "title: T\nview: rapid");
    const lines = text.split("\n");
    const at = (heading: string) => lines.findIndex((l) => l.startsWith(heading)) + 1;
    const result = parse(text, "t.md");
    const finds = result.issues.filter((i) => i.rule === "view.type");
    expect(finds.map((i) => i.line)).toEqual([at("## E "), at("## O "), at("## M "), at("## C "), at("## F ")]);
    expect(finds.every((i) => i.level === "error")).toBe(true);
    expect(finds.map((i) => i.message)).toEqual(
      ["essay", "ordering", "matching", "code", "fields"].map((t) => expect.stringContaining(`\`${t}\``)),
    );
    // a syntax error is an error: no quiz
    expect(result.quiz).toBeNull();
  });

  it("is raised for every other type, in every section", () => {
    const text = quizText(`# One\n\n${Q}\n\n# Two\n\n${TYPES.essay}`, "title: T\nview: rapid");
    expect(parse(text, "t.md").issues.map((i) => i.rule)).toEqual(["view.type"]);
  });

  it("is not raised when the quiz does not ask for the rapid view", () => {
    expect(parse(quizText(`${Q}\n\n${TYPES.essay}`), "t.md").issues.map((i) => i.rule)).toEqual([]);
  });

  it("is left to survey.forbidden in a survey, which has only its own finding for the key", () => {
    const body = "## Q {type=scale id=q}\n\n```answer\nmin: 1\nmax: 5\n```";
    const rules = parse(quizText(body, "title: T\nkind: survey\nview: rapid"), "t.md").issues.map((i) => i.rule);
    expect(rules).not.toContain("view.type");
    expect(rules).toContain("survey.forbidden");
  });
});
