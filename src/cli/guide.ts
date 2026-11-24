import { existsSync } from "node:fs";
import { delimiter, join } from "node:path";
import { EXIT, type ExitCode } from "./exit-codes";
import type { Io } from "./ids";
import { printPackageFile, readPackageFile } from "./package-file";

/** What the guides need to know of the terminal and the machine: injected in tests, the process's own by default. */
export type Terminal = {
  /** stdout is a terminal: the only case in which a guide is styled */
  stdoutTty: boolean;
  columns?: number;
  rows?: number;
  env: Record<string, string | undefined>;
  /** whether a program is found on the `PATH` (`less`); the default looks for the file */
  onPath?: (program: string) => boolean;
  /**
   * Runs a pager (`command`, a shell line when `shell` is true) with the text on its input and resolves to true when
   * it ran to its end, to false when it could not start. The default spawns it, with the terminal as its output.
   */
  pager?: (text: string, command: string, shell: boolean) => Promise<boolean>;
};

export type GuideOptions = {
  /** `guide` only: `en` or `vi` */
  lang?: string;
  /** the Markdown source, even in a terminal (also set by `NO_COLOR`) */
  plain: boolean;
  noPager: boolean;
  terminal?: Terminal;
};

const processTerminal = (): Terminal => ({
  stdoutTty: Boolean(process.stdout.isTTY),
  ...(process.stdout.columns ? { columns: process.stdout.columns } : {}),
  ...(process.stdout.rows ? { rows: process.stdout.rows } : {}),
  env: process.env,
});

/** The widest a line is wrapped to, however wide the terminal. */
const MAX_WIDTH = 100;

function findOnPath(program: string, env: Terminal["env"]): boolean {
  const names = process.platform === "win32" ? [`${program}.exe`, `${program}.cmd`, program] : [program];
  for (const dir of (env.PATH ?? env.Path ?? "").split(delimiter)) {
    if (dir !== "" && names.some((n) => existsSync(join(dir, n)))) return true;
  }
  return false;
}

/** The real pager: `command` with the text on its input and the terminal as its output. */
async function spawnPager(text: string, command: string, shell: boolean, env: Terminal["env"]): Promise<boolean> {
  const { spawn } = await import("node:child_process");
  return new Promise((done) => {
    const child = shell
      ? spawn(command, { shell: true, stdio: ["pipe", "inherit", "inherit"], env: env as NodeJS.ProcessEnv })
      : spawn(command, ["-R"], { stdio: ["pipe", "inherit", "inherit"], env: env as NodeJS.ProcessEnv });
    child.on("error", () => done(false));
    // the reader quitting early closes the pipe: not a failure
    child.stdin?.on("error", () => {});
    // a shell that did not find the program says 127 (or 126): it never showed anything
    child.on("close", (code) => done(code !== 127 && code !== 126));
    child.stdin?.end(text);
  });
}

/** `quiz guide` and `quiz agent-guide` for one package file, in the three ways COMMANDS.md gives: plain, styled, paged. */
async function printGuide(relative: string, opts: GuideOptions, io: Io): Promise<ExitCode> {
  const term = opts.terminal ?? processTerminal();
  // anything but a terminal, `--plain` and `NO_COLOR`: the file as it is, byte for byte, loading nothing new
  if (opts.plain || !term.stdoutTty) return printPackageFile(relative, io);
  const source = readPackageFile(relative, io);
  if (typeof source !== "string") return source;
  const width = Math.min(term.columns && term.columns > 0 ? term.columns : 80, MAX_WIDTH);
  const text = await (await import("./guide-render")).renderGuide(source, { width, color: true });
  const rows = term.rows && term.rows > 0 ? term.rows : 24;
  const lines = text.split("\n").length - 1;
  if (!opts.noPager && lines > rows) {
    const chosen = term.env.PAGER?.trim();
    const onPath = term.onPath ?? ((p: string) => findOnPath(p, term.env));
    const command = chosen ? chosen : onPath("less") ? "less" : null;
    if (command !== null) {
      const run = term.pager ?? ((t: string, c: string, s: boolean) => spawnPager(t, c, s, term.env));
      // a pager that cannot start: print the text instead
      if (await run(text, command, Boolean(chosen))) return EXIT.done;
    }
  }
  emit(text, io);
  return EXIT.done;
}

const emit = (text: string, io: Io): void => {
  if (io.outRaw) io.outRaw(text);
  else io.out(text.replace(/\n$/, ""));
};

/**
 * `quiz guide` (COMMANDS.md): the authoring reference, in a terminal styled and paged, else the Markdown as it is. Only
 * the English guide is written; `--lang vi` prints it with one line on stderr and exits 0.
 */
export async function runGuide(opts: GuideOptions, io: Io): Promise<ExitCode> {
  if (opts.lang === "vi") io.err("the Vietnamese guide is not written yet: printing the English guide");
  return printGuide("guide/GUIDE.md", opts, io);
}

/** `quiz agent-guide`: the instructions for AI agents, `AGENTS.md`, in English only. */
export async function runAgentGuide(opts: GuideOptions, io: Io): Promise<ExitCode> {
  return printGuide("AGENTS.md", opts, io);
}
