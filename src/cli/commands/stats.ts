import type { Command } from "commander";
import type { Run } from "./run";

/** Registers `quiz stats`; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io } = run;
  program
    .command("stats")
    .description("progress across attempts at one quiz: score by date, tags, weakest tags, questions missed, criteria")
    .argument("<files...>", "two or more reports (*-report.json) or results files (globs are expanded)")
    .option("--quiz <file>", "the current quiz: names questions and tags, and grades results files of its version")
    .option("--json", "print the summary as one JSON object")
    .action(async (files: string[], options: { quiz?: string; json?: boolean }) => {
      const opts = { quiz: options.quiz ?? null, json: Boolean(options.json) };
      outcome.exit = (await import("../stats")).runStats(files, opts, io);
    });
}
