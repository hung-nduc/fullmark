import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { bundleHash } from "../core/bundle/hash";
import { bundleFindings, durationText, kindOfChain, type PaperFacts } from "../core/bundle/rules";
import { type BundleDef, baseName, parseBundle } from "../core/bundle/schema";
import type { Issue } from "../core/issue";
import {
  type CheckIo,
  type CheckOptions,
  checkFile,
  describeOutcome,
  type FileOutcome,
  humanIssue,
  issueJson,
  outcomeJson,
} from "./check";
import { EXIT, type ExitCode } from "./exit-codes";
import { fail } from "./fail";
import { readFailure } from "./paths";
import { painter } from "./table";

/** One paper of a bundle: its entry, its path as shown, and what `check` made of it. */
export type PaperResult = { path: string; shown: string; line: number; outcome: FileOutcome };

export type BundleChecked =
  | { status: "error"; file: string; message: string }
  | {
      status: "ok" | "failed";
      file: string;
      /** null when `BUNDLE.yaml` has errors: the papers are then not checked */
      def: BundleDef | null;
      papers: PaperResult[];
      /** the bundle's own issues: `BUNDLE.yaml`'s keys, then the `bundle.*` rules */
      issues: Issue[];
      /** the bundle hash, once every paper has loaded */
      hash: string | null;
    };

export type BundleCheckOptions = { profile: string | null; config: string | null; strict: boolean };

/** A paper's path as the commands show it: beside the bundle file, with `/`. */
const shownBeside = (file: string, path: string): string => join(dirname(file), path).replaceAll("\\", "/");

/** What the bundle's rules need of a checked paper; null when the paper did not load. */
function factsOf(r: PaperResult): PaperFacts | null {
  const o = r.outcome;
  if (o.status === "error" || o.loaded.quiz === null) return null;
  const f = o.loaded.quiz.frontMatter;
  return {
    file: r.shown,
    line: r.line,
    id: f.id,
    kind: kindOfChain(
      o.resolved.chain.map((c) => c.name),
      f.kind,
    ),
    look: f.look,
    theme: f.theme,
    font: f.font,
    uiLang: f.uiLang,
    timeLimit: f.timeLimit,
    materials: o.loaded.sheets.map((s) => ({ name: s.name, source: s.source })),
  };
}

/**
 * Checks a bundle (COMMANDS.md, `quiz bundle check`): the file's keys, each paper under its own profile as `check`
 * does, then, if every paper loaded, the bundle's rules. A paper with errors is reported as `check` reports it, and
 * the rules wait until the papers load (a paper that failed has no sheets to compare). The page builder is never
 * loaded here.
 */
export function checkBundle(file: string, opts: BundleCheckOptions, io: CheckIo): BundleChecked {
  let text: string;
  try {
    text = readFileSync(resolve(io.cwd, file), "utf8");
  } catch (error) {
    return { status: "error", file, message: `cannot read the file: ${readFailure(error)}` };
  }
  const parsed = parseBundle(text, file);
  if (parsed.bundle === null) {
    return { status: "failed", file, def: null, papers: [], issues: parsed.issues, hash: null };
  }
  const def = parsed.bundle;
  const papers: PaperResult[] = def.papers.map((entry) => {
    const shown = shownBeside(file, entry.path);
    const options: CheckOptions = {
      profile: opts.profile,
      config: opts.config,
      strict: opts.strict,
      review: null,
      json: false,
      plain: true,
    };
    return { path: entry.path, shown, line: entry.line, outcome: checkFile(shown, options, io) };
  });
  const facts = papers.map(factsOf);
  const loaded = facts.every((f) => f !== null);
  const issues = [...parsed.issues, ...(loaded ? bundleFindings(def, facts as PaperFacts[], file) : [])];
  const hashes = papers.map((p) => (p.outcome.status === "error" ? null : p.outcome.loaded.hash));
  const hash = loaded && hashes.every((h) => h !== null) ? bundleHash(def.mode, hashes as string[]) : null;
  const failed =
    issues.some((i) => i.level === "error") ||
    papers.some((p) => p.outcome.status === "failed" || p.outcome.status === "error");
  return { status: failed ? "failed" : "ok", file, def, papers, issues, hash };
}

