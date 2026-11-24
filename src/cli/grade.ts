import { existsSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import type { Attempt, parseResults } from "../core/attempt";
import { SITTING_FORMAT } from "../core/attempt/serialise";
import { grade } from "../core/grade";
import { en, vi } from "../core/i18n";
import type { Quiz } from "../core/ir";
import { buildReport, type Report, renderMarkdown } from "../core/report";
import { type AppliedGrades, applyGrades, type GradesFile, gradesTemplate, parseGrades } from "../core/rubric/grades";
import { type WriteError, writeFileAtomic } from "./atomic";
import { checkAttempt, readResultsFile } from "./attempt-read";
import { EXIT, type ExitCode } from "./exit-codes";
import { fail } from "./fail";
import { expandInputs } from "./files";
import type { Io } from "./ids";
import { loadQuiz } from "./load";
import { readFailure, shownPath } from "./paths";
import type { ServeIo } from "./serve";

export type GradeOptions = {
  quiz: string | null;
  /** further `--quiz` files: a sitting file's papers are each graded against the one whose hash they name */
  moreQuizzes?: string[];
  output: string | null;
  grades: string | null;
  json: boolean;
  web: boolean;
  name: string | null;
  /** `--web`: seconds as given (null: 1800), the port as given (null: a free one), `--open`, and the version */
  timeout: string | null;
  open: boolean;
  port: string | null;
  version: string;
  plain: boolean;
  /** told of each attempt graded and written, for `quiz bundle grade`, which adds the papers' scores up */
  onGraded?: (graded: { file: string; quizHash: string; attempt: Attempt; score: Report["score"] }) => void;
};

type FileResult =
  | {
      status: "written";
      file: string;
      report: string;
      grades_template?: string;
      score: Report["score"];
      pending: number;
      warnings: string[];
    }
  | { status: "problems"; file: string; message: string; problems: string[] }
  | { status: "error"; file: string; message: string };

/** `Io`, and what `--web` takes beyond it: the clock, the opener, Ctrl+C and the timer, which tests control. */
export type GradeIo = ServeIo;

/** The exit code that is worse: usage (2) over problems (1) over done (0). */
function worst(a: ExitCode, b: ExitCode): ExitCode {
  const rank = (c: ExitCode) => (c === EXIT.usage ? 2 : c === EXIT.problems ? 1 : 0);
  return rank(b) > rank(a) ? b : a;
}

const stemOf = (results: string): string => basename(results).replace(/\.json$/i, "");

/** Where the report goes: beside the results by default, else `-o` (a file for one input, a folder for several). */
function reportPath(results: string, stem: string, opts: GradeOptions, several: boolean, io: Io): string {
  const ext = opts.json ? "-report.json" : "-report.md";
  if (opts.output === null) return join(dirname(resolve(io.cwd, results)), `${stem}${ext}`);
  const out = resolve(io.cwd, opts.output);
  return several ? join(out, `${stem}${ext}`) : out;
}

/** A quiz given with `--quiz`, loaded. */
type Given = Pick<ReturnType<typeof loadQuiz>, "assets" | "sheets"> & { file: string; quiz: Quiz; hash: string };
/** A paper of a sitting file, read: graded as its own results file, named `<sitting>#<n>`. */
type Paper = {
  file: string;
  label: string;
  stem: string;
  read: Extract<ReturnType<typeof parseResults>, { ok: true }>;
};
/** What `quiz grade` works through: a results file, a paper of a sitting file, or an input that cannot be used. */
type Unit = { kind: "file"; file: string } | ({ kind: "paper" } & Paper) | { kind: "failed"; result: FileResult };

/** The quiz a results file was taken on: the given one whose hash it names, else the first (whose mismatch is reported). */
const pick = (given: readonly Given[], hash: string): Given =>
  given.find((g) => g.hash === hash) ?? (given[0] as Given);

const isFile = (path: string): boolean => existsSync(path) && !statSync(path).isDirectory();

const readText = (path: string): string => readFileSync(path).toString("utf8");

/** The text of a results file, or null when it cannot be read (its own turn reports that). */
function peek(path: string): string | null {
  try {
    return readText(path);
  } catch {
    return null;
  }
}

async function gradeOne(
  unit: { file: string } | Paper,
  quizzes: readonly Given[],
  gradesFile: GradesFile | null,
  opts: GradeOptions,
  several: boolean,
  io: GradeIo,
): Promise<FileResult> {
  const paper = "read" in unit ? unit : null;
  const results = paper === null ? unit.file : paper.label;
  const stem = paper === null ? stemOf(unit.file) : paper.stem;
  const dir = paper === null ? unit.file : paper.file;
  let read: Extract<ReturnType<typeof parseResults>, { ok: true }>;
  if (paper === null) {
    const first = readResultsFile(unit.file, io);
    if (first.status !== "ok") return first;
    read = first.read;
  } else read = paper.read;
  const g = pick(quizzes, read.results.quizHash);
  const { quiz, hash: quizHash, file: quizFile } = g;
  const got = checkAttempt(results, read, quiz, quizHash, quizFile);
  if (got.status !== "ok") return got;
  const { attempt } = got;

  let gradesApplied: AppliedGrades | null = null;
  if (gradesFile) {
    gradesApplied = applyGrades(quiz, attempt, read.json, gradesFile);
    if (gradesApplied.problems.length > 0) {
      return { status: "problems", file: results, message: "invalid grades", problems: gradesApplied.problems };
    }
  }

  const m = (quiz.frontMatter.uiLang === "vi" ? vi : en).report;
  const report = buildReport({ quiz, quizHash, attempt, applied: gradesApplied }, m);
  const target = reportPath(dir, stem, opts, several, io);
  const files: [string, string][] = [
    [target, opts.json ? `${JSON.stringify(report, null, 2)}\n` : renderMarkdown(report, m, quizFile)],
  ];
  let template: string | undefined;
  const warnings: string[] = [];
  if (opts.json && gradesFile === null) {
    const path = join(dirname(target), `${stem}-grades.json`);
    // An existing grades file may hold a grader's work: it is never overwritten (COMMANDS.md, `quiz grade`).
    if (existsSync(path)) {
      warnings.push(
        `${shownPath(path, io.cwd)} already exists, so no grades template was written; delete it for a fresh template`,
      );
    } else {
      template = path;
      files.push([path, `${JSON.stringify(gradesTemplate(quiz, grade(quiz, attempt), read.json), null, 2)}\n`]);
    }
  }
  for (const [path, content] of files) {
    try {
      await writeFileAtomic(path, Buffer.from(content, "utf8"));
    } catch (error) {
      const message = `cannot write ${shownPath((error as WriteError).file ?? path, io.cwd)}: ${(error as Error).message}`;
      return { status: "error", file: results, message };
    }
  }
  warnings.push(...(gradesApplied?.warnings ?? []));
  opts.onGraded?.({ file: results, quizHash, attempt, score: report.score });
  if (attempt.phase !== "submitted")
    warnings.push(`the attempt was never submitted (phase ${attempt.phase}); graded as it stands`);
  return {
    status: "written",
    file: results,
    report: shownPath(target, io.cwd),
    ...(template ? { grades_template: shownPath(template, io.cwd) } : {}),
    score: report.score,
    pending: report.score?.pending ?? 0,
    warnings,
  };
}

/**
 * `quiz grade RESULTS... --quiz FILE` (COMMANDS.md). Re-grades each attempt with the shared grader and writes a
 * report; with `--json` also a grades template, and with `--grades` folds a filled-in file in. Every results file is
 * attempted; the exit code is the worst one. `--web` serves a form instead (`grade-web.ts`).
 */
export async function runGrade(patterns: readonly string[], opts: GradeOptions, io: GradeIo): Promise<ExitCode> {
  if (opts.quiz === null) {
    fail(
      io,
      opts.json,
      "give the quiz the attempt was taken on with --quiz FILE: the answer key and the rubrics are in it",
    );
    return EXIT.usage;
  }
  const inputs = expandInputs(patterns, io.cwd);
  // a sitting file (an `exam` bundle's) holds a paper's results for each paper: each is graded as a file of its own
  const units: Unit[] = [];
  let sittings = 0;
  for (const item of inputs.items) {
    if ("error" in item) {
      units.push({
        kind: "failed",
        result: { status: "error", file: item.error.input, message: item.error.message },
      });
      continue;
    }
    const text = peek(resolve(io.cwd, item.file));
    if (text === null || !text.includes(SITTING_FORMAT)) {
      units.push({ kind: "file", file: item.file });
      continue;
    }
    // loaded for a sitting file alone: a plain results file loads nothing new
    const { parseSitting } = await import("../core/attempt/sitting");
    const sitting = parseSitting(text);
    if (!sitting.ok) {
      units.push({
        kind: "failed",
        result: {
          status: "error",
          file: item.file,
          message: sitting.message.replace(/:\n\s*/, ": ").replace(/\n\s*/g, "; "),
        },
      });
      continue;
    }
    sittings++;
    const stem = stemOf(item.file);
    for (const [i, read] of sitting.papers.entries()) {
      units.push({
        kind: "paper",
        file: item.file,
        label: `${item.file}#${i + 1}`,
        stem: `${stem}-paper-${i + 1}`,
        read,
      });
    }
  }
  const several = units.length > 1;
  if (opts.web && sittings > 0) {
    fail(io, opts.json, "--web takes one paper's results, never a sitting file");
    return EXIT.usage;
  }
  if (opts.web && several) {
    fail(io, opts.json, "--web takes one results file: it grades one attempt");
    return EXIT.usage;
  }
  if (opts.name !== null && !opts.web) {
    fail(io, opts.json, "--name names the grader of --web");
    return EXIT.usage;
  }
  if (opts.grades !== null && several) {
    fail(io, opts.json, "--grades takes one results file: it grades one attempt");
    return EXIT.usage;
  }
  // -o names a folder when there are several inputs: a file in its place is refused before any input is handled
  if (opts.output !== null && several && isFile(resolve(io.cwd, opts.output))) {
    fail(
      io,
      opts.json,
      `-o names a folder when there are several results files, but ${shownPath(opts.output, io.cwd)} is a file`,
    );
    return EXIT.usage;
  }
  if (units.length === 0) {
    fail(io, opts.json, "nothing to work on: give at least one results file");
    return EXIT.usage;
  }

  const emit = (r: FileResult) => {
    if (opts.json) {
      io.out(JSON.stringify(r));
      // the human text also goes to stderr: a failure's line, and every warning (COMMANDS.md, Common options)
      if (r.status === "error") io.err(`${r.file}: ${r.message}`);
      else if (r.status === "written") for (const w of r.warnings) io.err(`${r.file}: warning: ${w}`);
      return;
    }
    if (r.status === "written") {
      io.out(`${r.file}: wrote ${r.report}`);
      if (r.grades_template) io.out(`${r.file}: wrote the grades template ${r.grades_template}`);
      for (const w of r.warnings) io.err(`${r.file}: warning: ${w}`);
    } else if (r.status === "problems") {
      io.err(`${r.file}: ${r.problems.length === 1 ? r.problems[0] : r.message}`);
      if (r.problems.length > 1) for (const p of r.problems) io.err(`  ${p}`);
    } else io.err(`${r.file}: ${r.message}`);
  };

  const quizzes: Given[] = [];
  for (const quizFile of [opts.quiz, ...(opts.moreQuizzes ?? [])]) {
    let loaded: ReturnType<typeof loadQuiz>;
    try {
      loaded = loadQuiz(resolve(io.cwd, quizFile));
    } catch (error) {
      const file = shownPath(quizFile, io.cwd);
      fail(io, opts.json, `cannot read the quiz: ${readFailure(error)}`, { file });
      return EXIT.usage;
    }
    if (loaded.quiz === null || loaded.hash === null) {
      fail(
        io,
        opts.json,
        "the quiz has errors, so it cannot grade anything; run `quiz check` on it",
        { file: shownPath(quizFile, io.cwd) },
        loaded.issues.filter((x) => x.level === "error").map((i) => `  ${i.line}: ${i.rule}: ${i.message}`),
      );
      return EXIT.problems;
    }
    quizzes.push({
      file: shownPath(quizFile, io.cwd),
      quiz: loaded.quiz,
      hash: loaded.hash,
      assets: loaded.assets,
      sheets: loaded.sheets,
    });
  }
  const first = quizzes[0] as Given;

  let gradesFile: GradesFile | null = null;
  if (opts.grades !== null) {
    let gradesText: string;
    try {
      gradesText = readText(resolve(io.cwd, opts.grades));
    } catch (error) {
      fail(io, opts.json, `cannot read the grades file: ${readFailure(error)}`, {
        file: shownPath(opts.grades, io.cwd),
      });
      return EXIT.usage;
    }
    const read = parseGrades(gradesText);
    if (!read.ok) {
      fail(io, opts.json, read.message, { file: shownPath(opts.grades, io.cwd) });
      return EXIT.problems;
    }
    gradesFile = read.file;
  }

  if (opts.web) {
    // one results file (several were refused above); an unusable input is a failure in its place
    const item = units[0];
    if (item === undefined || item.kind !== "file") {
      if (item !== undefined && item.kind === "failed") emit(item.result);
      return EXIT.usage;
    }
    const read = readResultsFile(item.file, io);
    const g = read.status === "ok" ? pick(quizzes, read.read.results.quizHash) : first;
    const got = read.status === "ok" ? checkAttempt(item.file, read.read, g.quiz, g.hash, g.file) : read;
    if (got.status !== "ok") {
      emit(got);
      return got.status === "error" ? EXIT.usage : EXIT.problems;
    }
    // `--grades` is checked as `quiz grade --grades` checks it (exit 1, nothing served): the form is pre-filled from it
    let given: AppliedGrades | null = null;
    if (gradesFile) {
      given = applyGrades(g.quiz, got.attempt, got.read.json, gradesFile);
      if (given.problems.length > 0) {
        emit({ status: "problems", file: item.file, message: "invalid grades", problems: given.problems });
        return EXIT.problems;
      }
    }
    const { runGradeWeb } = await import("./grade-web");
    return runGradeWeb(
      {
        results: item.file,
        quiz: g.quiz,
        hash: g.hash,
        assets: g.assets,
        sheets: g.sheets,
        quizFile: g.file,
        grades: given === null || opts.grades === null ? null : { path: resolve(io.cwd, opts.grades), applied: given },
        ...got,
      },
      opts,
      io,
    );
  }

  let exit: ExitCode = EXIT.done;
  let ok = 0;
  let failed = 0;
  const progress = !opts.json && !opts.plain && io.tty && units.length > 1;
  let n = 0;
  // one after another, in the order given (COMMANDS.md, "Several files"): an unusable input is a failure in its place
  for (const unit of units) {
    if (unit.kind === "failed") {
      emit(unit.result);
      failed++;
      exit = worst(exit, EXIT.usage);
      continue;
    }
    const shown = unit.kind === "paper" ? unit.label : unit.file;
    n++;
    if (progress) io.errRaw(`\r[${n}/${units.length}] ${shown}`);
    const result = await gradeOne(unit, quizzes, gradesFile, opts, several, io);
    if (progress) io.errRaw("\r\u001b[K");
    emit(result);
    if (result.status === "written") ok++;
    else {
      failed++;
      exit = worst(exit, result.status === "error" ? EXIT.usage : EXIT.problems);
    }
  }
  if (several) {
    if (opts.json) io.out(JSON.stringify({ status: "done", ok, failed }));
    else io.out(`${ok} done, ${failed} failed`);
  }
  return exit;
}
