import { describe, expect, it } from "vitest";
import { parseResults, resultsOf } from "../src/core/attempt";
import { SITTING_FORMAT, SITTING_VERSION, sittingOf } from "../src/core/attempt/serialise";
import { parseSitting } from "../src/core/attempt/sitting";

/**
 * The sitting file of an `exam` bundle (TECHNICAL_DESIGN.md, section 4, "A bundle's files"): the bundle's stamp and one
 * ordinary `results-v2` per paper, unchanged. `quiz grade` reads it; every other reader of one paper's results refuses it.
 */
const attempt = (hash: string, answer: string) => ({
  quizHash: hash,
  plan: { source: "full" as const, questions: ["q1"], seed: "abc" },
  state: {
    answers: { q1: { raw: answer } },
    flagged: [],
    checked: [],
    startedAt: "2026-11-24T09:00:00+07:00",
    submittedAt: "2026-11-24T09:10:00+07:00",
    timeUsed: 600,
    timedOut: false,
    sectionTime: {},
  },
  phase: "submitted" as const,
});
const stamp = { hash: "b".repeat(64), sitting: "s1" };
const papers = [resultsOf(attempt("a".repeat(64), "1"), stamp), resultsOf(attempt("c".repeat(64), "2"), stamp)];

describe("the sitting file's shape", () => {
  it("is the bundle's stamp and each paper's results-v2, in order, unchanged", () => {
    const file = sittingOf(stamp, papers);
    expect(Object.keys(file)).toEqual(["format", "version", "bundle", "results"]);
    expect(file.format).toBe(SITTING_FORMAT);
    expect(file.version).toBe(SITTING_VERSION);
    expect(file.bundle).toEqual(stamp);
    expect(file.results).toEqual(papers);
    // each entry is exactly what the paper's own export is
    expect(file.results[0]).toEqual(resultsOf(attempt("a".repeat(64), "1"), stamp));
  });
});

describe("reading a sitting file", () => {
  const text = JSON.stringify(sittingOf(stamp, papers));

  it("reads each paper as a results file", () => {
    const read = parseSitting(text);
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.bundle).toEqual(stamp);
    expect(read.papers.map((p) => p.results.quizHash)).toEqual(["a".repeat(64), "c".repeat(64)]);
  });

  it("refuses a wrong format, a version other than 1, and a results entry that is not results-v2, and says why", () => {
    const base = JSON.parse(text);
    const bad = (change: (f: Record<string, unknown>) => void): string => {
      const f = structuredClone(base);
      change(f);
      const read = parseSitting(JSON.stringify(f));
      expect(read.ok).toBe(false);
      return read.ok ? "" : read.message;
    };
    expect(bad((f) => (f.format = "fullmark-results"))).toContain('its format is not "fullmark-sitting"');
    expect(bad((f) => (f.version = 2))).toContain("unsupported sitting version 2");
    expect(bad((f) => (f.results = []))).toContain("results");
    expect(
      bad((f) => ((f.results as Record<string, unknown>[])[1] = { format: "fullmark-results", version: 1 })),
    ).toContain("results[1]");
    expect(bad((f) => delete f.bundle)).toContain("bundle");
    expect(parseSitting("{").ok).toBe(false);
  });
});

describe("every other reader refuses a sitting file", () => {
  it("parseResults says it is a sitting file, for the commands that read one paper's results", () => {
    const read = parseResults(JSON.stringify(sittingOf(stamp, papers)));
    expect(read.ok).toBe(false);
    if (read.ok) return;
    expect(read.sitting).toBe(true);
    expect(read.message).toContain("sitting file");
  });
});