/** The exit code of a checked bundle: `check`'s. */
export function exitOf(r: BundleChecked): ExitCode {
  if (r.status === "error" || r.papers.some((p) => p.outcome.status === "error")) return EXIT.usage;
  return r.status === "failed" ? EXIT.problems : EXIT.done;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** `level, unlock at 80%, 3 papers` */
export function describeDef(def: BundleDef): string {
  const parts: string[] = [`mode ${def.mode}`];
  if (def.unlock !== null) parts.push(def.unlock === "done" ? "unlock when done" : `unlock at ${def.unlock}%`);
  if (def.timeLimit !== null) parts.push(`time limit ${durationText(def.timeLimit)}`);
  parts.push(plural(def.papers.length, "paper"));
  return parts.join(", ");
}

/** The human output of a checked bundle: each paper as `check` prints it, then the bundle. */
export function describeBundle(r: BundleChecked, color: boolean): { out: string[]; err: string[] } {
  if (r.status === "error") return { out: [], err: [`${r.file}: ${r.message}`] };
  const out: string[] = [];
  const err: string[] = [];
  for (const p of r.papers) {
    for (const line of describeOutcome(p.outcome, true, color)) (p.outcome.status === "error" ? err : out).push(line);
  }
  // a file that does not parse is named by its own name, as its id would default to
  out.push(r.def ? `${r.file}: bundle ${r.def.id}: ${describeDef(r.def)}` : `${r.file}: bundle ${baseName(r.file)}`);
  for (const i of r.issues) out.push(...humanIssue(i, color));
  const errors = r.issues.filter((i) => i.level === "error").length;
  const warnings = r.issues.filter((i) => i.level === "warning").length;
  const summary = `${r.file}: ${plural(errors, "error")}, ${plural(warnings, "warning")}`;
  const p = painter(color);
  out.push(errors === 0 ? p.green(summary) : p.red(summary));
  return { out, err };
}

/** `check --json`'s lines for each paper, then the bundle's own, in `check`'s shape plus a `bundle` object. */
export function bundleJsonLines(r: BundleChecked): string[] {
  if (r.status === "error") return [JSON.stringify({ status: "error", file: r.file, message: r.message })];
  const lines = r.papers.map((p) => JSON.stringify(outcomeJson(p.outcome)));
  lines.push(
    JSON.stringify({
      status: r.issues.some((i) => i.level === "error") ? "failed" : "ok",
      file: r.file,
      profile: null,
      config: [],
      errors: r.issues.filter((i) => i.level === "error").length,
      warnings: r.issues.filter((i) => i.level === "warning").length,
      issues: r.issues.map(issueJson),
      ignored: [],
      bundle:
        r.def === null
          ? null
          : {
              id: r.def.id,
              title: r.def.title,
              mode: r.def.mode,
              unlock: r.def.unlock,
              timeLimit: r.def.timeLimit,
              hash: r.hash,
              papers: r.papers.map((p) => ({
                file: p.shown,
                status: p.outcome.status,
                ...(p.outcome.status === "error"
                  ? { message: p.outcome.message }
                  : { errors: p.outcome.errors, warnings: p.outcome.warnings }),
              })),
            },
    }),
  );
  return lines;
}

export type BundleCheckRunOptions = BundleCheckOptions & { json: boolean; plain: boolean };

/** `quiz bundle check BUNDLE.yaml` (COMMANDS.md). */
export function runBundleCheck(file: string, opts: BundleCheckRunOptions, io: CheckIo): ExitCode {
  const color = !opts.plain && !opts.json && io.tty && !("NO_COLOR" in (io.machine?.env ?? process.env));
  const result = checkBundle(file, opts, io);
  if (result.status === "error") {
    fail(io, opts.json, result.message, { file: result.file });
    return EXIT.usage;
  }
  if (opts.json) {
    for (const line of bundleJsonLines(result)) io.out(line);
    // an unreadable paper says why on stderr, as `check --json` does
    for (const p of result.papers) {
      if (p.outcome.status === "error") for (const line of describeOutcome(p.outcome, true, false)) io.err(line);
    }
  } else {
    const { out, err } = describeBundle(result, color);
    for (const line of out) io.out(line);
    for (const line of err) io.err(line);
  }
  return exitOf(result);
}
