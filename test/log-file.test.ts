import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { type BuildIo, runBuild } from "../src/cli/build";
import { emit } from "../src/cli/fail";
import { type LogFs, logText, openLog, realLogFs } from "../src/cli/log-file";
import { localIso } from "../src/cli/time";
import { base } from "./helpers/build";
import { capture, quiz, tempTree } from "./helpers/cli";

/**
 * `--log FILE` (COMMANDS.md, Common options; step 11, G1 to G3, G17). The writer is tested with the clock and the file
 * system injected; `build` is run in process, with a real temporary folder, to see that the log holds what `--json`
 * prints. The goldens are in test/golden/{build,bundle,library}/log-*; `--watch` is in test/build/watch.test.ts.
 */

const dist = resolve(import.meta.dirname, "../dist");
const AT = new Date("2026-11-24T22:21:05+07:00");

/** A file system in memory: folders and files by path, and what each write added. */
function memory(folders: string[], files: Record<string, string> = {}) {
  const dirs = new Set(folders);
  const content = new Map<string, string>(Object.entries(files));
  let failWrites = false;
  const fs: LogFs = {
    kind: (path) => (dirs.has(path) ? "dir" : content.has(path) ? "file" : null),
    append(path, text) {
      if (failWrites) throw new Error("no space left on device");
      content.set(path, (content.get(path) ?? "") + text);
    },
  };
  return {
    fs,
    content,
    breakWrites: () => {
      failWrites = true;
    },
  };
}

const CWD = resolve("/work");
const io = (extra: Record<string, unknown> = {}) => {
  const c = capture(CWD);
  return { ...c, io: { ...c.io, now: () => AT, ...extra } };
};

describe("the log's lines", () => {
  it("are the object with `time` first, the local time with its offset, and one LF", () => {
    const text = logText({ status: "built", output: "q.html" }, AT);
    expect(text).toBe(`{"time":"${localIso(AT)}","status":"built","output":"q.html"}\n`);
    expect(Object.keys(JSON.parse(text))[0]).toBe("time");
    expect(localIso(AT)).toMatch(/^2026-11-2[45]T\d\d:\d\d:05[+-]\d\d:\d\d$/);
  });

  it("keep text as UTF-8, with no BOM and no CR", () => {
    const text = logText({ status: "error", message: "không đọc được: ð" }, AT);
    expect(text.startsWith("\uFEFF")).toBe(false);
    expect(text).toContain("không đọc được");
    expect(text).not.toContain("\r");
    expect(text.endsWith("}\n")).toBe(true);
  });
});

