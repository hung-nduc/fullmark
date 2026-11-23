import { describe, expect, it } from "vitest";
import { bundleFindings, kindOfChain, type PaperFacts } from "../../src/core/bundle/rules";
import { FIXED_RULES } from "../../src/core/rules/fixed";

const paper = (file: string, line: number, extra: Partial<PaperFacts> = {}): PaperFacts => ({
  file,
  line,
  id: file.replace(".md", ""),
  kind: "default",
  look: "free",
  theme: "auto",
  font: "system",
  uiLang: "en",
  timeLimit: null,
  materials: [],
  ...extra,
});
const a = paper("a.md", 3);
const b = (extra: Partial<PaperFacts> = {}) => paper("b.md", 4, extra);
const run = (mode: "free" | "level" | "exam", papers: PaperFacts[]) => bundleFindings({ mode }, papers, "BUNDLE.yaml");
const ids = (mode: "free" | "level" | "exam", papers: PaperFacts[]) =>
  run(mode, papers).map((i) => `${i.rule}@${i.line}`);

describe("the bundle rules: one passing case and one failing case each", () => {
  it("passes papers that agree", () => {
    expect(run("free", [a, b()])).toEqual([]);
    expect(run("exam", [paper("a.md", 3, { kind: "exam" }), b({ kind: "exam" })])).toEqual([]);
  });

  it("bundle.mixed-kind: papers of different kinds, at the paper that differs", () => {
    expect(ids("free", [a, b({ kind: "exam" })])).toEqual(["bundle.mixed-kind@4"]);
    expect(ids("free", [a, b()])).toEqual([]);
  });

  it("bundle.mixed-look", () => {
    expect(ids("level", [a, b({ look: "locked" })])).toEqual(["bundle.mixed-look@4"]);
  });

  it("bundle.mixed-theme: a different theme or a different font, once", () => {
    expect(ids("free", [a, b({ theme: "dark" })])).toEqual(["bundle.mixed-theme@4"]);
    expect(ids("free", [a, b({ font: "serif" })])).toEqual(["bundle.mixed-theme@4"]);
    expect(run("free", [a, b({ theme: "dark", font: "serif" })])).toHaveLength(1);
  });

  it("bundle.mixed-lang: ui_lang differs, lang may", () => {
    expect(ids("free", [a, b({ uiLang: "vi" })])).toEqual(["bundle.mixed-lang@4"]);
  });

  it("bundle.mixed-materials: the same sheets in the same order, or none; a paper with none beside papers with some", () => {
    const sheet = (name: string, source = `# ${name}\n`) => ({ name, source });
    const f = sheet("Formulas");
    const c = sheet("Constants");
    expect(run("free", [paper("a.md", 3, { materials: [f] }), b({ materials: [f] })])).toEqual([]);
    expect(ids("free", [paper("a.md", 3, { materials: [f] }), b()])).toEqual(["bundle.mixed-materials@4"]);
    expect(ids("free", [a, b({ materials: [f] })])).toEqual(["bundle.mixed-materials@4"]);
    expect(ids("free", [paper("a.md", 3, { materials: [f, c] }), b({ materials: [c, f] })])).toEqual([
      "bundle.mixed-materials@4",
    ]);
    // the same name, different content
    const edited = run("free", [
      paper("a.md", 3, { materials: [f] }),
      b({ materials: [sheet("Formulas", "# Other\n")] }),
    ]);
    expect(edited.map((i) => i.rule)).toEqual(["bundle.mixed-materials"]);
    expect(edited[0]?.message).toContain("same names");
    // line endings and trailing blanks do not count as a difference (the hash normalises them)
    expect(
      run("free", [
        paper("a.md", 3, { materials: [sheet("F", "# F\n\nx\n")] }),
        b({ materials: [sheet("F", "# F\r\n\r\nx  \r\n\r\n")] }),
      ]),
    ).toEqual([]);
  });

  it("bundle.duplicate-id: two papers with one id, at the second", () => {
    expect(ids("free", [a, b({ id: "a" })])).toEqual(["bundle.duplicate-id@4"]);
  });

  it("bundle.survey: a survey, and only that rule for it", () => {
    expect(ids("free", [a, b({ kind: "survey" })])).toEqual(["bundle.survey@4"]);
    expect(ids("exam", [paper("a.md", 3, { kind: "exam" }), b({ kind: "survey" })])).toEqual(["bundle.survey@4"]);
  });

  it("bundle.exam-kind: under exam, a paper not of kind exam (and not mixed-kind as well)", () => {
    expect(ids("exam", [paper("a.md", 3, { kind: "exam" }), b()])).toEqual(["bundle.exam-kind@4"]);
    expect(ids("exam", [a, b()])).toEqual(["bundle.exam-kind@3", "bundle.exam-kind@4"]);
    // under free and level the kind is only compared
    expect(ids("level", [a, b()])).toEqual([]);
  });

  it("bundle.paper-time: under exam, a paper with its own time_limit; under free and level it is fine", () => {
    const exam = (extra: Partial<PaperFacts>) => [paper("a.md", 3, { kind: "exam" }), b({ kind: "exam", ...extra })];
    expect(ids("exam", exam({ timeLimit: 600 }))).toEqual(["bundle.paper-time@4"]);
    expect(ids("exam", exam({}))).toEqual([]);
    expect(ids("free", [a, b({ timeLimit: 600 })])).toEqual([]);
  });

  it("every finding is an error, naming the files, with a fix, at the paper's entry in BUNDLE.yaml", () => {
    const found = run("free", [a, b({ look: "locked", uiLang: "vi" })]);
    expect(found.map((i) => i.rule)).toEqual(["bundle.mixed-look", "bundle.mixed-lang"]);
    for (const i of found) {
      expect(i).toMatchObject({ level: "error", file: "BUNDLE.yaml", line: 4 });
      expect(i.message).toContain("a.md");
      expect(i.message).toContain("b.md");
      expect(i.fix?.length).toBeGreaterThan(5);
    }
  });

  it("each rule is a registered fixed rule", () => {
    const wanted = [
      "mixed-kind",
      "mixed-look",
      "mixed-theme",
      "mixed-lang",
      "mixed-materials",
      "duplicate-id",
      "survey",
      "exam-kind",
      "paper-time",
    ].map((r) => `bundle.${r}`);
    const found = FIXED_RULES.filter((r) => r.id.startsWith("bundle.")).map((r) => r.id);
    expect(found).toEqual(wanted);
    for (const r of FIXED_RULES.filter((x) => x.id.startsWith("bundle."))) {
      expect(r).toMatchObject({ kind: "fixed", level: "error", raisedBy: "check" });
      expect(r.example).toContain("papers:");
    }
  });
});

describe("the kind of a paper", () => {
  it("follows the profile chain: exam and survey win over default", () => {
    expect(kindOfChain(["default"], "quiz")).toBe("default");
    expect(kindOfChain(["draft", "default"], "quiz")).toBe("default");
    expect(kindOfChain(["exam", "default"], "quiz")).toBe("exam");
    expect(kindOfChain(["signals-exam", "exam", "default"], "quiz")).toBe("exam");
    expect(kindOfChain(["survey", "default"], "quiz")).toBe("survey");
    expect(kindOfChain(["default"], "survey")).toBe("survey");
  });
});
