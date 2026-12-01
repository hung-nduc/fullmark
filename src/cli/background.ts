import { spawn } from "node:child_process";
import * as nodeFs from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { COPY_ENV } from "./background-copy";
import { EXIT, type ExitCode } from "./exit-codes";
import { fail } from "./fail";
import type { Io } from "./ids";
import { readFailure } from "./paths";

/** The copy, as far as the parent needs it. */
export type Copy = {
  pid?: number;
  unref(): void;
  on(event: "exit", listener: (code: number | null, signal: string | null) => void): unknown;
  on(event: "error", listener: (error: Error) => void): unknown;
};

/** The file system calls the parent makes: the real `node:fs` by default. */
export type BackgroundFs = Pick<
  typeof nodeFs,
  "mkdirSync" | "openSync" | "closeSync" | "renameSync" | "readFileSync" | "readdirSync" | "statSync" | "rmSync"
>;

/** What the parent touches outside itself, which tests inject: the spawn, the clock, the processes and the file system. */
export type BackgroundDeps = {
  spawn(
    command: string,
    args: string[],
    options: { detached: true; windowsHide: true; stdio: ["ignore", number, number]; env: NodeJS.ProcessEnv },
  ): Copy;
  fs: BackgroundFs;
  tmpdir(): string;
  /** milliseconds since the epoch */
  now(): number;
  /** whether a process with this id is running */
  alive(pid: number): boolean;
  sleep(ms: number): Promise<void>;
  execPath: string;
  env: NodeJS.ProcessEnv;
  /** the id of this process, which names the log until the copy's id is known */
  pid: number;
};

/** What `--background` needs of the command line it was given. */
export type BackgroundRun = {
  /** the whole command line as `process.argv` has it: the node program, the script, then the arguments */
  argv: string[];
  json: boolean;
  /** a flag the command needs for `--background` to mean something (`brief`, `grade`: `--web`), when it was not given */
  needs?: string;
};

/** The logs of finished copies are kept for a week (G6). */
export const KEEP_MS = 7 * 24 * 60 * 60 * 1000;
/** How often the parent looks at the log. */
const POLL_MS = 50;

const realDeps = (): BackgroundDeps => ({
  spawn: (command, args, options) => spawn(command, args, options),
  fs: nodeFs,
  tmpdir,
  now: () => Date.now(),
  alive: (pid) => {
    try {
      process.kill(pid, 0);
      return true;
    } catch (error) {
      // EPERM: the process exists and belongs to someone else
      return (error as NodeJS.ErrnoException).code === "EPERM";
    }
  },
  sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
  execPath: process.execPath,
  env: process.env,
  pid: process.pid,
});

/** The arguments the copy gets: the command line without `--background` (before any `--`). */
export function copyArguments(argv: string[]): string[] {
  const rest = argv.slice(1);
  const end = rest.indexOf("--");
  const before = end === -1 ? rest : rest.slice(0, end);
  return [...before.filter((a) => a !== "--background"), ...(end === -1 ? [] : rest.slice(end))];
}

/**
 * Removes the logs of copies that are gone and older than a week, a log that kept its first name (`serve-start-<pid>`,
 * when the rename was refused) included; nothing else in the folder is touched.
 */
export function removeOldLogs(folder: string, deps: Pick<BackgroundDeps, "fs" | "now" | "alive">): void {
  let names: string[];
  try {
    names = deps.fs.readdirSync(folder) as string[];
  } catch {
    return;
  }
  for (const name of names) {
    const match = /^serve-(?:start-)?(\d+)\.log$/.exec(name);
    if (match === null) continue;
    try {
      const age = deps.now() - deps.fs.statSync(join(folder, name)).mtimeMs;
      if (age > KEEP_MS && !deps.alive(Number(match[1]))) deps.fs.rmSync(join(folder, name), { force: true });
    } catch {
      // gone already, or not ours to remove: leave it
    }
  }
}

