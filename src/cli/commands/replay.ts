import { type Command, Option } from "commander";
import { FONT_CHOICES } from "../../core/fonts";
import { declared, UI_LANGS } from "../choices";
import type { ReplayCommandOptions } from "../replay-command";
import type { Run } from "./run";

/** Registers `quiz replay`; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io, noColor, version } = run;
  program
    .command("replay")
    .description("write an attempt as a page already submitted: the answers, the explanations and the grades")
    .argument("<results...>", "results files (globs are expanded)")
    .requiredOption("--quiz <file>", "the quiz the attempts were taken on (read, not checked)")
    .option("--grades <file>", "show these grades for essays and code (default: RESULTS-grades.json beside it, if any)")
    .option(
      "-o, --output <out>",
      "the page to write (default: RESULTS with -replay.html); with several files, a folder",
    )
    .option("--built-at <iso>", "pin the build time, so a page is byte-identical across runs (default: now)")
    .addOption(declared(new Option("--ui-lang <lang>", "the page's language (default: the quiz's ui_lang)"), UI_LANGS))
    .addOption(
      declared(new Option("--fonts <which>", "which fonts the page embeds (quiz: the quiz's own)"), FONT_CHOICES),
    )
    .option("--open", "open the page after writing it (the default for one file)")
    .option("--no-open", "do not open the page")
    .option("--json", "print one JSON object per file on stdout")
    .option("--plain", "no colours and no progress line, even in a terminal")
    .action(async (results: string[], options: Record<string, unknown>) => {
      const opts: ReplayCommandOptions = {
        quiz: (options.quiz as string | undefined) ?? null,
        grades: (options.grades as string | undefined) ?? null,
        output: (options.output as string | undefined) ?? null,
        builtAt: (options.builtAt as string | undefined) ?? null,
        uiLang: (options.uiLang as string | undefined) ?? null,
        fonts: (options.fonts as string | undefined) ?? null,
        plain: Boolean(options.plain) || noColor(),
        json: Boolean(options.json),
        open: options.open === true,
        noOpen: options.open === false,
        version,
      };
      outcome.exit = await (await import("../replay-command")).runReplay(results, opts, io);
    });
}
