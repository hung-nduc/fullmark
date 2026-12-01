import { type Command, Option } from "commander";
import type { Run } from "./run";

/** `--background` on a one-shot server's command (COMMANDS.md, Common options). */
export const backgroundOption = (): Option =>
  new Option("--background", "run in the background: the prompt comes back at once, with the URL and the log's path");

/**
 * Runs the command in the background when `--background` was given, and says whether it did. The module that does it
 * (`src/cli/background.ts`) is loaded here and nowhere else. `needs` names a flag the command also needs, when it was
 * not given (`brief` and `grade` serve only with `--web`).
 */
export async function inBackground(
  command: Command,
  options: { background?: unknown; json?: unknown },
  run: Run,
  needs?: string,
): Promise<boolean> {
  if (!options.background) return false;
  let root = command;
  while (root.parent) root = root.parent;
  const raw = (root as Command & { rawArgs?: string[] }).rawArgs;
  const argv = raw !== undefined && raw.length > 0 ? raw : process.argv;
  run.outcome.exit = await (await import("../background")).runBackground(
    { argv, json: Boolean(options.json), ...(needs !== undefined ? { needs } : {}) },
    run.io,
  );
  return true;
}
