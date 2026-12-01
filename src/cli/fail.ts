import type { Io } from "./ids";

/** One `--json` line: printed on stdout under `--json`, and appended to the `--log` file when there is one. */
export function emit(io: Io, json: boolean, line: Record<string, unknown>): void {
  if (json) io.out(JSON.stringify(line));
  io.log?.(line);
}

/**
 * A command-level failure (COMMANDS.md, Common options, `--json`): `{"status": "error", "message"}` on stdout, with
 * `"file"` when it concerns one input and `"errors"` for a malformed config; the human text goes to stderr in every
 * mode. `details` are extra human lines (one problem each) that the JSON object does not repeat.
 */
export function fail(
  io: Io,
  json: boolean,
  message: string,
  extra: { file?: string; errors?: unknown[]; problems?: string[] } = {},
  details: string[] = [],
): void {
  emit(io, json, {
    status: "error",
    ...(extra.file !== undefined ? { file: extra.file } : {}),
    message,
    ...(extra.errors ? { errors: extra.errors } : {}),
    ...(extra.problems ? { problems: extra.problems } : {}),
  });
  io.err(extra.file !== undefined ? `${extra.file}: ${message}` : message);
  for (const d of details) io.err(d);
}
