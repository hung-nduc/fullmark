import { type Command, Option } from "commander";
import { FONT_CHOICES } from "../../core/fonts";
import { declared } from "../choices";
import type { ServeOptions } from "../serve";
import { backgroundOption, inBackground } from "./background-flag";
import type { Run } from "./run";

/** Registers `quiz serve`; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io, version } = run;
  program
    .command("serve")
    .description("serve a quiz on 127.0.0.1 and write the results when the learner presses Submit (one submit only)")
    .argument("<file>", "the quiz .md (a built page is refused: use its Export button)")
    .option("--out <results>", "the results file (default: <quiz-id>-results-<time>.json next to the quiz)")
    .option("--timeout <seconds>", "how long to wait for a submit; 0 waits forever (default 1800)")
    .option("--open", "open the page in the default browser")
    .option("--no-open", "do not open the page (the default)")
    .option("--port <n>", "the port on 127.0.0.1 (default: a free one)")
    .option("--profile <name>", "the check profile; overrides the quiz's profile")
    .option("--config <toml>", "use this config file instead of the nearest fullmark.toml")
    .addOption(
      declared(new Option("--fonts <which>", "which fonts the page embeds (quiz: the quiz's own)"), FONT_CHOICES),
    )
    .option("--focus", "tick Focus mode on the start screen")
    .option("--section <s>", "serve only this section (its slug or title)")
    .option("--autosave <progress>", "keep the attempt in progress in this file, so it resumes after a restart")
    .option("--json", "print a listening line, then the outcome, as JSON on stdout")
    .addOption(backgroundOption())
    .action(async (file: string, options: Record<string, unknown>, command: Command) => {
      if (await inBackground(command, options, run)) return;
      const opts: ServeOptions = {
        out: (options.out as string | undefined) ?? null,
        timeout: (options.timeout as string | undefined) ?? null,
        open: Boolean(options.open),
        port: (options.port as string | undefined) ?? null,
        json: Boolean(options.json),
        profile: (options.profile as string | undefined) ?? null,
        config: (options.config as string | undefined) ?? null,
        fonts: (options.fonts as string | undefined) ?? null,
        focus: Boolean(options.focus),
        section: (options.section as string | undefined) ?? null,
        autosave: (options.autosave as string | undefined) ?? null,
        version,
      };
      outcome.exit = await (await import("../serve")).runServe(file, opts, io);
    });
}
