import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { scopeTemp } from "./helpers/tmp-scope";

let base: string;
beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), "fm-scope-test-"));
});
afterEach(() => {
  rmSync(base, { recursive: true, force: true });
});

describe("the run's temporary folder", () => {
  it("points tmpdir() into one folder, and removes it with everything made there when the run ends", () => {
    const before = process.env.TMPDIR;
    const end = scopeTemp(base);
    const inside = process.env.TMPDIR as string;
    expect(inside.startsWith(join(base, "fm-run-"))).toBe(true);
    expect(tmpdir()).toBe(inside);
    // a test's folder, as every test makes it
    const made = mkdtempSync(join(tmpdir(), "fm-example-"));
    writeFileSync(join(made, "a.txt"), "x");
    end();
    expect(existsSync(made)).toBe(false);
    expect(existsSync(inside)).toBe(false);
    expect(process.env.TMPDIR).toBe(before);
  });

  it("passes when nothing was left beside it, whatever was in the folder before", () => {
    mkdirSync(join(base, "fm-old-leftover"));
    const end = scopeTemp(base);
    expect(end).not.toThrow();
    expect(existsSync(join(base, "fm-old-leftover"))).toBe(true);
  });

  it("fails the run, naming it, when an fm-* folder is left outside the scope", () => {
    const end = scopeTemp(base);
    mkdirSync(join(base, "fm-escaped-abc123"));
    mkdirSync(join(base, "fullmark-escaped-def456"));
    mkdirSync(join(base, "other-tool"));
    expect(end).toThrow(/left 2 temporary folders.*fm-escaped-abc123.*fullmark-escaped-def456/);
    // the folders are removed, so one failure does not fail the next run too; what is not ours stays
    expect(existsSync(join(base, "fm-escaped-abc123"))).toBe(false);
    expect(existsSync(join(base, "other-tool"))).toBe(true);
  });
});
