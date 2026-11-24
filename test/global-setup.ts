import { execSync } from "node:child_process";
import { resolve } from "node:path";
import { scopeTemp } from "./helpers/tmp-scope";

/**
 * Builds the CLI bundle once, before any test file runs, so the tests that run it see the current code; then scopes the
 * run's temporary folders (`scopeTemp`): they are removed when the run ends, and a folder that escapes fails it.
 */
export default function setup(): () => void {
  execSync("npm run build", { cwd: resolve(import.meta.dirname, ".."), stdio: "ignore" });
  return scopeTemp();
}
