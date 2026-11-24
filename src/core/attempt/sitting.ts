import { z } from "zod";
import { parseResults, type ReadResults, ResultsSchema } from "./results";
import { SITTING_FORMAT, SITTING_VERSION } from "./serialise";

/**
 * `fullmark-sitting`, version 1: what the page writes for an `exam` bundle (TECHNICAL_DESIGN.md, section 4, "A bundle's
 * files"): the bundle's hash and the sitting's id, then one ordinary `results-v2` per paper, in the bundle's order. Only
 * `quiz grade` reads it (COMMANDS.md, "A sitting file"); this module is loaded for a sitting file alone.
 */
export const SittingSchema = z.object({
  format: z.literal(SITTING_FORMAT),
  version: z.literal(SITTING_VERSION),
  bundle: z.object({ hash: z.string(), sitting: z.string() }),
  results: z.array(ResultsSchema).min(1),
});
export type Sitting = z.infer<typeof SittingSchema>;

export type ReadSitting =
  | { ok: true; bundle: Sitting["bundle"]; papers: Extract<ReadResults, { ok: true }>[] }
  | { ok: false; message: string };

/** Reads the text of a sitting file: each paper inside is read as a results file is, and every problem is named. */
export function parseSitting(text: string): ReadSitting {
  let json: unknown;
  try {
    json = JSON.parse(text.replace(/^﻿/, ""));
  } catch (error) {
    return { ok: false, message: `not a sitting file: it is not valid JSON (${(error as Error).message})` };
  }
  if (json === null || typeof json !== "object" || Array.isArray(json)) {
    return { ok: false, message: "not a sitting file: it is not a JSON object" };
  }
  const head = json as { format?: unknown; version?: unknown; bundle?: unknown; results?: unknown };
  if (head.format !== SITTING_FORMAT) {
    return { ok: false, message: `not a sitting file: its format is not "${SITTING_FORMAT}"` };
  }
  if (head.version !== SITTING_VERSION) {
    return {
      ok: false,
      message: `unsupported sitting version ${String(head.version)}: this fullmark reads version ${SITTING_VERSION}`,
    };
  }
  const bundle = z.object({ hash: z.string(), sitting: z.string() }).safeParse(head.bundle);
  if (!bundle.success) {
    return {
      ok: false,
      message: "the sitting file is malformed:\n  bundle: expected the bundle's hash and the sitting's id",
    };
  }
  if (!Array.isArray(head.results) || head.results.length === 0) {
    return {
      ok: false,
      message: "the sitting file is malformed:\n  results: expected one results-v2 file for each paper",
    };
  }
  const papers: Extract<ReadResults, { ok: true }>[] = [];
  const problems: string[] = [];
  for (const [i, entry] of head.results.entries()) {
    const read = parseResults(JSON.stringify(entry));
    if (read.ok) papers.push(read);
    else problems.push(`results[${i}]: ${read.message.replace(/\n\s*/g, " ")}`);
  }
  if (problems.length > 0) return { ok: false, message: `the sitting file is malformed:\n  ${problems.join("\n  ")}` };
  return { ok: true, bundle: bundle.data, papers };
}
