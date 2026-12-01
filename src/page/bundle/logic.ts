import type { GradedQuestion } from "../../core/grade";
import type { PageBundle, PageQuiz } from "../data";

/** A question the page grades itself: not an essay or code answer, which waits for a grader. */
const graded = (q: { type: string; points: number }): boolean =>
  q.points > 0 && q.type !== "essay" && q.type !== "code";

/**
 * Whether a submit opens the next paper under `level` ("Unlocking (`level`)", G9, G26): `done` on any submit; else at
 * least `unlock` percent of the automatically graded points, essay and code answers being left out of both sides. A
 * paper with none opens the next on submit.
 */
export function opens(unlock: PageBundle["unlock"], questions: readonly GradedQuestion[]): boolean {
  let earned = 0;
  let points = 0;
  for (const q of questions) {
    if (!graded(q) || q.status === "ungraded") continue;
    earned += q.earned ?? 0;
    points += q.points;
  }
  return typeof unlock !== "number" || points <= 0 || earned * 100 >= unlock * points;
}

/**
 * Whether the paper at `index` can be opened: always outside `level`, else the first, or one whose paper before it opened
 * it. What is not a paper (-1: the practice across the course) is never locked.
 */
export const isOpen = (
  bundle: PageBundle,
  ids: readonly string[],
  reached: readonly string[],
  index: number,
): boolean => bundle.mode !== "level" || index <= 0 || reached.includes(ids[index - 1] ?? "");

/**
 * The id of the practice across a finished course ("Retry missed across a course"): a quiz of the page's own beside the
 * papers, while it runs. `_` is never in a quiz id (a slug), so it is never a paper's.
 */
export const PRACTICE = "_practice";

/** Whether a paper has a question waiting for a grader once answered (an essay or code question that carries points). */
export const waits = (page: PageQuiz): boolean =>
  page.sections.some((s) => s.questions.some((q) => q.points > 0 && (q.type === "essay" || q.type === "code")));

/** Whether a paper has a point graded by the page itself: without one, `unlock: 80%` opens the next on submit. */
export const autoGraded = (page: PageQuiz): boolean =>
  page.sections.some((s) => s.questions.some((q) => q.graded && graded(q)));

/** The circumference of a ring of radius 10, the map's. */
const RING = 2 * Math.PI * 10;
/** The gap between two arcs of a segmented ring, along the circle. */
const GAP = 2.6;

/**
 * A paper's segmented ring (G8, G21): one arc per part, as long as the part's share of the paper's questions less a
 * small gap, filled by its share answered. `track` and `fill` are `stroke-dasharray` values; `off` the arc's
 * `stroke-dashoffset`, so that the arcs follow one another from the top.
 */
export function arcsOf(parts: readonly { n: number; got: number }[]): { track: string; fill: string; off: string }[] {
  const total = parts.reduce((s, p) => s + p.n, 0) || 1;
  let at = 0;
  return parts.map((p) => {
    const share = (RING * p.n) / total;
    const len = Math.max(0, share - GAP);
    const fill = (len * p.got) / Math.max(1, p.n);
    const arc = {
      track: `${len.toFixed(2)} ${(RING - len).toFixed(2)}`,
      fill: `${fill.toFixed(2)} ${(RING - fill).toFixed(2)}`,
      off: (-(at + GAP / 2)).toFixed(2),
    };
    at += share;
    return arc;
  });
}

/** The fragment of a view (G25): `#<quiz id>` for a paper, none for the course's home. */
export const fragmentOf = (paper: string | null): string => (paper === null ? "" : `#${paper}`);

/** The paper a fragment names, if the page has it; null for the home. */
export function paperOfFragment(hash: string, ids: readonly string[]): string | null {
  let id = hash.replace(/^#/, "");
  try {
    id = decodeURIComponent(id);
  } catch {
    return null;
  }
  return ids.includes(id) ? id : null;
}
