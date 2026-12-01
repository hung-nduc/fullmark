import * as nodeFs from "node:fs";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  type BackgroundDeps,
  type Copy,
  copyArguments,
  KEEP_MS,
  removeOldLogs,
  runBackground,
} from "../../src/cli/background";
import { COPY_ENV } from "../../src/cli/background-copy";
import type { Io } from "../../src/cli/ids";

/**
 * `--background`'s parent with the spawn, the clock, the process check and the waiting injected: no copy is started and
 * no timer runs. The real copy is `background.test.ts`.
 */
const ARGV = [
  "/usr/bin/node",
  "/opt/fullmark/dist/cli.js",
  "serve",
  "quiz.md",
  "--background",
  "--json",
  "--timeout",
  "5",
];
const LISTENING = {
  status: "listening",
  url: "http://127.0.0.1:5000/x/",
  port: 5000,
  pid: 4242,
  results: "quiz-results.json",
};

function harness(script: (step: number, h: Harness) => void, now = 1_000_000_000_000) {
  const folder = mkdtempSync(join(tmpdir(), "fm-background-unit-"));
  const out: string[] = [];
  const err: string[] = [];
  const io: Io = {
    out: (t) => out.push(t),
    err: (t) => err.push(t),
    errRaw: (t) => err.push(t),
    cwd: folder,
    tty: false,
  };
  const calls: { command: string; args: string[]; options: Parameters<BackgroundDeps["spawn"]>[2] }[] = [];
  let onExit: ((code: number | null, signal: string | null) => void) | undefined;
  let onError: ((error: Error) => void) | undefined;
  let steps = 0;
  const h: Harness = {
    folder,
    log: join(folder, "fullmark", "serve-4242.log"),
    write: (text) => appendFileSync(h.log, text),
    exit: (code) => onExit?.(code, null),
    fail: (message) => onError?.(new Error(message)),
  };
  const deps: BackgroundDeps = {
    spawn(command, args, options) {
      calls.push({ command, args, options });
      const copy: Copy = {
        pid: 4242,
        unref: () => undefined,
        on(event: string, listener: never) {
          if (event === "exit") onExit = listener;
          else onError = listener;
        },
      } as Copy;
      return copy;
    },
    fs: nodeFs,
    tmpdir: () => folder,
    now: () => now,
    alive: () => false,
    // the injected wait is the script's turn: the copy "runs" while the parent waits
    sleep: async () => {
      steps += 1;
      // the first wait is before the log is named; the script starts after that
      if (steps > 1) script(steps - 1, h);
    },
    execPath: "/usr/bin/node",
    env: { PATH: "/bin" },
    pid: 77,
  };
  return { deps, io, out, err, calls, h };
}

type Harness = {
  folder: string;
  log: string;
  write(text: string): void;
  exit(code: number): void;
  fail(message: string): void;
};