describe("opening the log", () => {
  it("creates a file that is missing, in a folder that exists, and adds nothing to it", () => {
    const m = memory([CWD]);
    const t = io();
    const opened = openLog(t.io, "build.jsonl", false, m.fs);
    expect("io" in opened).toBe(true);
    expect(m.content.get(join(CWD, "build.jsonl"))).toBe("");
    expect(t.out).toEqual([]);
    expect(t.err).toEqual([]);
  });

  it("appends after what the file already holds, one line per call, the clock read each time", () => {
    const old = '{"time":"2026-11-23T09:00:00+07:00","status":"built"}\n';
    const m = memory([CWD], { [join(CWD, "build.jsonl")]: old });
    const times = [new Date("2026-11-24T22:21:05+07:00"), new Date("2026-11-24T22:21:09+07:00")];
    const t = io({ now: () => times.shift() as Date });
    const opened = openLog(t.io, "build.jsonl", false, m.fs);
    if (!("io" in opened)) throw new Error("not opened");
    opened.io.log?.({ status: "built", file: "a.md" });
    opened.io.log?.({ status: "done", ok: 1, failed: 0 });
    const lines = (m.content.get(join(CWD, "build.jsonl")) as string).split("\n");
    expect(lines[0]).toBe(old.trimEnd());
    expect(lines[1]).toBe(
      `{"time":"${localIso(new Date("2026-11-24T22:21:05+07:00"))}","status":"built","file":"a.md"}`,
    );
    expect(lines[2]).toBe(
      `{"time":"${localIso(new Date("2026-11-24T22:21:09+07:00"))}","status":"done","ok":1,"failed":0}`,
    );
    expect(lines[3]).toBe("");
  });

  it("a folder that does not exist is exit 2, before anything is written, and says so as --json does", () => {
    const m = memory([CWD]);
    const plain = io();
    expect(openLog(plain.io, "nowhere/build.jsonl", false, m.fs)).toEqual({ exit: 2 });
    expect(plain.err).toEqual(["--log nowhere/build.jsonl: the folder nowhere does not exist"]);
    expect(plain.out).toEqual([]);
    const json = io();
    expect(openLog(json.io, "nowhere/build.jsonl", true, m.fs)).toEqual({ exit: 2 });
    expect(json.out.map((l) => JSON.parse(l))).toEqual([
      { status: "error", message: "--log nowhere/build.jsonl: the folder nowhere does not exist" },
    ]);
    expect(m.content.size).toBe(0);
  });

  it("a folder given as the file is exit 2", () => {
    const m = memory([CWD, join(CWD, "logs")]);
    const t = io();
    expect(openLog(t.io, "logs", false, m.fs)).toEqual({ exit: 2 });
    expect(t.err).toEqual(["--log logs is a folder, and a file is needed"]);
  });

  it("a file that cannot be created is exit 2", () => {
    const m = memory([CWD]);
    m.breakWrites();
    const t = io();
    expect(openLog(t.io, "build.jsonl", false, m.fs)).toEqual({ exit: 2 });
    expect(t.err[0]).toMatch(/^--log build\.jsonl: cannot write to build\.jsonl: no space left on device$/);
  });

  it("says why in plain words, not with the system's message (COMMANDS.md, Paths in output)", () => {
    const m = memory([CWD]);
    const denied: LogFs = {
      kind: m.fs.kind,
      append() {
        throw Object.assign(new Error("EACCES: permission denied, open '/somewhere/else/build.jsonl'"), {
          code: "EACCES",
        });
      },
    };
    const t = io();
    expect(openLog(t.io, "build.jsonl", false, denied)).toEqual({ exit: 2 });
    expect(t.err).toEqual(["--log build.jsonl: cannot write to build.jsonl: permission denied"]);
  });

  it("a line that cannot be written later is one warning, and the command goes on", () => {
    const m = memory([CWD]);
    const t = io();
    const opened = openLog(t.io, "build.jsonl", false, m.fs);
    if (!("io" in opened)) throw new Error("not opened");
    m.breakWrites();
    opened.io.log?.({ status: "built" });
    opened.io.log?.({ status: "done" });
    expect(t.err).toEqual(["warning: cannot write to the log build.jsonl: no space left on device"]);
  });

  it("does not change the io it is given", () => {
    const m = memory([CWD]);
    const t = io();
    const opened = openLog(t.io, "build.jsonl", false, m.fs);
    if (!("io" in opened)) throw new Error("not opened");
    expect(t.io.log).toBeUndefined();
    expect(opened.io.cwd).toBe(t.io.cwd);
  });
});

describe("emit", () => {
  it("prints the line under --json, logs it whether or not, and prints nothing otherwise", () => {
    const logged: Record<string, unknown>[] = [];
    const t = io({ log: (l: Record<string, unknown>) => logged.push(l) });
    emit(t.io, false, { status: "a" });
    expect(t.out).toEqual([]);
    emit(t.io, true, { status: "b" });
    expect(t.out).toEqual(['{"status":"b"}']);
    expect(logged).toEqual([{ status: "a" }, { status: "b" }]);
    const bare = io();
    emit(bare.io, false, { status: "c" });
    expect(bare.out).toEqual([]);
  });
});

describe("the real file system", () => {
  let trees: { done(): void }[] = [];
  afterEach(() => {
    for (const t of trees) t.done();
    trees = [];
  });

  it("appends UTF-8 bytes with LF ends and no BOM, on every system", () => {
    const t = tempTree({ ".git/keep": "" });
    trees.push(t);
    const c = capture(t.dir);
    const opened = openLog({ ...c.io, now: () => AT }, "build.jsonl", false, realLogFs);
    if (!("io" in opened)) throw new Error("not opened");
    opened.io.log?.({ status: "error", message: "đ" });
    opened.io.log?.({ status: "done" });
    const bytes = readFileSync(join(t.dir, "build.jsonl"));
    expect([...bytes.subarray(0, 3)]).not.toEqual([0xef, 0xbb, 0xbf]);
    expect(bytes.includes(0x0d)).toBe(false);
    expect(bytes.toString("utf8").split("\n")).toHaveLength(3);
    expect(bytes.toString("utf8")).toContain("đ");
  });
});

