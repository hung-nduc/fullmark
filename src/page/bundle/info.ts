import { answeringMap } from "../map";
import { messagesFor, type PageMessages } from "../questions/shared";
import type { RingOf } from "../Ring";
import { limitOf, num, percentOf } from "../results";
import { attemptCounts } from "../status";
import { clockText, type QuizState, type Store } from "../store";
import { autoGraded, waits } from "./logic";

/** What the home's rows and the paper list show of a paper. */
export type PaperInfo = RingOf & {
  state: QuizState;
  id: string;
  /** 1-based */
  n: number;
  phase: "start" | "answering" | "submitted";
  /** what its state reads: "Submitted · 85%", "6 of 15 answered · 12:40 left", "Not started", or what opens it */
  text: string;
  /** a locked paper: what opens it */
  why: string;
};

/** The papers of a bundle page, in order, each with its state ("Bundle home", "Moving between papers"). */
export function papersOf(store: Store): PaperInfo[] {
  const states = [...store.quizzes.values()];
  const unlock = store.bundle?.unlock;
  return states.map((state, i) => {
    const page = state.page;
    const t: PageMessages = messagesFor(page);
    const b = t.bundle;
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
    const total = state.graded.value?.total;
    const percent = total === undefined ? null : percentOf(total.earned, total.points);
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
      done: phase === "submitted",
      parts: answeringMap(page, attempt, null).map((p) => ({
        n: p.cells.length,
        got: phase === "submitted" ? p.cells.length : p.cells.filter((c) => c.answered).length,
      })),
      why,
      text: locked
        ? why
        : phase === "submitted"
          ? b.submitted(percent === null ? "–" : num(percent, page.uiLang))
          : phase === "answering"
            ? [
                t.answeredOf(counts.answered, counts.total),
                ...(limit === undefined ? [] : [t.timeLeftCompact(clockText(limit - state.elapsed.value))]),
              ].join(" · ")
            : b.notStarted,
    };
  });
}