describe("--background's copy", () => {
  it("is the same command line without --background, run by the same program", () => {
    expect(copyArguments(ARGV)).toEqual(["/opt/fullmark/dist/cli.js", "serve", "quiz.md", "--json", "--timeout", "5"]);
    // after `--` an argument is a file's name, whatever it says
    expect(copyArguments(["node", "cli.js", "serve", "--background", "--", "--background"])).toEqual([
      "cli.js",
      "serve",
      "--",
      "--background",
    ]);
  });

  it("is started detached and hidden, stdin ignored, both outputs in one file, and told it is a copy", async () => {
    const t = harness((step, h) => {
      if (step === 1) h.write(`${JSON.stringify(LISTENING)}\n`);
    });
    expect(await runBackground({ argv: ARGV, json: true }, t.io, t.deps)).toBe(0);
    expect(t.calls).toHaveLength(1);
    const call = t.calls[0] as (typeof t.calls)[number];
    expect(call.command).toBe("/usr/bin/node");
    expect(call.args).toEqual(copyArguments(ARGV));
    expect(call.options.detached).toBe(true);
    expect(call.options.windowsHide).toBe(true);
    expect(call.options.stdio[0]).toBe("ignore");
    expect(call.options.stdio[1]).toBe(call.options.stdio[2]);
    expect(call.options.env[COPY_ENV]).toBe("1");
    expect(call.options.env.PATH).toBe("/bin");
    t.deps.fs.rmSync(t.h.folder, { recursive: true, force: true });
  });

  it("makes the parent print the listening line with the log added, and exit 0, once the copy listens", async () => {
    const t = harness((step, h) => {
      // the copy is slow: the line comes in two pieces, and the parent waits for the whole line
      if (step === 1) h.write(`${JSON.stringify(LISTENING).slice(0, 20)}`);
      if (step === 2) h.write(`${JSON.stringify(LISTENING).slice(20)}\nserving quiz.md\n`);
    });
    expect(await runBackground({ argv: ARGV, json: true }, t.io, t.deps)).toBe(0);
    expect(t.out).toEqual([JSON.stringify({ ...LISTENING, log: t.h.log })]);
    expect(t.err).toEqual([]);
    // the log is named by the copy's id and holds what the copy printed
    expect(readdirSync(join(t.h.folder, "fullmark"))).toEqual(["serve-4242.log"]);
    expect(readFileSync(t.h.log, "utf8")).toContain("serving quiz.md");
  });

  it("says the same in words without --json, naming the results and the log", async () => {
    const t = harness((step, h) => {
      if (step === 1) h.write(`${JSON.stringify(LISTENING)}\n`);
    });
    expect(await runBackground({ argv: ARGV, json: false }, t.io, t.deps)).toBe(0);
    expect(t.out).toEqual([]);
    expect(t.err).toEqual([
      "serving in the background at http://127.0.0.1:5000/x/ (pid 4242)",
      "the results will be written to quiz-results.json",
      `log: ${t.h.log}`,
    ]);
  });

  it("leaves out the results when the command cannot know them before a submit", async () => {
    const { results: _, ...line } = LISTENING;
    const t = harness((step, h) => {
      if (step === 1) h.write(`${JSON.stringify(line)}\n`);
    });
    expect(await runBackground({ argv: ARGV, json: true }, t.io, t.deps)).toBe(0);
    expect(JSON.parse(t.out[0] ?? "")).toEqual({ ...line, log: t.h.log });
  });

  it("prints what the copy printed and exits with its code when the copy exits first, leaving the log", async () => {
    const failed = { status: "failed", errors: [{ rule: "quiz.empty" }], warnings: [] };
    const t = harness((step, h) => {
      if (step === 1) {
        h.write(`${JSON.stringify(failed)}\nprofile default\nq.md:1: error quiz.empty\n`);
        h.exit(1);
      }
    });
    expect(await runBackground({ argv: ARGV, json: true }, t.io, t.deps)).toBe(1);
    expect(t.out).toEqual([JSON.stringify(failed)]);
    expect(t.err).toEqual(["profile default", "q.md:1: error quiz.empty"]);
    expect(existsSync(t.h.log)).toBe(true);
  });

  it("exits with the copy's code, 2 for a busy port, and with 0 when the copy finished without serving", async () => {
    const busy = harness((step, h) => {
      if (step === 1) {
        h.write("cannot start the server on port 80: the port is in use\n");
        h.exit(2);
      }
    });
    expect(await runBackground({ argv: ARGV, json: false }, busy.io, busy.deps)).toBe(2);
    expect(busy.err).toEqual(["cannot start the server on port 80: the port is in use"]);
    const plan = harness((step, h) => {
      if (step === 1) {
        h.write("q1  q2\n");
        h.exit(0);
      }
    });
    expect(await runBackground({ argv: ARGV, json: false }, plan.io, plan.deps)).toBe(0);
    expect(plan.err).toEqual(["q1  q2"]);
  });

  it("exits 2 when the copy cannot be started at all, and leaves no log", async () => {
    const t = harness(() => undefined);
    t.deps.spawn = () => {
      throw new Error("spawn EACCES");
    };
    expect(await runBackground({ argv: ARGV, json: false }, t.io, t.deps)).toBe(2);
    expect(t.err.join("\n")).toContain("cannot start the background copy: spawn EACCES");
    expect(readdirSync(join(t.h.folder, "fullmark"))).toEqual([]);
  });

  /** An error as the system makes one: a code, and a message that names a path (with `\\` on Windows). */
  const system = (code: string, what: string) =>
    Object.assign(new Error(`${code}: ${what}, 'C:\\Users\\x\\AppData\\Local\\Temp\\fullmark'`), { code });

  it("says in plain words, with no path, that it cannot make the log's folder", async () => {
    const t = harness(() => undefined);
    t.deps.fs = {
      ...nodeFs,
      mkdirSync: () => {
        throw system("EACCES", "permission denied, mkdir");
      },
    } as BackgroundDeps["fs"];
    expect(await runBackground({ argv: ARGV, json: false }, t.io, t.deps)).toBe(2);
    expect(t.err).toEqual(["cannot make the log's folder: permission denied"]);
    expect(t.calls).toEqual([]);
  });

  it("says in plain words that the log cannot be opened or the copy cannot be started", async () => {
    const opening = harness(() => undefined);
    opening.deps.fs = {
      ...nodeFs,
      openSync: () => {
        throw system("ENOSPC", "no space left on device, open");
      },
    } as BackgroundDeps["fs"];
    expect(await runBackground({ argv: ARGV, json: false }, opening.io, opening.deps)).toBe(2);
    expect(opening.err).toEqual(["cannot start the background copy: the disk is full"]);

    const starting = harness(() => undefined);
    starting.deps.spawn = () => {
      throw system("EACCES", "spawn /usr/bin/node");
    };
    expect(await runBackground({ argv: ARGV, json: false }, starting.io, starting.deps)).toBe(2);
    expect(starting.err).toEqual(["cannot start the background copy: permission denied"]);
  });

  it("says in plain words that the program was not found, when the copy reports it after the spawn", async () => {
    const t = harness(() => undefined);
    t.deps.spawn = () =>
      ({
        pid: undefined,
        unref: () => undefined,
        on(event: string, listener: (error: Error) => void) {
          if (event === "error") listener(system("ENOENT", "spawn /usr/bin/node"));
        },
      }) as Copy;
    expect(await runBackground({ argv: ARGV, json: true }, t.io, t.deps)).toBe(2);
    expect(t.out).toEqual([
      JSON.stringify({ status: "error", message: "cannot start the background copy: no such file" }),
    ]);
    expect(readdirSync(join(t.h.folder, "fullmark"))).toEqual([]);
  });

  it("refuses a command that has not the flag it needs (brief and grade serve only with --web)", async () => {
    const t = harness(() => undefined);
    expect(await runBackground({ argv: ARGV, json: false, needs: "--web" }, t.io, t.deps)).toBe(2);
    expect(t.err).toEqual(["--background needs --web"]);
    expect(t.calls).toEqual([]);
  });
});

