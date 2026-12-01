import type { Command } from "commander";
import type { GradeOptions } from "../grade";
import { backgroundOption, inBackground } from "./background-flag";
import type { Run } from "./run";

/** Registers `quiz grade`; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io, noColor, version } = run;
  program
    .command("grade")
    .description("re-grade attempts and write a report: score, wrong answers, and the essays laid out for a grader")
    .argument("<results...>", "results files (globs are expanded)")
    .requiredOption(
      "--quiz <file>",
      "the quiz the attempts were taken on, given once per quiz: it holds the answer key and the rubrics",
      (value: string, previous: string[] | undefined) => [...(previous ?? []), value],
    )
    .option("-o, --output <out>", "the report file; with several results files, a folder")
    .option("--grades <file>", "fold a filled-in grades file into the report (one results file only)")
    .option("--json", "write *-report.json and a *-grades.json template instead of Markdown, and print JSON")
    .option("--web", "grade by hand in a form on 127.0.0.1, then write the grades file and the report")
    .option("--name <name>", "with --web: the human grader's name (default: the form asks)")
    .option("--open", "with --web: open the form in the browser")
    .option("--no-open", "with --web: do not open the form (the default)")
    .option(
      "--timeout <seconds>",
      "with --web: give up after this long without Save grades (default 1800; 0 waits forever)",
    )
    .option("--port <n>", "with --web: the port on 127.0.0.1 (default: a free one)")
    .option("--plain", "no progress line, even in a terminal")
    .addOption(backgroundOption())
    .action(
      async (
        results: string[],
        options: {
          quiz: string[];
          output?: string;
          grades?: string;
          json?: boolean;
          web?: boolean;
          name?: string;
          open?: boolean;
          timeout?: string;
          port?: string;
          plain?: boolean;
          background?: boolean;
        },
        command: Command,
      ) => {
        if (await inBackground(command, options, run, options.web ? undefined : "--web")) return;
        const opts: GradeOptions = {
          quiz: options.quiz[0] ?? null,
          moreQuizzes: options.quiz.slice(1),
          output: options.output ?? null,
          grades: options.grades ?? null,
          json: Boolean(options.json),
          web: Boolean(options.web),
          name: options.name ?? null,
          timeout: options.timeout ?? null,
          open: Boolean(options.open),
          port: options.port ?? null,
          version,
          plain: Boolean(options.plain) || noColor(),
        };
        outcome.exit = await (await import("../grade")).runGrade(results, opts, io);
      },
    );
}
