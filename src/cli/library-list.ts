import { type IndexQuiz, isPublished } from "../library/index-file";
import { EXIT, type ExitCode } from "./exit-codes";
import { type LibraryIo, libraryFail, machineOf, nowOf, openLibrary, painterFor } from "./library-common";
import { readHistory } from "./library-history";
import { applyQuery, parseQuery } from "./library-query";
import { listRow, percentText, shortDay } from "./library-row";
import { shownPath } from "./paths";
import { plural, renderTable } from "./table";

export type LibraryListOptions = {
  json: boolean;
  plain: boolean;
  /** the filters: `field:value`, `-field:value`, or a word of the name or title (COMMANDS.md, "Filters") */
  terms?: string[];
  /** `--sort FIELD`, `-FIELD` for descending */
  sort?: string | null;
  /** `--names`: one name per line and nothing else */
  names?: boolean;
};

const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * `quiz library list [TERM...] [--sort FIELD] [--names] [--plain] [--json]` (COMMANDS.md): every quiz with its versions,
 * attempts, last score, and a note when its source has changed, the terms keeping the quizzes that match them. It
 * reads only; the numbers come from `library-history.ts`.
 */
export function runLibraryList(opts: LibraryListOptions, io: LibraryIo): ExitCode {
  const terms = opts.terms ?? [];
  const asked = parseQuery(terms, opts.sort ?? null);
  if (!asked.ok) return libraryFail(io, opts.json, asked.message, { fix: asked.fix });
  if (opts.names === true && opts.json) {
    return libraryFail(io, true, "--names and --json cannot be used together", {
      fix: "use --names for names alone, or --json for the rows",
    });
  }
  const opened = openLibrary(io, opts.json);
  if ("exit" in opened) return opened.exit;
  const { root } = opened.located;
  const now = nowOf(io);
  const quizzes = [...opened.index.quizzes].sort((a, b) => compare(a.name, b.name));
  const histories = quizzes.map((q) => readHistory(root, q));
  const all = quizzes.map((q, i) => listRow(root, q, histories[i]));
  // the terms filter the rows `--json` reports, so every form shows the same quizzes
  const rows = applyQuery(all, asked.query);
  if (opts.json) {
    io.out(JSON.stringify({ quizzes: rows }));
    return EXIT.done;
  }
  if (opts.names === true) {
    for (const r of rows) io.out(r.name);
    return EXIT.done;
  }
  const at = (r: (typeof rows)[number]): number => all.indexOf(r);
  const p = painterFor(io, opts);
  const where = shownPath(root, machineOf(io).cwd);
  const word = (n: number) => (n === 1 ? "1 quiz" : `${n} quizzes`);
  // with terms the header counts the quizzes shown of the whole library, and their attempts (step 10, G16)
  const attempts = rows.reduce((n, r) => n + r.attempts, 0);
  if (all.length === 0) {
    io.out(`${word(0)} · ${where}`);
    io.out(p.dim("next: quiz library register FILE"));
    return EXIT.done;
  }
  const counted = terms.length > 0 ? `${rows.length} of ${all.length} quizzes` : word(all.length);
  io.out(`${counted} · ${plural(attempts, "attempt")} · ${where}`);
  io.out("");
  if (rows.length === 0) {
    io.out(p.dim("no quiz matches"));
    return EXIT.done;
  }
  const table = rows.map((r) => {
    const i = at(r);
    const h = histories[i];
    const last = h?.last ?? null;
    const star = last !== null && last.pending.essay + last.pending.code > 0 ? "*" : "";
    const score = r.score === null ? "–" : p.band(`${percentText(r.score)}${star}`, r.score);
    const notes = [
      r.changed ? p.tag("source changed", "yellow") : null,
      isPublished(quizzes[i] as IndexQuiz) ? p.tag("public", "green") : null,
      r.ungraded ? p.tag(`${h?.ungraded.length ?? 0} ungraded`, "cyan") : null,
      r.flagged > 0 ? p.tag(`${r.flagged} flagged`, "yellow") : null,
    ].filter((x): x is string => x !== null);
    return [
      r.name,
      r.title,
      String(r.versions),
      String(r.attempts),
      score,
      r.best === null ? "–" : p.band(percentText(r.best), r.best),
      r.taken === null ? "never" : shortDay(r.taken, now),
      notes.join(" · "),
    ];
  });
  for (const line of renderTable(
    p,
    ["NAME", "TITLE", "VERSIONS", "ATTEMPTS", "LAST", "BEST", "TAKEN", "NOTES"],
    table,
    ["left", "left", "right", "right", "right", "right", "left", "left"],
  ))
    io.out(line);
  return EXIT.done;
}
