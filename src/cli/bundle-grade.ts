import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { type Attempt, parseResults } from "../core/attempt";
import { SITTING_FORMAT } from "../core/attempt/serialise";
import { grade } from "../core/grade";
import { en } from "../core/i18n";
import type { Quiz } from "../core/ir";
import type { Report } from "../core/report";
import { type BundleChecked, checkBundle } from "./bundle-check";
import { EXIT, type ExitCode } from "./exit-codes";
import { fail } from "./fail";
import { expandInputs } from "./files";
import type { GradeIo } from "./grade";
import { readFailure } from "./paths";

export type BundleGradeOptions = { json: boolean };

/** One paper of the bundle: its id, its path as shown, its hash and the quiz. */
type Paper = { id: string; file: string; hash: string; quiz: Quiz };

/** What a paper adds to the overall. */
type Counted = { earned: number; points: number; pending: number };

type Graded = { file: string; quizHash: string; attempt: Attempt; score: Report["score"] };

const round2 = (x: number): number => Math.round(x * 100 + 1e-7) / 100;

/** The overall card's percentage: a whole number, null when there are no points. */
const percentOf = (earned: number, points: number): number | null =>
  points > 0 ? Math.round((earned / points) * 100) : null;

/** What a results file says of its bundle: the stamp, or why it has none. */
type Stamp = { ok: true; hash: string; sitting: string } | { ok: false; message: string };

function isSittingFile(text: string): boolean {
  try {
    return (JSON.parse(text.replace(/^﻿/, "")) as { format?: unknown } | null)?.format === SITTING_FORMAT;
  } catch {
    return false;
  }
}

async function stampOf(text: string): Promise<Stamp> {
  if (isSittingFile(text)) {
    const read = (await import("../core/attempt/sitting")).parseSitting(text);
    if (!read.ok) return { ok: false, message: read.message.replace(/:\n\s*/, ": ").replace(/\n\s*/g, "; ") };
    return { ok: true, hash: read.bundle.hash, sitting: read.bundle.sitting };
  }
  const read = parseResults(text);
  if (!read.ok) return { ok: false, message: read.message.replace(/\n\s*/g, " ") };
  const bundle = read.results.bundle;
  if (bundle === undefined) {
    return { ok: false, message: "a results file with no `bundle`: it was not taken on a bundle's page" };
  }
  return { ok: true, hash: bundle.hash, sitting: bundle.sitting };
}

/** The points of a whole paper, none of it answered: what a paper never taken is out of. */
function whole(quiz: Quiz): number {
  const attempt: Attempt = {
    quizHash: "0".repeat(64),
    plan: { source: "full", questions: quiz.sections.flatMap((s) => s.questions.map((q) => q.id)) },
    state: {
      answers: {},
      startedAt: null,
      submittedAt: null,
      timeUsed: 0,
      sectionTime: {},
      flagged: [],
      checked: [],
      timedOut: false,
    },
    phase: "start",
  };
  return grade(quiz, attempt).total.points;
}

const short = (hash: string): string => hash.slice(0, 8);

/** The bundle's papers, when it passes its check; else why not. */
function papersOf(checked: BundleChecked): Paper[] | null {
  if (checked.status !== "ok" || checked.hash === null) return null;
  const papers: Paper[] = [];
  for (const p of checked.papers) {
    if (p.outcome.status === "error") return null;
    const { quiz, hash } = p.outcome.loaded;
    if (quiz === null || hash === null) return null;
    papers.push({ id: quiz.frontMatter.id, file: p.shown, hash, quiz });
  }
  return papers;
}

/**
 * `quiz bundle grade BUNDLE.yaml RESULTS...` (COMMANDS.md). Checks the bundle as `bundle check` does, takes the
 * papers as the `--quiz` files of `quiz grade`, whose own code grades each paper and writes its report, then adds the
 * papers' points up: one overall line, over the whole course, a paper with no results counting as not taken.
 */
