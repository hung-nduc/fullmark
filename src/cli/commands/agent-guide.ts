import type { Command } from "commander";
import type { GuideOptions } from "../guide";
import type { Run } from "./run";

/** Registers `quiz agent-guide`; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io, noColor } = run;
  program
    .command("agent-guide")
    .description("print the instructions for AI agents (AGENTS.md)")
    .option("--plain", "the Markdown source, even in a terminal")
    .option("--no-pager", "styled, but printed straight to the terminal")
    .action(async (options: Record<string, unknown>) => {
      const opts: GuideOptions = { plain: Boolean(options.plain) || noColor(), noPager: options.pager === false };
      outcome.exit = await (await import("../guide")).runAgentGuide(opts, io);
    });
}
