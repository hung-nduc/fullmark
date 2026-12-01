import { mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** What the tests' own temporary folders are called: `fm-<what>-…` and, in the older tests, `fullmark-<what>-…`. */
const OURS = /^(fm|fullmark)-/;
/** A run's own folder is `fm-run-<pid>-…`; the older form, `fm-run-…` with no pid, matches `RUN` and not `RUN_OF`. */
const RUN = /^fm-run-/;
const RUN_OF = /^fm-run-(\d+)-/;
const DAY_MS = 24 * 60 * 60 * 1000;

const VARIABLES = ["TMPDIR", "TMP", "TEMP"] as const;

/** What a run needs from the system, so that its tests can inject it: the process id, the process check, the clock and stderr. */
export type ScopeEnv = {
  pid: number;
  alive: (pid: number) => boolean;
  now: () => number;
  warn: (text: string) => void;
};

/** Signal 0 only asks whether the process exists: `ESRCH` is gone, `EPERM` is somebody else's and alive. */
const processAlive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
};

const realEnv: ScopeEnv = {
  pid: process.pid,
  alive: processAlive,
  now: () => Date.now(),
  warn: (text) => void process.stderr.write(`${text}\n`),
};

/**
 * One run's own temporary folder (step 10, 10b; step 11, G14). The test runners (Vitest's global setup, Playwright's)
 * call it before the first test: every folder a test makes with `mkdtemp(join(tmpdir(), …))`, and every one a command
 * the test runs makes, then lands inside `<tmp>/fm-run-<pid>-…`, which the returned teardown removes whole.
 *
 * A run stopped halfway leaves its folder behind, so before it makes its own the run removes every `fm-run-*` folder
 * whose process is gone (one named in the old form, with no pid, counts as gone; one whose process is alive belongs to
 * another run and stays), and lists on stderr, without removing them, the `fm-*` folders older than a day: they may be
 * another tool's. The teardown then checks the temporary folder itself: an `fm-*` or `fullmark-*` folder that appeared
 * beside the run's own (a test that wrote to the real `/tmp`, not through `tmpdir()`) is removed and fails the run,
 * naming it; another run's `fm-run-*` folder is not one. A run that leaves nothing behind passes.
 *
 * `base` is the real temporary folder (the default is the operating system's); tests of this module pass their own, and
 * `env` for the process id, the process check, the clock and stderr.
 */
export function scopeTemp(base: string = tmpdir(), env: Partial<ScopeEnv> = {}): () => void {
  const { pid, alive, now, warn } = { ...realEnv, ...env };
  const stale: string[] = [];
  for (const name of readdirSync(base)) {
    if (RUN.test(name)) {
      const owner = RUN_OF.exec(name)?.[1];
      if (owner !== undefined && alive(Number(owner))) continue;
      try {
        rmSync(join(base, name), { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
      } catch {
        // held by something else: the next run tries again
      }
    } else if (name.startsWith("fm-")) {
      try {
        if (now() - statSync(join(base, name)).mtimeMs > DAY_MS) stale.push(name);
      } catch {
        // gone while we looked
      }
    }
  }
  if (stale.length > 0) {
    const s = stale.length === 1 ? "" : "s";
    warn(
      `fullmark: ${stale.length} temporary folder${s} in ${base} older than a day, left alone (they may be another tool's): ${stale.join(", ")}`,
    );
  }
  const ours = (): string[] => readdirSync(base).filter((name) => OURS.test(name) && !RUN.test(name));
  const before = new Set(ours());
  const root = mkdtempSync(join(base, `fm-run-${pid}-`));
  const saved = VARIABLES.map((name) => [name, process.env[name]] as const);
  for (const name of VARIABLES) process.env[name] = root;
  return () => {
    for (const [name, value] of saved) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    const left = ours().filter((name) => !before.has(name));
    for (const name of left) rmSync(join(base, name), { recursive: true, force: true });
    if (left.length > 0) {
      throw new Error(
        `the run left ${left.length} temporary folder${left.length === 1 ? "" : "s"} in ${base}, outside its own scope (${left.slice(0, 5).join(", ")}${left.length > 5 ? ", …" : ""}): a test must make its folders with tmpdir()`,
      );
    }
  };
}
