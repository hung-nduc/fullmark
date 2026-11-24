import type { Results } from "./results";
import type { Attempt } from "./schema";

export const RESULTS_FORMAT = "fullmark-results";
export const RESULTS_VERSION = 2;

/** The sitting file of an `exam` bundle: one ordinary `results-v2` per paper (TECHNICAL_DESIGN.md, section 4). */
export const SITTING_FORMAT = "fullmark-sitting";
export const SITTING_VERSION = 1;

/** Whether the text of a file is a sitting file: a JSON object whose `format` says so (a word in an answer does not). */
export function isSittingFile(text: string): boolean {
  try {
    return (JSON.parse(text.replace(/^\uFEFF/, "")) as { format?: unknown } | null)?.format === SITTING_FORMAT;
  } catch {
    return false;
  }
}

/** The sitting file: the papers' results in the bundle's order, each unchanged. */
export function sittingOf(
  bundle: { hash: string; sitting: string },
  results: readonly Results[],
): { format: typeof SITTING_FORMAT; version: typeof SITTING_VERSION; bundle: typeof bundle; results: Results[] } {
  return { format: SITTING_FORMAT, version: SITTING_VERSION, bundle, results: [...results] };
}

/** The file for an attempt: format and version first, then the attempt. */
export function resultsOf(attempt: Attempt, bundle?: Results["bundle"]): Results {
  return {
    format: RESULTS_FORMAT,
    version: RESULTS_VERSION,
    quizHash: attempt.quizHash,
    plan: attempt.plan,
    state: attempt.state,
    phase: attempt.phase,
    ...(bundle ? { bundle } : {}),
  };
}
