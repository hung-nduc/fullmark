// biome-ignore-all lint/suspicious/noExplicitAny: tests edit JSON files freely
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runBundleGrade } from "../../src/cli/bundle-grade";
import { capture } from "../helpers/cli";

/**
 * `quiz bundle grade` and which file is a paper's result (step 10, G12): its last submit of the whole paper or its bank
 * draw in the sitting, never a one-part attempt or a Retry missed, whatever the time it was submitted.
 */
const root = resolve(import.meta.dirname, "..", "..");
const inputs = join(root, "test", "golden", "bundle", "grade-free", "input");

let dir: string;
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function sitting(): void {
  dir = mkdtempSync(join(tmpdir(), "fm-bundle-grade-"));
  cpSync(join(root, "examples", "course"), join(dir, "course"), { recursive: true });
  for (const name of ["waves", "spectra", "drill"]) cpSync(join(inputs, `${name}.json`), join(dir, `${name}.json`));
}

/** The waves results, as another attempt of the same sitting: `edit` changes it, and it is written as `name`. */
function another(name: string, edit: (file: any) => void): void {
  const file = JSON.parse(readFileSync(join(dir, "waves.json"), "utf8"));
  edit(file);
  writeFileSync(join(dir, name), JSON.stringify(file));
}

async function overall(...files: string[]): Promise<string> {
  const c = capture(dir);
  const code = await runBundleGrade("course/free.yaml", files, { json: false }, c.io);
  expect(code, c.err.join("\n")).toBe(0);
  return c.out.find((line) => line.startsWith("Overall")) ?? "";
}

describe("quiz bundle grade: a paper's result in the sitting", () => {
  it("is the whole paper: a later one-part attempt of the paper does not replace it", async () => {
    sitting();
    const whole = await overall("waves.json", "spectra.json", "drill.json");
    expect(whole).toBe("Overall 4 of 21 points, 19%");
    // one part of waves, nothing answered, submitted after the whole paper
    another("waves-part.json", (f) => {
      f.plan = { source: "section", section: "periods", questions: ["freq", "sinusoid", "omega"] };
      f.state.answers = {};
      f.state.submittedAt = "2026-11-24T09:30:00";
    });
    expect(await overall("waves.json", "waves-part.json", "spectra.json", "drill.json")).toBe(whole);
  });

  it("is the whole paper: a later Retry missed does not replace it either", async () => {
    sitting();
    const whole = await overall("waves.json", "spectra.json", "drill.json");
    another("waves-retry.json", (f) => {
      f.plan = { source: "retry", questions: ["freq", "omega"] };
      f.state.answers = {};
      f.state.submittedAt = "2026-11-24T09:30:00";
    });
    expect(await overall("waves.json", "waves-retry.json", "spectra.json", "drill.json")).toBe(whole);
  });

  it("is none when only a one-part attempt was sent: the paper counts as not taken", async () => {
    sitting();
    another("waves-part.json", (f) => {
      f.plan = { source: "section", section: "periods", questions: ["freq", "sinusoid", "omega"] };
    });
    const c = capture(dir);
    const code = await runBundleGrade(
      "course/free.yaml",
      ["waves-part.json", "spectra.json", "drill.json"],
      { json: false },
      c.io,
    );
    expect(code).toBe(0);
    expect(c.err.join("\n")).toContain("no results for paper waves");
  });
});
