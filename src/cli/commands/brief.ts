import type { Command } from "commander";
import type { BriefOptions } from "../brief";
import { backgroundOption, inBackground } from "./background-flag";
import type { Run } from "./run";

/** Registers `quiz brief`; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io, version } = run;
  program
    .command("brief")
    .description(
      "ask what a quiz is for and write brief.yaml (and an empty content/ folder) for an agent to write it from",
    )
    .argument("<dir>", "the folder for brief.yaml and content/ (created when missing)")
    .option("--web", "ask in a form in the browser, served once on 127.0.0.1; the other flags pre-fill it")
    .option(
      "--tui",
      "ask in the terminal, drawn on stderr (stdin and stderr must be terminals); the other flags pre-fill it",
    )
    .option("--no-open", "with --web: do not open the browser")
    .option("--timeout <seconds>", "with --web: how long to wait for the form (default 1800)")
    .option("--port <n>", "with --web: the port on 127.0.0.1")
    .option("--purpose <p>", "what the quiz is for (human-only)")
    .option("--scope <text>", "what the quiz covers (human-only)")
    .option("--kinds <list>", "the material in content/")
    .option("--kinds-other <text>", "what the other material is")
    .option("--elsewhere <text>", "material that is not in content/")
    .option("--count <n>", "the number of questions")
    .option("--minutes <n>", "the time limit in minutes; 0 for none")
    .option("--mix <list>", "the kinds of questions")
    .option("--difficulty <d>", "how hard")
    .option("--mode <m>", "how the quiz is taken")
    .option("--weak-topics <yes|no>", "stress the topics done badly on")
    .option("--commitment <n>", "the score the learner commits to, 1 to 100; 0 for none")
    .option("--language <lang>", "the quiz's language: en or vi")
    .option("--request <text>", "anything else for the agent")
    .option("--profile <name>", "the check profile (default: from the purpose)")
    .option("--config <toml>", "use this config file instead of the nearest fullmark.toml")
    .option("--accept-defaults", "also take the default of a human-only value, recorded as decided by the agent")
    .option("--json", "print the outcome as one JSON object on stdout")
    .addOption(backgroundOption())
    .action(async (dir: string, options: Record<string, unknown>, command: Command) => {
      if (await inBackground(command, options, run, options.web ? undefined : "--web")) return;
      const text = (key: string): string | null => (options[key] as string | undefined) ?? null;
      const opts: BriefOptions = {
        purpose: text("purpose"),
        scope: text("scope"),
        kinds: text("kinds"),
        kindsOther: text("kindsOther"),
        elsewhere: text("elsewhere"),
        count: text("count"),
        minutes: text("minutes"),
        mix: text("mix"),
        difficulty: text("difficulty"),
        mode: text("mode"),
        weakTopics: text("weakTopics"),
        commitment: text("commitment"),
        language: text("language"),
        request: text("request"),
        profile: text("profile"),
        config: text("config"),
        acceptDefaults: Boolean(options.acceptDefaults),
        web: Boolean(options.web),
        tui: Boolean(options.tui),
        json: Boolean(options.json),
        open: options.open !== false,
        timeout: text("timeout"),
        port: text("port"),
        version,
      };
      outcome.exit = await (await import("../brief")).runBrief(dir, opts, io);
    });
}
