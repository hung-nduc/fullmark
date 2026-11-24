import type { Command } from "commander";
import type { IdsOptions } from "../ids";
import type { Run } from "./run";

/** Registers `quiz ids`; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io } = run;
  program
    .command("ids")
    .description("give every question without an id a random one, and change nothing else")
    .argument("<files...>", "quiz .md files (globs are expanded)")
    .option("--dry-run", "list the ids it would add, and write nothing")
    .option("--json", "print one JSON object per file on stdout")
    .option("--plain", "no progress line, even in a terminal")
    .action(async (files: string[], options: { dryRun?: boolean; json?: boolean; plain?: boolean }) => {
      const opts: IdsOptions = {
        dryRun: Boolean(options.dryRun),
        json: Boolean(options.json),
        plain: Boolean(options.plain) || "NO_COLOR" in process.env,
      };
      outcome.exit = await (await import("../ids")).runIds(files, opts, io);
    });
}
