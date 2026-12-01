import type { Io } from "./ids";

/**
 * The copy that `--background` starts (src/cli/background.ts) is told so by this variable. It makes the copy print its
 * `listening` line even without `--json`, with the file it will write, so the parent can read both from the log.
 * Nothing else changes in the copy; the variable is set by the parent alone.
 */
export const COPY_ENV = "FULLMARK_BACKGROUND_COPY";

/** Whether this process is a `--background` copy. */
export const inBackgroundCopy = (): boolean => process.env[COPY_ENV] === "1";

/**
 * Prints the `listening` line of a one-shot server: under `--json`, and in a `--background` copy. The copy's line
 * names `results`, the file it will write, when the command knows it before a submit.
 */
export function announceListening(
  io: Pick<Io, "out">,
  json: boolean,
  server: { url: string; port: number },
  results?: string,
): void {
  const copy = inBackgroundCopy();
  if (!json && !copy) return;
  io.out(
    JSON.stringify({
      status: "listening",
      url: server.url,
      port: server.port,
      pid: process.pid,
      ...(copy && results !== undefined ? { results } : {}),
    }),
  );
}
