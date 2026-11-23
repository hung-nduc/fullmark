// biome-ignore-all lint/suspicious/noExplicitAny: tests edit JSON files freely
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runGrade } from "../../src/cli/grade";
import { runLibraryStats } from "../../src/cli/library-stats";
import { loadQuiz } from "../../src/cli/load";
import { runReplay } from "../../src/cli/replay-command";
import { parseResults, resultsOf } from "../../src/core/attempt";
import { capture, quiz, tempTree } from "../helpers/cli";
import { attemptFor } from "../helpers/grading";
import { cleanTemps } from "../helpers/library";
import { buildHistory } from "../helpers/library-history";

/**
 * A results file from a bundle page carries `"bundle": {"hash", "sitting"}` (TECHNICAL_DESIGN.md, section 4). Every reader
 * of a results file ignores it: the same file without the key gives the same score and the same page.
 */
const QUIZ = quiz("- [x] a\n- [ ] b");
const STAMP = { hash: "c".repeat(64), sitting: "k3j9x0q1b7w2m5ra" };

let trees: { done(): void }[] = [];
afterEach(() => {
  for (const t of trees) t.done();
  trees = [];
  cleanTemps();
});

const GRADE = {
  quiz: "q.md",
  output: null,
  grades: null,
  json: true,
  web: false,
  name: null,
  timeout: null,
  open: false,
  port: null,
  version: "1.0.0-test",
  plain: true,
};

function files() {
  const t = tempTree({ "q.md": QUIZ });
  trees.push(t);
  const hash = loadQuiz(join(t.dir, "q.md")).hash as string;
  const attempt = { ...attemptFor({ q: { choice: 0 } }), quizHash: hash };
  writeFileSync(join(t.dir, "plain.json"), `${JSON.stringify(resultsOf(attempt), null, 2)}\n`);
  writeFileSync(join(t.dir, "bundled.json"), `${JSON.stringify(resultsOf(attempt, STAMP), null, 2)}\n`);
  return t.dir;
}

describe("a results file with a bundle field", () => {
  it("is a valid results-v2 file, and the key is read back", () => {
    const dir = files();
    const read = parseResults(readFileSync(join(dir, "bundled.json"), "utf8"));
    expect(read.ok && read.results.bundle).toEqual(STAMP);
    const plain = parseResults(readFileSync(join(dir, "plain.json"), "utf8"));
    expect(plain.ok && "bundle" in plain.results).toBe(false);
  });

  it("quiz grade gives the same score with and without it", async () => {
    const dir = files();
    const out: Record<string, any> = {};
    for (const name of ["plain", "bundled"]) {
      const c = capture(dir);
      expect(await runGrade([`${name}.json`], GRADE, c.io)).toBe(0);
      out[name] = JSON.parse(readFileSync(join(dir, `${name}-report.json`), "utf8"));
    }
    expect(out.bundled).toEqual(out.plain);
    expect(out.plain.score).toBeDefined();
  });

  it("quiz replay writes the same page for it", async () => {
    const dir = files();
    for (const name of ["plain", "bundled"]) {
      const c = capture(dir);
      const exit = await runReplay(
        [`${name}.json`],
        {
          quiz: "q.md",
          grades: null,
          output: null,
          builtAt: "2026-10-28T10:00:00+07:00",
          uiLang: null,
          fonts: null,
          plain: true,
          json: false,
          open: false,
          noOpen: true,
          version: "1.0.0-test",
        },
        c.io,
      );
      expect(exit).toBe(0);
    }
    // the page embeds the results file as it was read, so the two pages differ only in that text
    const strip = (name: string) =>
      readFileSync(join(dir, `${name}-replay.html`), "utf8").replace(
        /<script type="application\/json" id="fm-data">[\s\S]*?<\/script>/,
        "",
      );
    expect(strip("bundled")).toBe(strip("plain"));
  });

  it("the library reads it as it reads any attempt: library stats counts the same", async () => {
    const t = await buildHistory();
    const before = t.at();
    expect(runLibraryStats("study", { json: true }, before.io)).toBe(0);
    const dir = join(t.lib, "quizzes", "study", "results");
    const first = readdirSync(dir).sort()[0] as string;
    const file = JSON.parse(readFileSync(join(dir, first), "utf8"));
    writeFileSync(join(dir, first), `${JSON.stringify({ ...file, bundle: STAMP }, null, 2)}\n`);
    const after = t.at();
    expect(runLibraryStats("study", { json: true }, after.io)).toBe(0);
    expect(after.out).toEqual(before.out);
  });
});