describe("build --log, in process", () => {
  let trees: { done(): void }[] = [];
  afterEach(() => {
    for (const t of trees) t.done();
    trees = [];
  });

  const run = async (
    opts: Partial<typeof base> & { log: string },
    files: Record<string, string>,
    patterns: string[],
  ) => {
    const t = tempTree({ ".git/keep": "", ...files });
    trees.push(t);
    const c = capture(t.dir);
    const exit = await runBuild(patterns, { ...base, ...opts }, {
      ...c.io,
      runtimeDir: dist,
      now: () => AT,
    } as BuildIo);
    return { dir: t.dir, exit, out: c.out, err: c.err };
  };
  const logOf = (dir: string, name = "build.jsonl"): Record<string, unknown>[] =>
    readFileSync(join(dir, name), "utf8")
      .split("\n")
      .filter((l) => l !== "")
      .map((l) => JSON.parse(l));

  it("the log holds the lines --json prints, each with its time first; stdout is what --json alone prints", async () => {
    const files = { "a.md": quiz(), "b.md": quiz("- [x] a\n- [x] b", "title: T", "Q {type=single}") };
    const both = await run({ log: "build.jsonl", json: true }, files, ["a.md", "b.md"]);
    const jsonOnly = await run({ log: "unused.jsonl", json: true }, files, ["a.md", "b.md"]);
    expect(both.exit).toBe(1);
    expect(both.out).toEqual(jsonOnly.out);
    const log = logOf(both.dir);
    expect(log.map((l) => Object.keys(l)[0])).toEqual(["time", "time", "time"]);
    expect(log.map(({ time, ...rest }) => rest)).toEqual(both.out.map((l) => JSON.parse(l)));
    expect(log.every((l) => l.time === localIso(AT))).toBe(true);
  });

  it("without --json, stdout and stderr are what they are today, and the log is the same lines", async () => {
    const files = { "a.md": quiz(), "b.md": quiz("- [x] a\n- [x] b", "title: T", "Q {type=single}") };
    const logged = await run({ log: "build.jsonl" }, files, ["a.md", "b.md"]);
    const plain = await run({ log: "other.jsonl" }, files, ["a.md", "b.md"]);
    expect(logged.out).toEqual(plain.out);
    expect(logged.out.some((l) => l.startsWith("{"))).toBe(false);
    const withJson = await run({ log: "x.jsonl", json: true }, files, ["a.md", "b.md"]);
    expect(logOf(logged.dir).map(({ time, ...rest }) => rest)).toEqual(withJson.out.map((l) => JSON.parse(l)));
  });

  it("a second run appends to the first", async () => {
    const t = tempTree({ ".git/keep": "", "a.md": quiz() });
    trees.push(t);
    for (let i = 0; i < 2; i++) {
      const c = capture(t.dir);
      await runBuild(["a.md"], { ...base, log: "build.jsonl" }, {
        ...c.io,
        runtimeDir: dist,
        now: () => AT,
      } as BuildIo);
    }
    expect(logOf(t.dir).map((l) => l.status)).toEqual(["built", "built"]);
  });

  it("a missing folder stops before anything is built or written", async () => {
    const r = await run({ log: "nowhere/build.jsonl" }, { "a.md": quiz() }, ["a.md"]);
    expect(r.exit).toBe(2);
    expect(r.out).toEqual([]);
    expect(r.err).toEqual(["--log nowhere/build.jsonl: the folder nowhere does not exist"]);
    expect(() => readFileSync(join(r.dir, "a.html"))).toThrow();
  });

  it("a usage error is logged too, as --json would print it", async () => {
    const r = await run({ log: "build.jsonl", serve: true }, { "a.md": quiz() }, ["a.md"]);
    expect(r.exit).toBe(2);
    expect(logOf(r.dir).map(({ time, ...rest }) => rest)).toEqual([
      { status: "error", message: "--serve needs --watch" },
    ]);
  });

  it("the build file's lines are logged too: one per file, then the summary", async () => {
    const files = { "a.md": quiz(), "build.toml": '[[build]]\nfiles = ["a.md"]\n' };
    const r = await run({ log: "build.jsonl", buildFile: "build.toml" }, files, []);
    expect(r.exit).toBe(0);
    expect(logOf(r.dir).map((l) => l.status)).toEqual(["built"]);
    const again = await run(
      { log: "build.jsonl", buildFile: "build.toml" },
      { ...files, "build.toml": "[[build]]\n" },
      [],
    );
    expect(again.exit).toBe(2);
    expect(logOf(again.dir)[0]).toMatchObject({ status: "error", file: "build.toml" });
  });
});
