import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Command } from "commander";
import { afterEach, describe, expect, it } from "vitest";
import { register as registerAgentGuide } from "../src/cli/commands/agent-guide";
import { register as registerGuide } from "../src/cli/commands/guide";
import { EXIT } from "../src/cli/exit-codes";
import { type GuideOptions, runAgentGuide, runGuide, type Terminal } from "../src/cli/guide";
import type { Io } from "../src/cli/ids";

/**
 * What `quiz guide` and `quiz agent-guide` do with the terminal (COMMANDS.md, `quiz guide`): the Markdown as it is
 * (not a terminal, `--plain`, `NO_COLOR`), styled and printed (`--no-pager`, or a short text), or styled and paged
 * (`$PAGER`, else `less -R` when found). The terminal, the width, the `PATH` and the pager's start are injected, so no
 * terminal and no pager is involved.
 */
const root = resolve(import.meta.dirname, "..");
const guide = readFileSync(resolve(root, "guide", "GUIDE.md"), "utf8");
const agents = readFileSync(resolve(root, "AGENTS.md"), "utf8");

// biome-ignore lint/suspicious/noControlCharactersInRegex: the escape character is what is being matched
const strip = (text: string): string => text.replace(/\u001b\[[0-9;]*m/g, "");

function capture() {
  const out: string[] = [];
  const err: string[] = [];
  const io: Io = {
    out: (t) => out.push(`${t}\n`),
    outRaw: (t) => out.push(t),
    err: (t) => err.push(t),
    errRaw: (t) => err.push(t),
    cwd: root,
    tty: false,
  };
  return { io, text: () => out.join(""), err: () => err.join("") };
}

type Pager = { text: string; command: string; shell: boolean };
function terminal(over: Partial<Terminal> = {}, ran: Pager[] = [], pagerOk = true): Terminal {
  return {
    stdoutTty: true,
    columns: 90,
    rows: 40,
    env: {},
    onPath: () => false,
    pager: async (text, command, shell) => {
      ran.push({ text, command, shell });
      return pagerOk;
    },
    ...over,
  };
}

const opts = (over: Partial<GuideOptions> = {}): GuideOptions => ({ plain: false, noPager: false, ...over });

describe("plain, styled or paged", () => {
  it("is the Markdown byte for byte when stdout is not a terminal, and never starts a pager", async () => {
    const ran: Pager[] = [];
    const c = capture();
    const t = terminal({ stdoutTty: false, env: { PAGER: "less" }, onPath: () => true }, ran);
    expect(await runGuide(opts({ terminal: t }), c.io)).toBe(EXIT.done);
    expect(c.text()).toBe(guide);
    expect(ran).toEqual([]);
    const a = capture();
    await runAgentGuide(opts({ terminal: t }), a.io);
    expect(a.text()).toBe(agents);
  });

  it("is the Markdown byte for byte in a terminal with --plain (and so with NO_COLOR, which sets it)", async () => {
    const ran: Pager[] = [];
    const c = capture();
    await runGuide(opts({ plain: true, terminal: terminal({}, ran) }), c.io);
    expect(c.text()).toBe(guide);
    expect(ran).toEqual([]);
  });

  it("is styled and printed straight out in a terminal with --no-pager, however tall", async () => {
    const ran: Pager[] = [];
    const c = capture();
    await runGuide(opts({ noPager: true, terminal: terminal({ env: { PAGER: "less" } }, ran) }), c.io);
    expect(ran).toEqual([]);
    expect(c.text()).toContain("\u001b[");
    expect(c.text()).not.toBe(guide);
    expect(strip(c.text())).toContain("Writing a quiz for fullmark");
  });

  it("is styled and printed straight out when it fits the screen", async () => {
    const ran: Pager[] = [];
    const c = capture();
    await runGuide(opts({ terminal: terminal({ rows: 100_000, env: { PAGER: "less" } }, ran) }), c.io);
    expect(ran).toEqual([]);
    expect(c.text()).toContain("\u001b[");
  });

  it("is paged through $PAGER, as a shell line, when taller than the screen", async () => {
    const ran: Pager[] = [];
    const c = capture();
    await runGuide(opts({ terminal: terminal({ env: { PAGER: "bat --plain" }, onPath: () => true }, ran) }), c.io);
    expect(ran.map((r) => [r.command, r.shell])).toEqual([["bat --plain", true]]);
    expect(ran[0]?.text).toContain("\u001b[");
    expect(c.text()).toBe("");
  });

  it("is paged through less when $PAGER is not set (or empty) and less is on the PATH", async () => {
    for (const env of [{}, { PAGER: "" }, { PAGER: "  " }]) {
      const ran: Pager[] = [];
      const c = capture();
      await runGuide(opts({ terminal: terminal({ env, onPath: (p) => p === "less" }, ran) }), c.io);
      expect(ran.map((r) => [r.command, r.shell])).toEqual([["less", false]]);
      expect(c.text()).toBe("");
    }
  });

  it("is printed straight out, styled, with no $PAGER and no less", async () => {
    const ran: Pager[] = [];
    const c = capture();
    await runGuide(opts({ terminal: terminal({}, ran) }), c.io);
    expect(ran).toEqual([]);
    expect(c.text()).toContain("\u001b[");
  });

  it("falls back to printing when the pager cannot start", async () => {
    const ran: Pager[] = [];
    const c = capture();
    expect(await runGuide(opts({ terminal: terminal({ env: { PAGER: "nope" } }, ran, false) }), c.io)).toBe(EXIT.done);
    expect(ran).toHaveLength(1);
    expect(strip(c.text())).toContain("Writing a quiz for fullmark");
  });

  it("wraps to the terminal's width, at most 100, and to 80 when the width is not known", async () => {
    for (const [columns, limit] of [
      [50, 50],
      [300, 100],
      [undefined, 80],
    ] as const) {
      const c = capture();
      const t = terminal(columns === undefined ? { rows: 100_000 } : { columns, rows: 100_000 });
      if (columns === undefined) t.columns = undefined as unknown as number;
      await runAgentGuide(opts({ noPager: true, terminal: t }), c.io);
      const widest = Math.max(
        ...strip(c.text())
          .split("\n")
          .filter((l) => !l.startsWith("    "))
          .map((l) => [...l].length),
      );
      expect(widest, `columns ${columns}`).toBeLessThanOrEqual(limit);
      expect(widest, `columns ${columns}`).toBeGreaterThan(limit - 25);
    }
  });

  it("styles the English guide for --lang vi and says so on stderr", async () => {
    const c = capture();
    await runGuide(opts({ lang: "vi", noPager: true, terminal: terminal() }), c.io);
    expect(c.err()).toContain("Vietnamese guide is not written yet");
    expect(strip(c.text())).toContain("Writing a quiz for fullmark");
  });
});

describe("the commands' wiring: NO_COLOR is --plain", () => {
  const saved = { isTTY: process.stdout.isTTY, columns: process.stdout.columns, rows: process.stdout.rows };
  const env = process.env.NO_COLOR;
  afterEach(() => {
    process.stdout.isTTY = saved.isTTY;
    process.stdout.columns = saved.columns;
    process.stdout.rows = saved.rows;
    if (env === undefined) delete process.env.NO_COLOR;
    else process.env.NO_COLOR = env;
  });

  async function run(args: string[]): Promise<string> {
    process.stdout.isTTY = true;
    process.stdout.columns = 90;
    process.stdout.rows = 100_000;
    const c = capture();
    const outcome = { exit: EXIT.done };
    const program = new Command().exitOverride();
    const wiring = { outcome, io: c.io, noColor: () => "NO_COLOR" in process.env, version: "test" };
    registerGuide(program, wiring);
    registerAgentGuide(program, wiring);
    await program.parseAsync(["node", "quiz", ...args]);
    return c.text();
  }

  it("prints the Markdown for NO_COLOR in a terminal, and styled text without it", async () => {
    delete process.env.NO_COLOR;
    expect(await run(["agent-guide"])).toContain("\u001b[");
    process.env.NO_COLOR = "";
    expect(await run(["agent-guide"])).toBe(agents);
    expect(await run(["guide"])).toBe(guide);
    delete process.env.NO_COLOR;
    expect(await run(["agent-guide", "--plain"])).toBe(agents);
  });
});
