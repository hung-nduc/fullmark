import { type Command, Option } from "commander";
import { FONT_CHOICES } from "../../core/fonts";
import type { BuildOptions } from "../build";
import { ANSWER_MODES, declared, MATERIALS_CHOICES, UI_LANGS } from "../choices";
import type { Run } from "./run";

/** Registers `quiz build`; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io, noColor, version } = run;
  program
    .command("build")
    .description("check a quiz, then write it as one offline HTML page")
    .argument("[files...]", "quiz .md files (globs are expanded); with --build-file, only those of its entries")
    .option(
      "-o, --output <out>",
      "the page to write (default: the quiz file with .html); with several files or a build file, a folder",
    )
    .option("--profile <name>", "the check profile; overrides the quiz's profile")
    .option("--config <toml>", "use this config file instead of the nearest fullmark.toml")
    .option("--strict", "warnings count as errors, and nothing is written")
    .option("--built-at <iso>", "pin the build time, so a build is byte-identical across runs (default: now)")
    .option("--build-file <build>", "build what a build file lists (TOML): its [[build]] entries, in order")
    .option("--json", "print one JSON object per file on stdout")
    .option("--log <file>", "also append each --json line to this file, with its time (UTF-8, LF)")
    .option("--open", "open the page after building (one file)")
    .option("--print", "write a printable exam paper (static HTML, black on white) instead of the page")
    .option("--seed <s>", "with --print: shuffle reproducibly; 1 to 8 letters or digits, printed as the paper code")
    .option("--answer-sheet", "with --print: a grid of boxes for the single-choice and true/false answers")
    .addOption(
      declared(
        new Option(
          "--answers <mode>",
          "with --print: how the answers print (none: an exam paper; key: on a new page; inline: a study sheet)",
        ),
        ANSWER_MODES,
      ),
    )
    .addOption(
      declared(new Option("--materials <which>", "with --print: leave the materials page out"), MATERIALS_CHOICES),
    )
    .addOption(
      declared(
        new Option("--ui-lang <lang>", "the page's language for this build (default: the quiz's ui_lang)"),
        UI_LANGS,
      ),
    )
    .addOption(
      declared(
        new Option(
          "--fonts <which>",
          "which fonts the page embeds (quiz: the quiz's own; default: fonts in config.toml, else quiz)",
        ),
        FONT_CHOICES,
      ),
    )
    .option("--plain", "no colours and no progress line, even in a terminal")
    .option("--watch", "rebuild when the quiz, the files it uses or the build file change; Ctrl+C stops (exit 0)")
    .option("--serve", "with --watch: serve the last good page on 127.0.0.1 and reload it after each rebuild")
    .option("--port <n>", "with --serve: the port on 127.0.0.1 (default: a free one)")
    .action(async (files: string[], options: Record<string, unknown>) => {
      const opts: BuildOptions = {
        profile: (options.profile as string | undefined) ?? null,
        config: (options.config as string | undefined) ?? null,
        strict: Boolean(options.strict),
        output: (options.output as string | undefined) ?? null,
        builtAt: (options.builtAt as string | undefined) ?? null,
        plain: Boolean(options.plain) || noColor(),
        json: Boolean(options.json),
        log: (options.log as string | undefined) ?? null,
        buildFile: (options.buildFile as string | undefined) ?? null,
        open: Boolean(options.open),
        uiLang: (options.uiLang as string | undefined) ?? null,
        print: Boolean(options.print),
        seed: (options.seed as string | undefined) ?? null,
        answerSheet: Boolean(options.answerSheet),
        answers: (options.answers as string | undefined) ?? null,
        materials: (options.materials as string | undefined) ?? null,
        watch: Boolean(options.watch),
        serve: Boolean(options.serve),
        port: (options.port as string | undefined) ?? null,
        fonts: (options.fonts as string | undefined) ?? null,
        version,
      };
      outcome.exit = await (await import("../build")).runBuild(files, opts, io);
    });
}
