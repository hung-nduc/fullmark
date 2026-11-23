import { describe, expect, it } from "vitest";
import { parseBundle } from "../../src/core/bundle/schema";

const parse = (text: string, file = "course/BUNDLE.yaml") => parseBundle(text, file);
const rules = (text: string) => parse(text).issues.map((i) => `${i.rule}@${i.line}`);

describe("BUNDLE.yaml: the keys", () => {
  it("reads every key, with the defaults", () => {
    const r = parse("title: The course\npapers: [a.md, b.md]\n");
    expect(r.issues).toEqual([]);
    expect(r.bundle).toMatchObject({
      title: "The course",
      id: "bundle",
      mode: "free",
      unlock: null,
      timeLimit: null,
      papers: [
        { path: "a.md", line: 2 },
        { path: "b.md", line: 2 },
      ],
    });
  });

  it("the id defaults to the file's name without .yaml, slugged", () => {
    expect(parse("title: T\npapers: [a.md, b.md]", "x/Signals Course.yaml").bundle?.id).toBe("signals-course");
    expect(parse("title: T\npapers: [a.md, b.md]", "level.yml").bundle?.id).toBe("level");
  });

  it("`id` names the bundle, under the quiz id's rules", () => {
    expect(parse("title: T\nid: my-course\npapers: [a.md, b.md]").bundle?.id).toBe("my-course");
    expect(rules("title: T\nid: My Course\npapers: [a.md, b.md]")).toEqual(["syntax.value@2"]);
  });

  it("`mode` is free, level or exam", () => {
    for (const mode of ["free", "level", "exam"]) {
      expect(parse(`title: T\nmode: ${mode}\npapers: [a.md, b.md]`).bundle?.mode).toBe(mode);
    }
    expect(rules("title: T\nmode: quiz\npapers: [a.md, b.md]")).toEqual(["syntax.value@2"]);
  });

  it("`unlock` is for level: done (the default) or a percentage", () => {
    const level = (extra: string) => parse(`title: T\nmode: level\n${extra}\npapers: [a.md, b.md]`);
    expect(level("").bundle?.unlock).toBe("done");
    expect(level("unlock: done").bundle?.unlock).toBe("done");
    expect(level("unlock: 80%").bundle?.unlock).toBe(80);
    expect(level("unlock: 62.5%").bundle?.unlock).toBe(62.5);
    for (const bad of ["0%", "101%", "80", "soon"])
      expect(level(`unlock: ${bad}`).issues.map((i) => i.rule)).toEqual(["syntax.value"]);
    // under another mode it is refused, at its own line
    expect(rules("title: T\nunlock: 80%\npapers: [a.md, b.md]")).toEqual(["syntax.value@2"]);
  });

  it("`time_limit` is for exam, written as front matter's is", () => {
    const exam = (v: string) => parse(`title: T\nmode: exam\ntime_limit: ${v}\npapers: [a.md, b.md]`);
    expect(exam("90s").bundle?.timeLimit).toBe(90);
    expect(exam("45m").bundle?.timeLimit).toBe(2700);
    expect(exam("1h30m").bundle?.timeLimit).toBe(5400);
    expect(exam("soon").issues.map((i) => i.rule)).toEqual(["syntax.value"]);
    expect(parse("title: T\nmode: exam\npapers: [a.md, b.md]").bundle?.timeLimit).toBeNull();
    expect(rules("title: T\ntime_limit: 30m\npapers: [a.md, b.md]")).toEqual(["syntax.value@2"]);
  });

  it("`title` and `papers` are required, and a paper list holds at least two files", () => {
    expect(rules("papers: [a.md, b.md]")).toEqual(["syntax.value@1"]);
    expect(rules("title: T")).toEqual(["syntax.value@1"]);
    expect(rules("title: T\npapers: [a.md]")).toEqual(["syntax.value@2"]);
    expect(rules("title: T\npapers: a.md")).toEqual(["syntax.value@2"]);
  });

  it("papers are paths only: the `- file: … time:` form and a path twice are refused, each at its line", () => {
    expect(rules("title: T\npapers:\n  - file: a.md\n    time: 10m\n  - b.md")).toEqual(["syntax.value@3"]);
    expect(rules("title: T\npapers:\n  - a.md\n  - a.md\n  - b.md")).toEqual(["syntax.value@4"]);
  });

  it("an unknown key is syntax.unknown-key, with a suggestion", () => {
    const r = parse("title: T\nmod: free\npapers: [a.md, b.md]");
    expect(r.issues.map((i) => `${i.rule}@${i.line}`)).toEqual(["syntax.unknown-key@2"]);
    expect(r.issues[0]?.fix).toContain("mode");
    expect(r.bundle).toBeNull();
  });

  it("a YAML that does not parse is reported at the parser's line", () => {
    expect(rules("title: T\npapers: [a.md, b.md")).toEqual(["syntax.yaml@2"]);
  });

  it("a file that is not a mapping is refused", () => {
    expect(rules("- a.md\n- b.md")).toEqual(["syntax.value@1"]);
    expect(rules("")).toEqual(["syntax.value@1"]);
  });

  it("every issue names the file it came from", () => {
    expect(parse("title: T\nmod: free\npapers: [a.md, b.md]").issues.map((i) => i.file)).toEqual([
      "course/BUNDLE.yaml",
    ]);
  });
});
