import type { Command } from "commander";
import type { NewOptions } from "../new";
import type { Run } from "./run";

/** Registers `quiz new`; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io } = run;
  program
    .command("new")
    .description("start a quiz from a template (quiz template list) or from an existing quiz")
    .argument("[args...]", "TEMPLATE [PATH], or with --from only the PATH (default: the current folder)")
    .option("--from <file>", "start from this quiz .md and its assets, in place of a template")
    .option("--skeleton", "with --from: keep the structure and empty the content")
    .option("--json", "print the outcome as one JSON object")
    .action(async (args: string[], options: { from?: string; skeleton?: boolean; json?: boolean }) => {
      const opts: NewOptions = {
        from: options.from ?? null,
        skeleton: Boolean(options.skeleton),
        json: Boolean(options.json),
      };
      outcome.exit = await (await import("../new")).runNew(args, opts, io);
    });
}
