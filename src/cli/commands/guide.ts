import { type Command, Option } from "commander";
import type { GuideOptions } from "../guide";
import type { Run } from "./run";

/** Registers `quiz guide`; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io, noColor } = run;
  program
    .command("guide")
    .description("print the authoring guide: how a quiz is written in Markdown")
    .addOption(new Option("--lang <lang>", "the guide's language").choices(["en", "vi"]).default("en"))
    .option("--plain", "the Markdown source, even in a terminal")
    .option("--no-pager", "styled, but printed straight to the terminal")
    .action(async (options: Record<string, unknown>) => {
      const opts: GuideOptions = {
        lang: options.lang as string,
        plain: Boolean(options.plain) || noColor(),
        noPager: options.pager === false,
      };
      outcome.exit = await (await import("../guide")).runGuide(opts, io);
    });
}
