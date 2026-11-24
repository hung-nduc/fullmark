import type { Command } from "commander";
import type { InspectOptions } from "../inspect";
import type { Run } from "./run";

/** Registers `quiz inspect`; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io, noColor } = run;
  program
    .command("inspect")
    .description("summarise a quiz: question types, points, sections, tags, banks and where the right answers sit")
    .argument("<file>", "a quiz .md")
    .option("--profile <name>", "the check profile; overrides the quiz's profile")
    .option("--config <toml>", "use this config file instead of the nearest fullmark.toml")
    .option(
      "--review <review.json>",
      "also count the questions judged keep, fix and drop, and check them as check --review does",
    )
    .option("--json", "print the summary as one JSON object on stdout")
    .option("--plain", "no colours, even in a terminal")
    .action(async (file: string, options: Record<string, unknown>) => {
      const opts: InspectOptions = {
        profile: (options.profile as string | undefined) ?? null,
        config: (options.config as string | undefined) ?? null,
        review: (options.review as string | undefined) ?? null,
        json: Boolean(options.json),
        plain: Boolean(options.plain) || noColor(),
      };
      outcome.exit = (await import("../inspect")).runInspect(file, opts, io);
    });
}