describe("--background's clean-up", () => {
  it("removes the logs older than 7 days whose process is gone, and only those", () => {
    const folder = mkdtempSync(join(tmpdir(), "fm-background-clean-"));
    const now = 2_000_000_000_000;
    const make = (name: string, ageMs: number) => {
      writeFileSync(join(folder, name), "x");
      utimesSync(join(folder, name), new Date(now - ageMs), new Date(now - ageMs));
    };
    make("serve-1.log", KEEP_MS + 1000); // old, gone: removed
    make("serve-2.log", KEEP_MS + 1000); // old, running: kept
    make("serve-3.log", KEEP_MS - 60_000); // not yet a week: kept
    make("serve-4.txt", KEEP_MS * 5); // not a log of ours: kept
    make("replay-page.html", KEEP_MS * 5); // another command's file: kept
    mkdirSync(join(folder, "serve-5.log")); // not a file: left alone
    // a log that kept its first name (the rename refused): named by the parent's id, cleaned up the same way
    make("serve-start-6.log", KEEP_MS + 1000); // old, gone: removed
    make("serve-start-2.log", KEEP_MS + 1000); // old, running: kept
    removeOldLogs(folder, { fs: nodeFs, now: () => now, alive: (pid) => pid === 2 });
    expect(readdirSync(folder).sort()).toEqual(
      ["replay-page.html", "serve-2.log", "serve-3.log", "serve-4.txt", "serve-5.log", "serve-start-2.log"].sort(),
    );
  });

  it("runs before the copy starts, and a missing folder is made", async () => {
    const t = harness(() => undefined, 2_000_000_000_000);
    const folder = join(t.h.folder, "fullmark");
    mkdirSync(folder);
    writeFileSync(join(folder, "serve-9.log"), "old");
    utimesSync(join(folder, "serve-9.log"), new Date(0), new Date(0));
    t.deps.spawn = () => {
      // gone before the copy starts
      expect(existsSync(join(folder, "serve-9.log"))).toBe(false);
      throw new Error("stop here");
    };
    await runBackground({ argv: ARGV, json: false }, t.io, t.deps);
  });
});
