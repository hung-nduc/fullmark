import { Command } from "commander";
import { register as agentGuide } from "./commands/agent-guide";
import { register as brief } from "./commands/brief";
import { register as build } from "./commands/build";
import { register as bundle } from "./commands/bundle";
import { register as check } from "./commands/check";
import { register as grade } from "./commands/grade";
import { register as guide } from "./commands/guide";
import { register as ids } from "./commands/ids";
import { register as inspect } from "./commands/inspect";
import { register as library } from "./commands/library";
import { register as newQuiz } from "./commands/new";
import { register as replay } from "./commands/replay";
import { register as review } from "./commands/review";
import { register as rules } from "./commands/rules";
import type { Outcome, Run } from "./commands/run";
import { register as serve } from "./commands/serve";
import { register as shellInit } from "./commands/shell-init";
import { register as stats } from "./commands/stats";
import { register as template } from "./commands/template";
import { EXIT } from "./exit-codes";
import type { Io } from "./ids";
import { seededIds } from "./seed";

export const VERSION = "1.6.0";

function terminalIo(): Io {
  return {
    out: (text) => process.stdout.write(`${text}\n`),
    err: (text) => process.stderr.write(`${text}\n`),
    errRaw: (text) => process.stderr.write(text),
    cwd: process.cwd(),
    tty: Boolean(process.stderr.isTTY),
    ...(process.stdout.columns ? { columns: process.stdout.columns } : {}),
    // TEST-ONLY: a fixed seed makes `quiz ids` repeatable, for the golden files. Nothing else reads this variable.
    ...(process.env.FULLMARK_TEST_SEED ? { newId: seededIds(process.env.FULLMARK_TEST_SEED) } : {}),
    // TEST-ONLY: a fixed time (ISO, with its offset) is the clock of every library command, for the golden files.
    ...(process.env.FULLMARK_TEST_NOW ? { now: () => new Date(process.env.FULLMARK_TEST_NOW as string) } : {}),
  };
}

export function buildProgram(outcome: Outcome = { exit: EXIT.done }, io: Io = terminalIo()): Command {
  const program = new Command();
  program
    .name("quiz")
    .description("Markdown in, one offline HTML quiz out.")
    .version(`fullmark ${VERSION}`, "--version", "print the version")
    .option(
      "--acknowledgements",
      "print fullmark's licence and every third-party component shipped in the CLI or in its pages (top level only)",
    )
    .helpOption("-h, --help", "help for the command")
    .helpCommand("help [command]", "help for a command")
    // `--version` is the program's own option before a command; after `library info NAME` it is that command's
    .enablePositionalOptions()
    .exitOverride();

  const noColor = () => "NO_COLOR" in process.env;
  const run: Run = { outcome, io, noColor, version: VERSION };
  // the order of registration is the order `quiz --help` lists the commands in
  for (const register of [
    check,
    rules,
    ids,
    grade,
    build,
    bundle,
    replay,
    guide,
    agentGuide,
    shellInit,
    inspect,
    brief,
    stats,
    newQuiz,
    template,
    serve,
    review,
    library,
  ])
    register(program, run);
  return program;
}

async function main(argv: string[]): Promise<number> {
  const outcome: Outcome = { exit: EXIT.done };
  try {
    const program = buildProgram(outcome);
    // the hidden command the shells' Tab scripts call: it is not a commander command, so no help lists it, and it
    // never fails (COMMANDS.md, `quiz shell-init`)
    if (argv[2] === "__complete") return (await import("./complete")).runComplete(program, argv.slice(3), terminalIo());
    // no command: the help goes to stderr and the exit code is 2 (COMMANDS.md, Exit codes)
    // the notices sit in their own chunk, so no other command pays for them (test/cli-graph.test.ts)
    if (argv[2] === "--acknowledgements") {
      process.stdout.write((await import("./acknowledgements")).acknowledgements());
      return EXIT.done;
    }
    // the question file words the options of `brief`; only its help reads the file
    if (argv.includes("brief") && (argv.includes("--help") || argv.includes("-h") || argv[2] === "help"))
      (await import("./brief-help")).describeBriefOptions(program);
    if (argv.length <= 2) {
      program.outputHelp({ error: true });
      return EXIT.usage;
    }
    await program.parseAsync(argv);
    return outcome.exit;
  } catch (error) {
    const code = (error as { code?: string }).code ?? "";
    // --version and --help end the parse through exitOverride; they are not failures.
    if (code === "commander.version" || code === "commander.helpDisplayed" || code === "commander.help") {
      return EXIT.done;
    }
    if (code.startsWith("commander.")) return EXIT.usage;
    // Anything else is a bug: say so, with the command line, and the stack only on request.
    process.stderr.write(`this is a bug in fullmark: ${(error as Error).message}\n`);
    process.stderr.write(`command line: ${argv.slice(2).join(" ")}\n`);
    if (argv.includes("--debug")) process.stderr.write(`${(error as Error).stack ?? ""}\n`);
    return EXIT.usage;
  }
}

// The reader of stdout closed it early (`quiz library list | head -1`): stop writing and end quietly, as most command-line
// tools do (COMMANDS.md, "Exit codes"; STEP4-GAPS.md, G30). Any other error on stdout is left to fail as before.
process.stdout.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EPIPE") process.exit(EXIT.done);
  throw error;
});

process.exitCode = await main(process.argv);
