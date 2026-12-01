import { appendFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { EXIT, type ExitCode } from "./exit-codes";
import { fail } from "./fail";
import type { Io } from "./ids";
import { readFailure, shownPath } from "./paths";
import { localIso } from "./time";

/**
 * `--log FILE` (COMMANDS.md, Common options): every line the command's `--json` prints is also appended to FILE, the
 * same object with `"time"` first, whether or not `--json` is given. Loaded only when the flag is, so a command
 * without it loads nothing new.
 */

/** The file system the writer uses; tests pass their own. */
export type LogFs = {
  /** what `path` is: a folder, a file, or nothing there */
  kind(path: string): "dir" | "file" | null;
  /** appends `text` as UTF-8, creating the file when it is missing; nothing is added to it (no BOM, no line-end change) */
  append(path: string, text: string): void;
};

export const realLogFs: LogFs = {
  kind(path) {
    try {
      return statSync(path).isDirectory() ? "dir" : "file";
    } catch {
      return null;
    }
  },
  append(path, text) {
    appendFileSync(path, Buffer.from(text, "utf8"));
  },
};

/** One log line: the object with `time` first, then LF. */
export const logText = (line: Record<string, unknown>, now: Date): string =>
  `${JSON.stringify({ time: localIso(now), ...line })}\n`;

/**
 * Opens the log before anything is built: the file's folder must exist (else exit `2`, reported as every failure to run
 * is), and the file is created when missing. Returns `io` with `log` set, or the exit code. A line that cannot be
 * written later is a warning, once, and the command goes on: the build is not the log's.
 */
export function openLog<T extends Io>(
  io: T,
  file: string,
  json: boolean,
  fs: LogFs = realLogFs,
): { io: T } | { exit: ExitCode } {
  const path = resolve(io.cwd, file);
  const shown = shownPath(path, io.cwd);
  const refuse = (message: string): { exit: ExitCode } => {
    fail(io, json, message);
    return { exit: EXIT.usage };
  };
  const folder = dirname(path);
  if (fs.kind(folder) !== "dir") return refuse(`--log ${file}: the folder ${shownPath(folder, io.cwd)} does not exist`);
  if (fs.kind(path) === "dir") return refuse(`--log ${file} is a folder, and a file is needed`);
  try {
    fs.append(path, "");
  } catch (error) {
    return refuse(`--log ${file}: cannot write to ${shown}: ${readFailure(error)}`);
  }
  let warned = false;
  const log = (line: Record<string, unknown>): void => {
    try {
      fs.append(path, logText(line, (io.now ?? (() => new Date()))()));
    } catch (error) {
      if (warned) return;
      warned = true;
      io.err(`warning: cannot write to the log ${shown}: ${readFailure(error)}`);
    }
  };
  return { io: { ...io, log } };
}
