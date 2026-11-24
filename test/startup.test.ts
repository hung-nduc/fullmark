import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * The startup budget (TECHNICAL_DESIGN.md, section 7): fullmark's own share of `quiz --version` and `quiz check` on a
 * small quiz is under its limit below (a command loads only what it uses: test/cli-graph.test.ts). The share is the median of the CLI's time minus the median of a bare `node -e ""`, both
 * timed in this run the same number of times, so a slow moment of the laptop moves both. `npm test` runs this file on
 * its own, after the others. A share over the limit is measured once more (the best of the two counts). All three
 * numbers are printed with --silent=false. Each command is run once, untimed, before its rounds: right after a build
 * the first run reads the files from a cold disk cache (step 6, G6).
 */
/**
 * Set from three runs on 2026-10-30 (2h2): the best of each run's two rounds was 35, 16 and 1 ms for `--version` and
 * 98, 92 and 114 ms for `check`; each limit is the largest of those times 1.5, rounded up to the next 10 ms.
 */
const LIMIT_VERSION_MS = 60;
const LIMIT_CHECK_MS = 180;
/**
 * `quiz __complete` (the shells' Tab, COMMANDS.md): a subcommand or a flag is a start like `--version`'s, so it has its limit;
 * a value read from the library (a quiz name) has the 100 ms COMMANDS.md gives it. Measured on 2026-11-23: about 25 and 65 ms.
 */
const LIMIT_COMPLETE_MS = LIMIT_VERSION_MS;
/** `quiz guide --plain` prints a file of the package, as `--version` prints a line: it has its limit (step 10, 10d). */
const LIMIT_GUIDE_MS = LIMIT_VERSION_MS;
const LIMIT_COMPLETE_LIBRARY_MS = 100;
const RUNS = 7;
const ROUNDS = 2;
const cli = resolve(import.meta.dirname, "..", "dist", "cli.js");
const HISTORY = resolve(import.meta.dirname, "fixtures", "library-history", "lib");

const QUIZ = [
  "---",
  "title: Small quiz",
  "---",
  "",
  "## Which number is prime? {type=single id=prime tags=numbers}",
  "",
  "- [ ] Four, which is two times two",
  "- [x] Seven, which has no divisors but one and itself",
  "- [ ] Nine, which is three times three",
  "",
  "::: explanation",
  "Seven has no divisors except one and itself, so it is prime. Four and nine are squares.",
  ":::",
  "",
].join("\n");

let dir: string;
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "fullmark-startup-"));
  mkdirSync(join(dir, ".git"));
  writeFileSync(join(dir, "quiz.md"), QUIZ);
  cpSync(HISTORY, join(dir, "lib"), { recursive: true });
});
afterAll(() => {
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

/** One run that is not timed: it warms the disk cache. */
function warm(args: string[]): void {
  spawnSync(process.execPath, args, { cwd: dir, env: startupEnv(), stdio: "ignore" });
}

function startupEnv(): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = {
    ...process.env,
    NO_COLOR: "1",
    HOME: dir,
    USERPROFILE: dir,
    APPDATA: dir,
    XDG_CONFIG_HOME: dir,
  };
  delete env.FULLMARK_CONFIG;
  // the library a completion reads: a copy of the history fixture, never the owner's
  env.FULLMARK_LIBRARY = join(dir, "lib");
  return env;
}

function median(args: string[], quiz: boolean): number {
  const times: number[] = [];
  const env = startupEnv();
  for (let i = 0; i < RUNS; i++) {
    const start = process.hrtime.bigint();
    const r = spawnSync(process.execPath, args, { cwd: dir, env, stdio: "ignore" });
    times.push(Number(process.hrtime.bigint() - start) / 1e6);
    if (quiz) expect(r.status).toBe(0);
  }
  times.sort((a, b) => a - b);
  return times[Math.floor(RUNS / 2)] ?? Number.NaN;
}

/** The median of the CLI's time minus the median of bare Node's, measured together so the two see the same load. */
function share(label: string, args: string[], limit: number): number {
  const rounds: number[] = [];
  warm(["-e", ""]);
  warm([cli, ...args]);
  for (let round = 0; round < ROUNDS; round++) {
    const bare = median(["-e", ""], false);
    const cliTime = median([cli, ...args], true);
    rounds.push(cliTime - bare);
    console.log(
      `startup: ${label}: CLI ${cliTime.toFixed(0)} ms, bare Node ${bare.toFixed(0)} ms, share ${(cliTime - bare).toFixed(0)} ms (limit ${limit} ms)`,
    );
    if ((rounds.at(-1) ?? Number.POSITIVE_INFINITY) < limit) break;
  }
  return Math.min(...rounds);
}

describe("startup budget", () => {
  it("quiz --version costs under its limit beyond bare Node", () => {
    expect(share("quiz --version", ["--version"], LIMIT_VERSION_MS)).toBeLessThan(LIMIT_VERSION_MS);
  }, 60_000);

  it("quiz check on a small quiz costs under its limit beyond bare Node", () => {
    expect(share("quiz check", ["check", "quiz.md"], LIMIT_CHECK_MS)).toBeLessThan(LIMIT_CHECK_MS);
  }, 60_000);

  it("quiz guide --plain (and a guide piped, which is the same) costs under the limit of quiz --version beyond bare Node", () => {
    // the Markdown as it is: it loads no parser, no renderer, no highlighter (test/cli-graph.test.ts)
    expect(share("quiz guide --plain", ["guide", "--plain"], LIMIT_GUIDE_MS)).toBeLessThan(LIMIT_GUIDE_MS);
  }, 60_000);

  it("quiz __complete for a subcommand costs under its limit beyond bare Node", () => {
    const limit = LIMIT_COMPLETE_MS;
    expect(share("quiz __complete lib", ["__complete", "lib"], limit)).toBeLessThan(limit);
  }, 60_000);

  it("quiz __complete for a library quiz name costs under 100 ms beyond bare Node", () => {
    const limit = LIMIT_COMPLETE_LIBRARY_MS;
    expect(share("quiz __complete library take", ["__complete", "library", "take", "t"], limit)).toBeLessThan(limit);
  }, 60_000);
});
