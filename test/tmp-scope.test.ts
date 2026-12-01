import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync } from "node:fs";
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

/** The runs' folders (step 11, G14): named with the process id, and a stopped run's folder removed by the next run. */
describe("a stopped run's folder", () => {
  const NOW = Date.parse("2026-12-01T10:00:00Z");
  const none = (): never => {
    throw new Error("no process is asked");
  };
  const age = (path: string, hours: number): void => {
    const at = new Date(NOW - hours * 3_600_000);
    utimesSync(path, at, at);
  };

  it("is named fm-run-<pid>-…, with the pid the run gives", () => {
    const end = scopeTemp(base, { pid: 4242, alive: none, now: () => NOW });
    expect(readdirSync(base)).toEqual([expect.stringMatching(/^fm-run-4242-[A-Za-z0-9]{6}$/)]);
    end();
    expect(readdirSync(base)).toEqual([]);
  });

  it("is removed by the next run when its process is gone, with what is in it", () => {
    mkdirSync(join(base, "fm-run-111-aaaaaa"));
    writeFileSync(join(base, "fm-run-111-aaaaaa", "x.txt"), "x");
    const asked: number[] = [];
    const end = scopeTemp(base, {
      pid: 4242,
      alive: (pid) => {
        asked.push(pid);
        return false;
      },
      now: () => NOW,
    });
    expect(asked).toEqual([111]);
    expect(existsSync(join(base, "fm-run-111-aaaaaa"))).toBe(false);
    end();
  });

  it("is left alone when its process is alive: it is another run's", () => {
    mkdirSync(join(base, "fm-run-222-bbbbbb"));
    writeFileSync(join(base, "fm-run-222-bbbbbb", "x.txt"), "x");
    const end = scopeTemp(base, { pid: 4242, alive: (pid) => pid === 222, now: () => NOW });
    expect(existsSync(join(base, "fm-run-222-bbbbbb", "x.txt"))).toBe(true);
    // and the other run's folder is not an escape from this one's scope
    expect(end).not.toThrow();
    expect(existsSync(join(base, "fm-run-222-bbbbbb"))).toBe(true);
  });

  it("is removed when it is named in the old form, with no pid, and no process is asked about it", () => {
    mkdirSync(join(base, "fm-run-Ab12Cd"));
    const end = scopeTemp(base, { pid: 4242, alive: none, now: () => NOW });
    expect(existsSync(join(base, "fm-run-Ab12Cd"))).toBe(false);
    end();
  });

  it("lists the fm-* folders older than a day on stderr without removing them, and leaves what is not ours", () => {
    const made = ["fm-old-abc123", "fm-new-def456", "fullmark-old-ghi789", "other-tool"];
    for (const name of made) mkdirSync(join(base, name));
    age(join(base, "fm-old-abc123"), 25);
    age(join(base, "fm-new-def456"), 23);
    age(join(base, "fullmark-old-ghi789"), 100);
    age(join(base, "other-tool"), 100);
    const said: string[] = [];
    const end = scopeTemp(base, { pid: 4242, alive: none, now: () => NOW, warn: (t) => said.push(t) });
    expect(said).toHaveLength(1);
    expect(said[0]).toContain("1 temporary folder in");
    expect(said[0]).toContain("fm-old-abc123");
    for (const not of ["fm-new-def456", "fullmark-old", "other-tool"]) expect(said[0], not).not.toContain(not);
    for (const name of made) expect(existsSync(join(base, name)), name).toBe(true);
    // old folders that were there before the run do not fail it
    expect(end).not.toThrow();
  });

  it("says nothing when nothing is old", () => {
    mkdirSync(join(base, "fm-new-def456"));
    age(join(base, "fm-new-def456"), 1);
    const said: string[] = [];
    scopeTemp(base, { pid: 4242, alive: none, now: () => NOW, warn: (t) => said.push(t) })();
    expect(said).toEqual([]);
  });
});
