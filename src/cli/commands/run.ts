import type { ExitCode } from "../exit-codes";
import type { Io } from "../ids";

/** The exit code a command asked for; an action sets it and `main` returns it. */
export type Outcome = { exit: ExitCode };

/**
 * What a command's registration (`src/cli/commands/<name>.ts`, each exporting `register(program, run)`) is given by
 * `buildProgram`. A registration imports only commander, the flags' fixed values and types: its command's own module
 * is loaded by its action alone (`await import(...)`), so a command loads only what it uses (test/cli-graph.test.ts).
 */
export type Run = {
  outcome: Outcome;
  io: Io;
  /** `NO_COLOR` is set: as `--plain` */
  noColor: () => boolean;
  /** fullmark's version, for the commands that write it into what they make */
  version: string;
};
