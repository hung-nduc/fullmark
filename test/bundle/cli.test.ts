import { copyFileSync, cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { type BundleBuildOptions, runBundleBuild } from "../../src/cli/bundle-build";
import { type BundleCheckRunOptions, runBundleCheck } from "../../src/cli/bundle-check";
import type { PageData } from "../../src/page/data";
import { capture, tempTree } from "../helpers/cli";

const root = resolve(import.meta.dirname, "..", "..");
const fixtures = join(root, "test", "fixtures", "bundle");

const check = (o: Partial<BundleCheckRunOptions> = {}): BundleCheckRunOptions => ({
  profile: null,
  config: null,
  strict: false,
  json: false,
  plain: true,
  ...o,
});
const build = (o: Partial<BundleBuildOptions> = {}): BundleBuildOptions => ({
  profile: null,
  config: null,
  strict: false,
  output: null,
  builtAt: "2026-11-23T10:00:00+07:00",
  uiLang: null,
  fonts: null,
  plain: true,
  json: false,
  version: "1.3.0-test",
  ...o,
});

let trees: { done(): void }[] = [];
afterEach(() => {
  for (const t of trees) t.done();
  trees = [];
});
/** A temporary folder holding a copy of `test/fixtures/bundle` and `examples/course`, and the extra files. */
const world = (files: Record<string, string> = {}) => {
  const t = tempTree({ ".git/HEAD": "" });
  trees.push(t);
  cpSync(fixtures, join(t.dir, "bundle"), { recursive: true });
  cpSync(join(root, "examples", "course"), join(t.dir, "course"), { recursive: true });
  // the extra files go over the copies
  for (const [path, text] of Object.entries(files)) writeFileSync(join(t.dir, path), text);
  return t.dir;
};
type Json = {
  rule?: string;
  line?: number;
  status?: string;
  file?: string;
  message?: string;
  bytes?: number;
  issues: Json[];
  errors: Json[];
  bundle: { papers: Json[]; hash: string };
};
const jsonLines = (lines: string[]) => lines.map((l) => JSON.parse(l) as Json);
const dataOf = (html: string): PageData =>
  JSON.parse(/<script type="application\/json" id="fm-data">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? "null");

describe("bundle check: each paper, then the bundle", () => {
  it("a clean bundle of each mode passes, with the papers' lines and then the bundle's", () => {
    const dir = world();
    for (const mode of ["free", "level", "exam"]) {
      const c = capture(dir);
      expect(runBundleCheck(`course/${mode}.yaml`, check(), c.io)).toBe(0);
      expect(c.err).toEqual([]);
      expect(c.out.at(-1)).toBe(`course/${mode}.yaml: 0 errors, 0 warnings`);
      expect(c.out.filter((l) => l.startsWith("course/0"))).toHaveLength(6);
    }
  });

  it("each bundle.* rule refuses its fixture, naming the files and with the line of the paper's entry", () => {
    const dir = world();
    const cases: [string, string, number][] = [
      ["mixed-kind", "bundle.mixed-kind", 4],
      ["mixed-look", "bundle.mixed-look", 4],
      ["mixed-theme", "bundle.mixed-theme", 4],
      ["mixed-theme-font", "bundle.mixed-theme", 4],
      ["mixed-lang", "bundle.mixed-lang", 4],
      ["mixed-materials", "bundle.mixed-materials", 4],
      ["mixed-materials-content", "bundle.mixed-materials", 4],
      ["mixed-materials-other", "bundle.mixed-materials", 4],
      ["duplicate-id", "bundle.duplicate-id", 4],
      ["survey", "bundle.survey", 4],
      ["exam-kind", "bundle.exam-kind", 5],
      ["paper-time", "bundle.paper-time", 5],
    ];
    for (const [name, rule, line] of cases) {
      const c = capture(dir);
      const code = runBundleCheck(`bundle/invalid/${name}.yaml`, check({ json: true }), c.io);
      const last = jsonLines(c.out).at(-1) as Json;
      expect(code, name).toBe(1);
      expect(
        last.issues.map((i) => `${i.rule}@${i.line}`),
        name,
      ).toEqual([`${rule}@${line}`]);
      expect(last.issues[0]?.file).toBe(`bundle/invalid/${name}.yaml`);
      expect(last.issues[0]?.message, name).toMatch(/\.md/);
    }
  });

  it("each refused key or value exits 1 with its rule and line, and the papers are not checked", () => {
    const dir = world();
    const cases: [string, string, number][] = [
      ["unknown-key", "syntax.unknown-key", 2],
      ["bad-mode", "syntax.value", 2],
      ["unlock-not-level", "syntax.value", 2],
      ["bad-unlock", "syntax.value", 3],
      ["time-limit-not-exam", "syntax.value", 2],
      ["bad-time-limit", "syntax.value", 3],
      ["no-title", "syntax.value", 1],
      ["no-papers", "syntax.value", 1],
      ["one-paper", "syntax.value", 2],
      ["paper-twice", "syntax.value", 2],
      ["bad-id", "syntax.value", 2],
      ["bad-yaml", "syntax.yaml", 2],
    ];
    for (const [name, rule, line] of cases) {
      const c = capture(dir);
      const code = runBundleCheck(`bundle/invalid/${name}.yaml`, check({ json: true }), c.io);
      const lines = jsonLines(c.out);
      expect(code, name).toBe(1);
      expect(lines, name).toHaveLength(1);
      expect(
        lines[0]?.issues.map((i) => `${i.rule}@${i.line}`),
        name,
      ).toEqual([`${rule}@${line}`]);
    }
    // the `- file: … time:` form: one error for each entry
    const c = capture(dir);
    runBundleCheck("bundle/invalid/paper-form.yaml", check({ json: true }), c.io);
    expect(jsonLines(c.out)[0]?.issues.map((i) => `${i.rule}@${i.line}`)).toEqual(["syntax.value@3", "syntax.value@5"]);
  });

  it("a paper with errors is reported as `check` reports it, the bundle is refused, and the rules wait", () => {
    const dir = world({
      "bundle/papers/a.md": "---\ntitle: A\nid: a\n---\n\n## Q {type=single id=q}\n\n- [x] only one\n",
    });
    const c = capture(dir);
    expect(runBundleCheck("bundle/valid/free.yaml", check(), c.io)).toBe(1);
    expect(c.out).toContain("bundle/papers/a.md:6: error choice.count: a choice question needs at least two choices");
    expect(c.out.at(-1)).toBe("bundle/valid/free.yaml: 0 errors, 0 warnings");
  });

  it("a paper that cannot be read exits 2", () => {
    const c = capture(world());
    expect(runBundleCheck("bundle/invalid/missing-paper.yaml", check(), c.io)).toBe(2);
    expect(c.err).toContain("bundle/papers/missing.md: cannot read the file: no such file");
  });

  it("a BUNDLE.yaml that cannot be read exits 2, with --json's error object", () => {
    const c = capture(world());
    expect(runBundleCheck("nope.yaml", check({ json: true }), c.io)).toBe(2);
    expect(jsonLines(c.out)).toEqual([
      { status: "error", file: "nope.yaml", message: "cannot read the file: no such file" },
    ]);
  });

  it("--json: one object per paper in `check`'s shape, then the bundle's with a `bundle` object", () => {
    const c = capture(world());
    expect(runBundleCheck("course/level.yaml", check({ json: true }), c.io)).toBe(0);
    const lines = jsonLines(c.out);
    expect(lines).toHaveLength(4);
    expect(lines.slice(0, 3).map((l) => l.file)).toEqual([
      "course/01-waves.md",
      "course/02-spectra.md",
      "course/03-drill.md",
    ]);
    for (const l of lines.slice(0, 3))
      expect(Object.keys(l)).toEqual([
        "status",
        "file",
        "profile",
        "config",
        "errors",
        "warnings",
        "issues",
        "ignored",
      ]);
    expect(lines[3]).toMatchObject({
      status: "ok",
      file: "course/level.yaml",
      errors: 0,
      warnings: 0,
      issues: [],
      bundle: { id: "level", title: "Signals, course 1: in levels", mode: "level", unlock: 80, timeLimit: null },
    });
    expect(lines[3]?.bundle.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(lines[3]?.bundle.papers.map((p) => p.status)).toEqual(["ok", "ok", "ok"]);
  });

  it("--strict makes a warning fail, as in `check`", () => {
    const dir = world({
      "bundle/papers/b.md":
        "---\ntitle: B\nid: b\n---\n\n## Q? {type=single id=q}\n\n- [x] The very long and detailed correct answer\n- [ ] no\n- [ ] nope\n",
    });
    const plain = capture(dir);
    expect(runBundleCheck("bundle/valid/free.yaml", check(), plain.io)).toBe(0);
    const strict = capture(dir);
    expect(runBundleCheck("bundle/valid/free.yaml", check({ strict: true }), strict.io)).toBe(1);
  });
});

describe("bundle build", () => {
  it("writes <id>.html next to the BUNDLE.yaml, holding every paper in order, with the bundle in its data", async () => {
    const dir = world();
    const c = capture(dir);
    expect(await runBundleBuild("course/exam.yaml", build(), c.io)).toBe(0);
    expect(c.out).toEqual(["course/exam.yaml: wrote course/exam.html"]);
    const data = dataOf(readFileSync(join(dir, "course", "exam.html"), "utf8"));
    expect(data.quizzes.map((q) => q.id)).toEqual(["waves", "spectra", "drill"]);
    expect(data.bundle).toMatchObject({
      id: "exam",
      title: "Signals, course 1: the sitting",
      mode: "exam",
      timeLimit: 1800,
    });
    expect(data.bundle?.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(data.bundle).not.toHaveProperty("unlock");
    // the hash is the check's
    const k = capture(dir);
    runBundleCheck("course/exam.yaml", check({ json: true }), k.io);
    expect(jsonLines(k.out).at(-1)?.bundle.hash).toBe(data.bundle?.hash);
  });

  it("the id names the file: `id:` over the file's name; -o over both", async () => {
    const dir = world({
      "named.yaml": "title: T\nid: my-course\npapers: [course/01-waves.md, course/02-spectra.md]\n",
    });
    const c = capture(dir);
    expect(await runBundleBuild("named.yaml", build(), c.io)).toBe(0);
    expect(existsSync(join(dir, "my-course.html"))).toBe(true);
    expect(await runBundleBuild("named.yaml", build({ output: "out/x.html" }), capture(dir).io)).toBe(0);
    expect(existsSync(join(dir, "out", "x.html"))).toBe(true);
  });

  it("level carries `unlock`, and --ui-lang is applied to every paper after the restrictions", async () => {
    const dir = world();
    expect(await runBundleBuild("course/level.yaml", build({ uiLang: "vi" }), capture(dir).io)).toBe(0);
    const data = dataOf(readFileSync(join(dir, "course", "level.html"), "utf8"));
    expect(data.bundle).toMatchObject({ mode: "level", unlock: 80 });
    expect(data.quizzes.map((q) => q.uiLang)).toEqual(["vi", "vi", "vi"]);
    // grading is unchanged: the papers' hashes are their own
    expect(data.quizzes.map((q) => q.lang)).toEqual(["en", "en", "en"]);
  });

  it("is byte-identical across builds with the same --built-at", async () => {
    const dir = world();
    await runBundleBuild("course/free.yaml", build(), capture(dir).io);
    const first = readFileSync(join(dir, "course", "free.html"));
    await runBundleBuild("course/free.yaml", build(), capture(dir).io);
    expect(readFileSync(join(dir, "course", "free.html")).equals(first)).toBe(true);
  });

  it("writes nothing when the check finds errors, and says what `bundle check` says", async () => {
    const dir = world();
    const c = capture(dir);
    expect(await runBundleBuild("bundle/invalid/mixed-look.yaml", build(), c.io)).toBe(1);
    expect(existsSync(join(dir, "bundle", "invalid", "mixed-look.html"))).toBe(false);
    expect(c.out.join("\n")).toContain("error bundle.mixed-look:");
    const j = capture(dir);
    expect(await runBundleBuild("bundle/invalid/mixed-look.yaml", build({ json: true }), j.io)).toBe(1);
    const line = jsonLines(j.out)[0];
    expect(line).toMatchObject({ status: "failed", output: null, bytes: null, warnings: [] });
    expect(line?.errors.map((e) => e.rule)).toEqual(["bundle.mixed-look"]);
  });

  it("--json is build's line: status, output, bytes, errors, warnings", async () => {
    const dir = world();
    const c = capture(dir);
    expect(await runBundleBuild("course/free.yaml", build({ json: true }), c.io)).toBe(0);
    const [line] = jsonLines(c.out);
    expect(Object.keys(line ?? {})).toEqual(["status", "output", "bytes", "errors", "warnings"]);
    expect(line).toMatchObject({ status: "built", output: "course/free.html", errors: [], warnings: [] });
    expect(line?.bytes).toBe(readFileSync(join(dir, "course", "free.html")).length);
  });

  it("refuses a bad --built-at, --fonts and --ui-lang before anything is built", async () => {
    const dir = world();
    for (const [o, message] of [
      [{ builtAt: "yesterday" }, "--built-at yesterday is not an ISO date and time, such as 2026-10-24T09:00:00+07:00"],
      [{ fonts: "some" }, "--fonts some is not one of quiz, all, none"],
      [{ uiLang: "xx" }, "--ui-lang xx is not one of en, vi"],
    ] as const) {
      const c = capture(dir);
      expect(await runBundleBuild("course/free.yaml", build(o), c.io)).toBe(2);
      expect(c.err).toEqual([message]);
    }
    expect(existsSync(join(dir, "course", "free.html"))).toBe(false);
  });

  it("over warn-mb the size message names the three heaviest papers, and the page is written", async () => {
    const dir = world({
      "fullmark.toml":
        '[profiles.p]\nextends = "default"\nrules."build.size" = { level = \'warning\', warn-mb = 0.1 }\n',
    });
    const c = capture(dir);
    expect(await runBundleBuild("course/free.yaml", build({ profile: "p" }), c.io)).toBe(0);
    const message = c.out.find((l) => l.includes("build.size")) ?? "";
    expect(message).toMatch(
      /^course\/free\.yaml:1: warning build\.size: the page is \d+\.\d MB .*over warn-mb 0\.1 MB; the heaviest papers are /,
    );
    expect(message).toContain("course/02-spectra.md");
    expect((message.match(/\(about /g) ?? []).length).toBe(3);
    expect(existsSync(join(dir, "course", "free.html"))).toBe(true);
  });

  it("--strict turns that warning into an error and writes nothing", async () => {
    const dir = world({
      "fullmark.toml":
        '[profiles.p]\nextends = "default"\nrules."build.size" = { level = \'warning\', warn-mb = 0.1 }\n',
    });
    expect(await runBundleBuild("course/free.yaml", build({ profile: "p", strict: true }), capture(dir).io)).toBe(1);
    expect(existsSync(join(dir, "course", "free.html"))).toBe(false);
  });
});

describe("bundle build with a file missing next to the program (step 10, G14)", () => {
  const FILES = ["page.en.js", "page.vi.js", "page.css", "bundle.en.js", "bundle.vi.js", "bundle.css"];
  /** Expected texts, as test/golden-fn keeps them; `FULLMARK_GOLDEN_UPDATE=1` rewrites them. */
  const golden = (name: string, text: string): void => {
    const file = join(root, "test", "golden-fn", name);
    if (process.env.FULLMARK_GOLDEN_UPDATE === "1") writeFileSync(file, text);
    expect(existsSync(file), name).toBe(true);
    expect(text).toBe(readFileSync(file, "utf8"));
  };
  const refusal = async (without: string[]) => {
    const dir = world();
    const runtime = tempTree({});
    trees.push(runtime);
    for (const f of FILES) if (!without.includes(f)) copyFileSync(join(root, "dist", f), join(runtime.dir, f));
    const c = capture(dir);
    const exit = await runBundleBuild("course/free.yaml", build(), { ...c.io, runtimeDir: runtime.dir });
    expect(existsSync(join(dir, "course", "free.html"))).toBe(false);
    return { exit, text: `exit ${exit}\n${c.err.join("\n")}\n${c.out.join("\n")}\n` };
  };

  it("names the bundle runtime", async () => {
    const r = await refusal(["bundle.vi.js"]);
    expect(r.exit).toBe(2);
    golden("bundle-build-missing-runtime.txt", r.text);
  });

  it("names the bundle's styles", async () => {
    const r = await refusal(["bundle.css"]);
    expect(r.exit).toBe(2);
    golden("bundle-build-missing-css.txt", r.text);
  });

  it("names the page runtime", async () => {
    const r = await refusal(["page.en.js"]);
    expect(r.exit).toBe(2);
    golden("bundle-build-missing-page.txt", r.text);
  });

  it("names every kind of file that is missing", async () => {
    const r = await refusal(["bundle.en.js", "bundle.css"]);
    expect(r.text).toContain("the bundle runtime (bundle.en.js) and the bundle's styles (bundle.css) are missing");
  });
});

describe("a single-quiz page is not a bundle", () => {
  it("every example builds with no `bundle` key in its data", async () => {
    const { runBuild } = await import("../../src/cli/build");
    const { base } = await import("../helpers/build");
    const names = readdirSync(join(root, "examples")).filter((n) => existsSync(join(root, "examples", n, "quiz.md")));
    const dir = tempTree({ ".git/HEAD": "" });
    trees.push(dir);
    for (const n of names) {
      cpSync(join(root, "examples", n), join(dir.dir, n), { recursive: true });
      const c = capture(dir.dir);
      expect(await runBuild([`${n}/quiz.md`], base, c.io), n).toBe(0);
      const data = dataOf(readFileSync(join(dir.dir, n, "quiz.html"), "utf8"));
      expect(data, n).not.toHaveProperty("bundle");
      expect(data.quizzes, n).toHaveLength(1);
    }
    expect(names.length).toBeGreaterThanOrEqual(8);
    writeFileSync(join(dir.dir, "done"), "");
  });
});