export async function runBundleGrade(
  file: string,
  patterns: readonly string[],
  opts: BundleGradeOptions,
  io: GradeIo,
): Promise<ExitCode> {
  const { json } = opts;
  const checked = checkBundle(file, { profile: null, config: null, strict: false }, io);
  if (checked.status === "error") {
    fail(io, json, checked.message, { file: checked.file });
    return EXIT.usage;
  }
  const papers = papersOf(checked);
  if (papers === null || checked.hash === null) {
    fail(io, json, "the bundle does not pass its check, so nothing can be graded: run `quiz bundle check` on it", {
      file: checked.file,
    });
    return EXIT.usage;
  }

  const inputs = expandInputs(patterns, io.cwd);
  const bad = inputs.errors[0];
  if (bad !== undefined) {
    fail(io, json, bad.message, { file: bad.input });
    return EXIT.usage;
  }
  if (inputs.files.length === 0) {
    fail(io, json, "nothing to grade: give at least one results file");
    return EXIT.usage;
  }
  // every file carries this bundle's stamp, and all of one sitting
  const stamps: { file: string; sitting: string }[] = [];
  for (const f of inputs.files) {
    let text: string;
    try {
      text = readFileSync(resolve(io.cwd, f)).toString("utf8");
    } catch (error) {
      fail(io, json, `cannot read the file: ${readFailure(error)}`, { file: f });
      return EXIT.usage;
    }
    const stamp = await stampOf(text);
    if (!stamp.ok) {
      fail(io, json, `neither a sitting file nor a results-v2 file of a bundle: ${stamp.message}`, { file: f });
      return EXIT.usage;
    }
    if (stamp.hash !== checked.hash) {
      const message = `belongs to another bundle (hash ${short(stamp.hash)}), not ${checked.file} (hash ${short(checked.hash)})`;
      fail(io, json, message, { file: f });
      return EXIT.usage;
    }
    stamps.push({ file: f, sitting: stamp.sitting });
  }
  const head = stamps[0] as (typeof stamps)[number];
  const other = stamps.find((s) => s.sitting !== head.sitting);
  if (other !== undefined) {
    const message = `${head.file} and ${other.file} belong to different sittings (${head.sitting}, ${other.sitting}): give the files of one sitting`;
    fail(io, json, message);
    return EXIT.usage;
  }

  const graded: Graded[] = [];
  // `quiz grade`'s own chunk, loaded when it runs: the grader is not copied into this one
  const { runGrade } = await import("./grade");
  const exit = await runGrade(
    inputs.files,
    {
      quiz: (papers[0] as Paper).file,
      moreQuizzes: papers.slice(1).map((p) => p.file),
      output: null,
      grades: null,
      json,
      web: false,
      name: null,
      timeout: null,
      open: false,
      port: null,
      version: "",
      plain: true,
      onGraded: (g) => graded.push(g),
    },
    io,
  );
  if (exit !== EXIT.done) {
    io.err("no overall score: a results file could not be graded");
    return exit;
  }

  // a paper's result in the sitting is its last submit of the whole paper or its bank draw, never a one-part attempt or
  // a Retry missed (G12; as the course's overall card)
  const counted = new Map<string, Counted>();
  const taken = new Map<string, string>();
  for (const p of papers) {
    let mine: Graded | null = null;
    for (const g of graded) {
      if (g.quizHash !== p.hash || (g.attempt.plan.source !== "full" && g.attempt.plan.source !== "bank")) continue;
      if (mine === null || (g.attempt.state.submittedAt ?? "") >= (mine.attempt.state.submittedAt ?? "")) mine = g;
    }
    if (mine === null) {
      counted.set(p.id, { earned: 0, points: whole(p.quiz), pending: 0 });
      io.err(
        `${p.file}: no results for paper ${p.id}: counted as not taken, 0 of ${(counted.get(p.id) as Counted).points} points`,
      );
      continue;
    }
    taken.set(p.id, mine.file);
    const s = mine.score;
    counted.set(p.id, { earned: s?.earned ?? 0, points: s?.points ?? 0, pending: s?.pending ?? 0 });
  }
  let earned = 0;
  let points = 0;
  let pending = 0;
  for (const c of counted.values()) {
    earned += c.earned;
    points += c.points;
    pending += c.pending;
  }
  earned = round2(earned);
  points = round2(points);
  pending = round2(pending);
  const percent = percentOf(earned, points);
  if (json) {
    io.out(
      JSON.stringify({
        status: "overall",
        overall: { earned, possible: points, pending, percent },
        papers: papers.map((p) => {
          const c = counted.get(p.id) as Counted;
          return {
            id: p.id,
            file: p.file,
            taken: taken.has(p.id),
            results: taken.get(p.id) ?? null,
            earned: c.earned,
            possible: c.points,
            pending: c.pending,
          };
        }),
      }),
    );
    return EXIT.done;
  }
  io.out(`Overall ${en.page.scoreLine(String(earned), String(points))}${percent === null ? "" : `, ${percent}%`}`);
  if (pending > 0) io.out(en.report.pendingLine(String(pending)));
  return EXIT.done;
}
