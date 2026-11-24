import type { Command } from "commander";
import type { Run } from "./run";

/** Registers `quiz template` and its commands; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io } = run;
  const template = program
    .command("template")
    .description("the templates you start quizzes from: built-in and your own");
  template
    .command("list")
    .description("every template and where it comes from")
    .option("--json", "print the templates as a JSON array")
    .action(async (options: { json?: boolean }) => {
      outcome.exit = (await import("../template")).runTemplateList(Boolean(options.json), io);
    });
  template
    .command("add")
    .description("store a quiz and its assets as your own template")
    .argument("<file>", "a quiz .md")
    .option("--as <name>", "the template's name: a slug (default: the file name, slugged)")
    .option("--skeleton", "store the structure without the content, as new --from --skeleton makes it")
    .option("--replace", "overwrite one of your templates of that name")
    .option("--json", "print the outcome as one JSON object")
    .action(async (file: string, options: { as?: string; skeleton?: boolean; replace?: boolean; json?: boolean }) => {
      outcome.exit = await (await import("../template")).runTemplateAdd(
        file,
        {
          as: options.as ?? null,
          skeleton: Boolean(options.skeleton),
          replace: Boolean(options.replace),
          json: Boolean(options.json),
        },
        io,
      );
    });
  template
    .command("rm")
    .description("delete one of your templates")
    .argument("<name>", "the template's name")
    .option("--yes", "do not ask first")
    .option("--json", "print the outcome as one JSON object (never asks: needs --yes)")
    .action(async (name: string, options: { yes?: boolean; json?: boolean }) => {
      outcome.exit = await (await import("../template")).runTemplateRemove(
        name,
        { yes: Boolean(options.yes), json: Boolean(options.json) },
        io,
      );
    });
}
