import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** What the tests' own temporary folders are called: `fm-<what>-…` and, in the older tests, `fullmark-<what>-…`. */
const OURS = /^(fm|fullmark)-/;

const VARIABLES = ["TMPDIR", "TMP", "TEMP"] as const;

const ours = (base: string): string[] => readdirSync(base).filter((name) => OURS.test(name));

/**
 * One run's own temporary folder (step 10, 10b). The test runners (Vitest's global setup, Playwright's) call it before
 * the first test: every folder a test makes with `mkdtemp(join(tmpdir(), …))`, and every one a command the test runs
 * makes, then lands inside `<tmp>/fm-run-…`, which the returned teardown removes whole. It then checks the temporary
 * folder itself: an `fm-*` or `fullmark-*` folder that appeared beside the run's own (a test that wrote to the real
 * `/tmp`, not through `tmpdir()`) is removed and fails the run, naming it. A run that leaves nothing behind passes.
 *
 * `base` is the real temporary folder (the default is the operating system's); tests of this module pass their own.
 */
export function scopeTemp(base: string = tmpdir()): () => void {
  const before = new Set(ours(base));
  const root = mkdtempSync(join(base, "fm-run-"));
  const saved = VARIABLES.map((name) => [name, process.env[name]] as const);
  for (const name of VARIABLES) process.env[name] = root;
  return () => {
    for (const [name, value] of saved) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    const left = ours(base).filter((name) => !before.has(name));
    for (const name of left) rmSync(join(base, name), { recursive: true, force: true });
    if (left.length > 0) {
      throw new Error(
        `the run left ${left.length} temporary folder${left.length === 1 ? "" : "s"} in ${base}, outside its own scope (${left.slice(0, 5).join(", ")}${left.length > 5 ? ", …" : ""}): a test must make its folders with tmpdir()`,
      );
    }
  };
}
