import { sha256Hex } from "../hash";
import type { BundleMode } from "./schema";

/**
 * The bundle hash (TECHNICAL_DESIGN.md, section 4, "A bundle's files"): SHA-256 over the mode and the papers' quiz
 * hashes in their order, so a change to a paper, to the order or to the mode is a new bundle, and the title, the
 * unlock rule or the clock are not part of it.
 */
export function bundleHash(mode: BundleMode, paperHashes: readonly string[]): string {
  return sha256Hex(["fullmark-bundle:1", mode, ...paperHashes].join("\n"));
}
