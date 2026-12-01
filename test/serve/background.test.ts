import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Attempt } from "../../src/core/attempt";
import { quizHash } from "../../src/core/hash";

/**
 * The real `quiz serve --background` (COMMANDS.md, `quiz serve`, "In the background"): the built program, a real copy,
 * the one real server of the slice, on 127.0.0.1 and port 0. It runs on Linux here and on Windows in CI and on the VM
 * (G7). Its folders are under the run's own (`tmpdir()`), and a copy still running at the end is stopped.
 */
const root = resolve(import.meta.dirname, "..", "..");
const CLI = join(root, "dist", "cli.js");
const QUIZ = join(root, "test", "fixtures", "page", "map.md");
const text = readFileSync(QUIZ, "utf8");

const started: number[] = [];
const folders: string[] = [];

const alive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

/** A copy ends by itself, so the wait is for what the test is about; the pace is the only real timer. */
async function until(what: string, ready: () => boolean): Promise<void> {
  for (let i = 0; i < 600; i++) {
    if (ready()) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`never happened: ${what}`);
}

function setup() {
  const dir = mkdtempSync(join(tmpdir(), "fm-background-"));
  folders.push(dir);
  const temp = join(dir, "tmp");
  mkdirSync(temp);
  copyFileSync(QUIZ, join(dir, "quiz.md"));
  // the parent and its copy keep their log under this folder, not the machine's
  const env = { ...process.env, TMPDIR: temp, TMP: temp, TEMP: temp };
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [CLI, ...args], { cwd: dir, env, encoding: "utf8", timeout: 60_000 });
  return { dir, temp, run };
}

afterEach(async () => {
  const stopped = started.splice(0);
  for (const pid of stopped) {
    if (alive(pid)) {
      try {
        process.kill(pid);
      } catch {
        // gone in between
      }
    }
  }
  // the copy holds its log open until it is gone, and Windows will not remove a folder with an open file in it
  for (const pid of stopped) await until("the copy's end", () => !alive(pid));
  // a killed copy's folder is released a moment after the process is gone on Windows
  for (const dir of folders.splice(0)) {
    for (let tries = 0; ; tries++) {
      try {
        rmSync(dir, { recursive: true, force: true });
        break;
      } catch (error) {
        if (tries >= 100) throw error;
        await new Promise((r) => setTimeout(r, 100));
      }
    }
  }
});

const attempt: Attempt = {
  quizHash: quizHash(text, []),
  plan: { source: "full", questions: ["m1"] },
  state: {
    answers: { m1: { choice: 0 } },
    startedAt: "2026-11-03T09:00:00",
    submittedAt: "2026-11-03T09:01:00",
    timeUsed: 60,
    sectionTime: {},
    flagged: [],
    checked: [],
    timedOut: false,
  },
  phase: "submitted",
};

describe("quiz serve --background (a real copy)", () => {
  it("returns at once, the copy outlives the parent, a submit to it writes the results, and the copy then ends", async () => {
    const t = setup();
    const parent = t.run("serve", "quiz.md", "--background", "--json", "--out", "r.json", "--timeout", "120");
    expect(parent.status).toBe(0);
    const lines = parent.stdout.trim().split("\n");
    expect(lines).toHaveLength(1);
    const line = JSON.parse(lines[0] ?? "") as {
      status: string;
      url: string;
      port: number;
      pid: number;
      results: string;
      log: string;
    };
    started.push(line.pid);
    expect(line.status).toBe("listening");
    expect(line.results).toBe("r.json");
    expect(line.log).toBe(join(t.temp, "fullmark", `serve-${line.pid}.log`));
    expect(existsSync(line.log)).toBe(true);

    // the parent has exited, and the copy still serves
    expect(alive(line.pid)).toBe(true);
    const page = await fetch(line.url);
    expect(page.status).toBe(200);

    const reply = await fetch(`${line.url}submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: `http://127.0.0.1:${line.port}` },
      body: JSON.stringify({ quizId: "map", attempt }),
    });
    expect(reply.status).toBe(200);
    await until("the results file", () => existsSync(join(t.dir, "r.json")));
    expect(JSON.parse(readFileSync(join(t.dir, "r.json"), "utf8"))).toMatchObject({
      format: "fullmark-results",
      phase: "submitted",
    });
    // the copy's own last line is in the log, and the copy ends
    await until("the copy's end", () => !alive(line.pid));
    expect(readFileSync(line.log, "utf8")).toContain('"status":"submitted"');
  });

  it("says it in words without --json, and does not touch the copy's arguments", () => {
    const t = setup();
    const parent = t.run("serve", "quiz.md", "--background", "--timeout", "120");
    expect(parent.status).toBe(0);
    expect(parent.stdout).toBe("");
    const pid = /\(pid (\d+)\)/.exec(parent.stderr)?.[1];
    started.push(Number(pid));
    expect(parent.stderr).toMatch(/^serving in the background at http:\/\/127\.0\.0\.1:\d+\/\S+\/ \(pid \d+\)$/m);
    expect(parent.stderr).toContain("the results will be written to ");
    expect(parent.stderr).toContain(`log: ${join(t.temp, "fullmark", `serve-${pid}.log`)}`);
  });

  it("exits 1 with the copy's output when the quiz fails its check, and leaves the log", () => {
    const t = setup();
    writeFileSync(join(t.dir, "bad.md"), "# no front matter\n");
    const parent = t.run("serve", "bad.md", "--background", "--json");
    expect(parent.status).toBe(1);
    const lines = parent.stdout.trim().split("\n");
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0] ?? "")).toMatchObject({ status: "failed" });
    expect(parent.stderr).toContain("error quiz.empty");
    expect(readFileSync(join(t.temp, "fullmark", readdirOne(join(t.temp, "fullmark"))), "utf8")).toContain('"failed"');
  });

  it("exits 2 with the copy's output when the port is in use", async () => {
    const t = setup();
    const first = t.run("serve", "quiz.md", "--background", "--json", "--timeout", "120");
    const a = JSON.parse(first.stdout) as { pid: number; port: number };
    started.push(a.pid);
    const second = t.run("serve", "quiz.md", "--background", "--port", String(a.port));
    expect(second.status).toBe(2);
    expect(second.stderr).toContain("the port is in use");
  });

  it("refuses --background on a command that is not a one-shot server, and on brief without --web", () => {
    const t = setup();
    const check = t.run("check", "quiz.md", "--background");
    expect(check.status).toBe(2);
    expect(check.stderr).toContain("unknown option '--background'");
    const brief = t.run("brief", join(t.dir, "b"), "--background");
    expect(brief.status).toBe(2);
    expect(brief.stderr).toContain("--background needs --web");
  });
});

function readdirOne(dir: string): string {
  const names = readdirSync(dir).filter((n) => /^serve-\d+\.log$/.test(n));
  expect(names).toHaveLength(1);
  return names[0] ?? "";
}