const jsonObject = (line: string): Record<string, unknown> | null => {
  if (!line.startsWith("{")) return null;
  try {
    const value: unknown = JSON.parse(line);
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};

/**
 * `--background` (COMMANDS.md, `quiz serve`, "In the background"): starts a detached copy of the command, its output in
 * `<tmpdir>/fullmark/serve-<pid>.log`, waits until the copy prints its `listening` line or exits, and gives the prompt
 * back. The copy is told by `FULLMARK_BACKGROUND_COPY` to print that line, with the file it will write, even without
 * `--json`. When the copy exits first, what it printed is printed here: a line that is a JSON object on stdout, the
 * rest on stderr (the log holds both streams in one file), and the parent exits with the copy's code.
 */
export async function runBackground(run: BackgroundRun, io: Io, deps: BackgroundDeps = realDeps()): Promise<ExitCode> {
  if (run.needs !== undefined) {
    fail(io, run.json, `--background needs ${run.needs}`);
    return EXIT.usage;
  }
  const folder = join(deps.tmpdir(), "fullmark");
  const { fs } = deps;
  try {
    fs.mkdirSync(folder, { recursive: true });
  } catch (error) {
    fail(io, run.json, `cannot make the log's folder: ${readFailure(error)}`);
    return EXIT.usage;
  }
  removeOldLogs(folder, deps);

  // the copy's id names its log, and it is known only once the copy runs: the log starts under this process's id
  const staging = join(folder, `serve-start-${deps.pid}.log`);
  let copy: Copy;
  let exited: { code: number } | null = null;
  let spawnError: Error | null = null;
  try {
    const fd = fs.openSync(staging, "w");
    try {
      copy = deps.spawn(deps.execPath, copyArguments(run.argv), {
        detached: true,
        windowsHide: true,
        stdio: ["ignore", fd, fd],
        env: { ...deps.env, [COPY_ENV]: "1" },
      });
    } finally {
      fs.closeSync(fd);
    }
  } catch (error) {
    fs.rmSync(staging, { force: true });
    fail(io, run.json, `cannot start the background copy: ${readFailure(error)}`);
    return EXIT.usage;
  }
  copy.on("exit", (code) => {
    exited = { code: code ?? 1 };
  });
  copy.on("error", (error) => {
    spawnError = error;
  });
  copy.unref();

  // let a failed start (the program not found) show before the log is named
  await deps.sleep(0);
  if (spawnError !== null || copy.pid === undefined) {
    fs.rmSync(staging, { force: true });
    fail(
      io,
      run.json,
      `cannot start the background copy: ${spawnError === null ? "no process was started" : readFailure(spawnError)}`,
    );
    return EXIT.usage;
  }
  let log = join(folder, `serve-${copy.pid}.log`);
  try {
    fs.renameSync(staging, log);
  } catch {
    // a system that will not rename a file its copy holds open: the log keeps its first name
    log = staging;
  }

  for (;;) {
    const done = exited as { code: number } | null;
    let text = "";
    try {
      text = fs.readFileSync(log, "utf8");
    } catch {
      // not there yet
    }
    // only whole lines: the copy may be in the middle of one
    const lines = text.split("\n");
    if (done === null) lines.pop();
    const listening = lines
      .map(jsonObject)
      .find((line): line is Record<string, unknown> => line !== null && line.status === "listening");
    if (listening !== undefined) {
      if (run.json) io.out(JSON.stringify({ ...listening, log }));
      else {
        io.err(`serving in the background at ${String(listening.url)} (pid ${String(listening.pid)})`);
        if (typeof listening.results === "string") io.err(`the results will be written to ${listening.results}`);
        io.err(`log: ${log}`);
      }
      return EXIT.done;
    }
    if (done !== null) {
      for (const line of lines) {
        if (line === "") continue;
        if (jsonObject(line) !== null) io.out(line);
        else io.err(line);
      }
      return done.code as ExitCode;
    }
    await deps.sleep(POLL_MS);
  }
}
