import { type Command, Option } from "commander";
import { FONT_CHOICES } from "../../core/fonts";
import { declared, UI_LANGS } from "../choices";
import { EXIT } from "../exit-codes";
import type { Run } from "./run";

/** Registers `quiz bundle` and its commands; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io, noColor, version } = run;
  const bundle = program
    .command("bundle")
    .description("a bundle: several quizzes in one offline page, from a BUNDLE.yaml");
  bundle
    .command("check")
    .description("check each paper of a bundle under its profile, then the bundle's own rules; writes nothing")
    .argument("<bundle>", "the BUNDLE.yaml")
    .option("--profile <name>", "the check profile for every paper; overrides each paper's profile")
    .option("--config <toml>", "use this config file instead of the nearest fullmark.toml")
    .option("--strict", "warnings count as errors")
    .option("--json", "print one JSON object per paper on stdout, then the bundle's")
    .option("--plain", "no colours, even in a terminal")
    .action(async (file: string, options: Record<string, unknown>) => {
      outcome.exit = (await import("../bundle-check")).runBundleCheck(
        file,
        {
          profile: (options.profile as string | undefined) ?? null,
          config: (options.config as string | undefined) ?? null,
          strict: Boolean(options.strict),
          json: Boolean(options.json),
          plain: Boolean(options.plain) || noColor(),
        },
        io,
      );
    });
  bundle
    .command("build")
    .description("check a bundle, then write its papers as one offline HTML page")
    .argument("<bundle>", "the BUNDLE.yaml")
    .option("-o, --output <out>", "the page to write (default: <id>.html beside the BUNDLE.yaml)")
    .option("--profile <name>", "the check profile for every paper; overrides each paper's profile")
    .option("--config <toml>", "use this config file instead of the nearest fullmark.toml")
    .option("--strict", "warnings count as errors, and nothing is written")
    .option("--built-at <iso>", "pin the build time, so a build is byte-identical across runs (default: now)")
    .option("--json", "print one JSON object on stdout")
    .option("--log <file>", "also append each --json line to this file, with its time (UTF-8, LF)")
    .addOption(
      declared(
        new Option("--ui-lang <lang>", "the page's language for this build (default: the papers' ui_lang)"),
        UI_LANGS,
      ),
    )
    .addOption(
      declared(
        new Option(
          "--fonts <which>",
          "which fonts the page embeds (quiz: the papers' shared font; default: fonts in config.toml, else quiz)",
        ),
        FONT_CHOICES,
      ),
    )
    .option("--plain", "no colours, even in a terminal")
    // not for bundles: each is taken only to say so (exit 2), rather than as an unknown option
    .addOption(new Option("--watch").hideHelp())
    .addOption(new Option("--print").hideHelp())
    .addOption(new Option("--serve").hideHelp())
    .addOption(new Option("--seed <s>").hideHelp())
    .action(async (file: string, options: Record<string, unknown>) => {
      const json = Boolean(options.json);
      for (const flag of ["watch", "print", "serve", "seed"]) {
        if (options[flag] === undefined) continue;
        (await import("../fail")).fail(io, json, `--${flag} is not for bundles`);
        outcome.exit = EXIT.usage;
        return;
      }
      outcome.exit = await (await import("../bundle-build")).runBundleBuild(
        file,
        {
          profile: (options.profile as string | undefined) ?? null,
          config: (options.config as string | undefined) ?? null,
          strict: Boolean(options.strict),
          output: (options.output as string | undefined) ?? null,
          builtAt: (options.builtAt as string | undefined) ?? null,
          uiLang: (options.uiLang as string | undefined) ?? null,
          fonts: (options.fonts as string | undefined) ?? null,
          plain: Boolean(options.plain) || noColor(),
          json,
          log: (options.log as string | undefined) ?? null,
          version,
        },
        io,
      );
    });
  bundle
    .command("grade")
    .description("grade a sitting's results paper by paper, then give the overall score of the whole course")
    .argument("<bundle>", "the BUNDLE.yaml")
    .argument("<results...>", "a sitting file, or the results files of one sitting (globs are expanded)")
    .option("--json", "print quiz grade's JSON for each paper, then the overall")
    .action(async (file: string, results: string[], options: { json?: boolean }) => {
      outcome.exit = await (await import("../bundle-grade")).runBundleGrade(
        file,
        results,
        { json: Boolean(options.json) },
        io,
      );
    });
}
