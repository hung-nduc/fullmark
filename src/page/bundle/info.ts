import { bundleCatalog } from "../catalog";
import { answeringMap } from "../map";
import { messagesFor, type PageMessages } from "../questions/shared";
import type { RingOf } from "../Ring";
import { limitOf, num, percentOf } from "../results";
import { attemptCounts } from "../status";
import { clockText, type QuizState, type Store } from "../store";
import { autoGraded, opens, waits } from "./logic";

/** What the home's rows and the paper list show of a paper. */
export type PaperInfo = RingOf & {
  state: QuizState;
  id: string;
  /** 1-based */
  n: number;
  phase: "start" | "answering" | "submitted";
  /** what its state reads: "Submitted · 85%", "6 of 15 answered · 12:40 left", "Not started", or what opens it */
  text: string;
  /**
   * a one-part attempt newer than the paper's last whole submit (step 10, G15), or the paper's only attempt (G18, the
   * first line then reads "Not started"): its score on a second line, "Part 2 · 60%"; null otherwise. The first line is the paper's last whole submit, so the row never contradicts the overall card.
   */
  part: string | null;
  /** a locked paper: what opens it */
  why: string;
  /** answered so far, over the plan (the rapid view's committed questions only) */
  counts: { answered: number; total: number };
  /**
   * a submitted paper's score is shown in the pass colour (G33): it reaches the paper's `pass_mark` or, under `level`,
   * the share that opens the next paper
   */
  pass: boolean;
};

/** The papers of a bundle page, in order, each with its state ("Bundle home", "Moving between papers"). */
export function papersOf(store: Store): PaperInfo[] {
  // the practice across the course, while it runs, is not a paper
  const states = [...store.quizzes.values()].filter((s) => s.own === undefined);
  const unlock = store.bundle?.unlock;
  return states.map((state, i) => {
    const page = state.page;
    const t: PageMessages = messagesFor(page);
    const b = bundleCatalog(page.uiLang);
    const attempt = state.attempt.value;
    const phase = attempt.phase;
    const locked = !store.unlocked(page.id);
    const prev = states[i - 1]?.page;
    const why =
      locked && prev !== undefined
        ? (typeof unlock === "number" && autoGraded(prev)
            ? b.opensAt(num(unlock, page.uiLang), prev.title)
            : b.opensWhen(prev.title)) + (typeof unlock === "number" && waits(prev) ? ` · ${b.pendingOut}` : "")
        : "";
    const limit = limitOf(page, attempt);
    // the paper's result is its last whole submit (the whole paper or its bank draw); a one-part attempt newer than it
    // adds its own score on a second line, and a Retry missed adds nothing (G12, G15, G23)
    const whole = (a: { plan: { source: string } }): boolean => a.plan.source === "full" || a.plan.source === "bank";
    const hasWhole = phase === "submitted" && (store.record.value[page.id] !== undefined || whole(attempt));
    const graded = hasWhole ? (store.result(page.id)?.graded ?? null) : null;
    const total = graded?.total;
    const percent = total === undefined ? null : percentOf(total.earned, total.points);
    const own = phase === "submitted" && !whole(attempt) ? state.graded.value : null;
    const partSection = attempt.plan.source === "section" ? attempt.plan.section : undefined;
    const partN = page.sections.filter((sec) => sec.title !== null).findIndex((sec) => sec.id === partSection) + 1;
    const partText =
      own !== null && partSection !== undefined && partN > 0
        ? b.partScore(
            partN,
            ((q) => (q === null ? "–" : num(q, page.uiLang)))(percentOf(own.total.earned, own.total.points)),
          )
        : null;
    // a paper whose only attempt is one part has no whole submit yet: it reads "Not started" over the part's score, and
    // its ring is the one of a paper not started until a whole submit exists (step 10, G18)
    const partOnly = phase === "submitted" && graded === null && partText !== null;
    const pass =
      graded !== null &&
      ((page.passMark !== undefined && percent !== null && percent >= page.passMark) ||
        (store.bundle?.mode === "level" && typeof unlock === "number" && opens(unlock, graded.questions)));
    const counts = attemptCounts(
      attempt,
      page.view === "rapid" && phase === "answering" ? state.moved.value : undefined,
    );
    return {
      state,
      id: page.id,
      n: i + 1,
      phase,
      locked,
      done: phase === "submitted" && !partOnly,
      parts: answeringMap(page, attempt, null).map((p) => ({
        n: p.cells.length,
        got: partOnly ? 0 : phase === "submitted" ? p.cells.length : p.cells.filter((c) => c.answered).length,
      })),
      why,
      pass,
      part: partOnly || (graded !== null && !whole(attempt)) ? partText : null,
      counts,
      text: locked
        ? why
        : phase === "submitted"
          ? graded !== null
            ? b.submitted(percent === null ? "–" : num(percent, page.uiLang))
            : b.notStarted
          : phase === "answering"
            ? [
                t.answeredOf(counts.answered, counts.total),
                // a paper of the `exam` sitting runs on the sitting's clock, which the banner shows
                ...(store.inSitting(page.id)
                  ? [b.onSittingClock]
                  : limit === undefined
                    ? []
                    : [t.timeLeftCompact(clockText(limit - state.elapsed.value))]),
              ].join(" · ")
            : b.notStarted,
    };
  });
}
