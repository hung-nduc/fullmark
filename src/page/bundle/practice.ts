import type { Answer, Attempt, Plan } from "../../core/attempt";
import type { Graded, GradedQuestion } from "../../core/grade";
import type { KeyBlob, PageQuiz, PageSection } from "../data";
import { messagesFor } from "../questions/shared";
import { missedIds } from "../results";
import type { Own } from "../seam";
import type { QuizState, Store } from "../store";
import { PRACTICE } from "./logic";

/**
 * Retry missed across a course (TECHNICAL_DESIGN.md, section 8, "Retry missed across a course"; step 11, G8 to G13):
 * which questions it offers, and the practice itself, a quiz the store holds beside the papers while it runs. Its
 * questions keep their papers: a question's id in the practice is its paper's id, `/`, its own (a quiz id never holds a
 * `/`), so two papers' questions of one id stay apart.
 */
export const practiceId = (paper: string, question: string): string => `${paper}/${question}`;

/** The paper a practice question belongs to, and its id in that paper. */
const owner = (id: string): [string, string] => {
  const at = id.indexOf("/");
  return [id.slice(0, at), id.slice(at + 1)];
};

/** A paper's result as its card on the finished course shows it: its last whole submit in the sitting, graded. */
export type PaperResult = { id: string; result: { attempt: Attempt; graded: Graded } | null };

/**
 * Which questions (G9, G13): for each paper in the course's order, from its last whole submit in the sitting, the
 * questions not fully right (wrong, partly right, unanswered) as a single paper's Retry missed picks them, in the order
 * that submit showed them. An essay or code question graded below full marks is in; one still waiting for a grade is
 * out, and listed in `pending` so that its square can say why. Ids are the practice's (`<paper>/<question>`).
 */
export function missedAcross(papers: readonly PaperResult[]): { missed: string[]; pending: string[] } {
  const missed: string[] = [];
  const pending: string[] = [];
  for (const { id, result } of papers) {
    if (result === null) continue;
    for (const q of missedIds(result.graded)) missed.push(practiceId(id, q));
    for (const q of result.graded.questions) if (q.status === "pending") pending.push(practiceId(id, q.id));
  }
  return { missed, pending };
}

/** The papers of a bundle page, in the course's order: every quiz the store holds but the practice. */
export const papersIn = (store: Store): QuizState[] => [...store.quizzes.values()].filter((s) => s.own === undefined);

/** The results of the papers, in the course's order, as their cards show them. */
export const resultsOf = (store: Store): PaperResult[] =>
  papersIn(store).map((s) => ({ id: s.page.id, result: store.result(s.page.id) }));

/** Two decimals at most, as the grader rounds its tallies. */
const round2 = (n: number): number => Math.round(n * 100) / 100;

/** A tally of graded questions, as `core/grade` makes one (an answer waiting for a grade never occurs here). */
function tally(list: readonly GradedQuestion[]): Graded["total"] {
  let earned = 0;
  let points = 0;
  for (const q of list) {
    if (q.points <= 0) continue;
    points += q.points;
    earned += q.earned ?? 0;
  }
  return {
    questions: list.length,
    answered: list.filter((q) => q.status !== "unanswered").length,
    earned: round2(earned),
    points: round2(points),
    pending: 0,
  };
}

/**
 * The practice (G8, G11): a page holding every question of every paper, the papers' sections in the course's order
 * (each keeps its intro and passage, its title naming its paper), with the papers' keys as one; its plan picks the
 * questions. Each question is graded by its paper's grader and planned by its paper's rules (`Store.gradeOf`,
 * `Store.replan`); its card says "Paper 2 · 5", its number in its paper's last whole submit. Untimed, with no `pick`,
 * and the papers are the parts of its results card. An essay or code question is never graded again: it shows its
 * sample answer and is not scored.
 */
export function practiceOf(store: Store): { page: PageQuiz; own: Own } {
  const papers = papersIn(store);
  const first = (papers[0] as QuizState).page;
  const b = messagesFor(first).bundle;
  const sections: PageSection[] = [];
  const firstKey = store.key(first.id);
  const key: KeyBlob = {
    quiz: { ...firstKey.quiz, sections: [] },
    explanations: {},
    samples: {},
    dataOrder: {},
  };
  papers.forEach((s, i) => {
    const page = s.page;
    const id = page.id;
    const shown = store.result(id)?.attempt.plan.questions ?? [];
    for (const { pick: _pick, time: _time, ...section } of page.sections) {
      sections.push({
        ...section,
        id: practiceId(id, section.id),
        title: b.paperTitle(i + 1, section.title ?? page.title),
        questions: section.questions.map((q) => ({
          ...q,
          id: practiceId(id, q.id),
          label: b.paperTitle(i + 1, String(shown.indexOf(q.id) + 1)),
        })),
      });
    }
    const own = store.key(id);
    for (const section of own.quiz.sections) {
      key.quiz.sections.push({
        ...section,
        id: practiceId(id, section.id),
        questions: section.questions.map((q) => ({ ...q, id: practiceId(id, q.id) })),
      });
    }
    for (const field of ["explanations", "samples", "dataOrder"] as const) {
      for (const [q, value] of Object.entries(own[field])) {
        (key[field] as Record<string, unknown>)[practiceId(id, q)] = value;
      }
    }
  });
  /** the questions of `ids` that are this paper's, by their ids in it */
  const mine = (paper: string, ids: readonly string[]): string[] =>
    ids.flatMap((q) => {
      const [p, own] = owner(q);
      return p === paper ? [own] : [];
    });
  const own: Own = {
    key,
    grade(attempt) {
      const questions: GradedQuestion[] = [];
      const parts: Graded["sections"] = [];
      papers.forEach((s, i) => {
        const paper = s.page.id;
        const ids = mine(paper, attempt.plan.questions);
        if (ids.length === 0) return;
        const answers: Record<string, Answer | null> = {};
        for (const q of ids) answers[q] = attempt.state.answers[practiceId(paper, q)] ?? null;
        const graded = store.gradeOf(paper, {
          ...attempt,
          plan: { ...attempt.plan, questions: ids },
          state: { ...attempt.state, answers },
        });
        const list = graded.questions.map(
          (q): GradedQuestion => ({
            ...q,
            id: practiceId(paper, q.id),
            section: paper,
            // an essay or code answer is never graded again (G13): it is not scored, and shows its sample answer
            ...(q.type === "essay" || q.type === "code"
              ? { points: 0, earned: null, status: q.status === "unanswered" ? "unanswered" : "ungraded" }
              : {}),
          }),
        );
        questions.push(...list);
        parts.push({ id: paper, title: b.paperTitle(i + 1, s.page.title), ...tally(list) });
      });
      return {
        questions,
        unknown: [],
        total: tally(questions),
        sections: parts,
        tags: [],
        survey: false,
        pass: { mark: null, passed: null },
      };
    },
    plan(questions, seed) {
      const plan: Plan = { source: "retry", questions: [], seed };
      const order: Record<string, number[]> = {};
      for (const s of papers) {
        const paper = s.page.id;
        const ids = mine(paper, questions);
        if (ids.length === 0) continue;
        const drawn = store.replan(paper, ids, seed);
        plan.questions.push(...drawn.questions.map((q) => practiceId(paper, q)));
        for (const [q, o] of Object.entries(drawn.optionOrder ?? {})) order[practiceId(paper, q)] = o;
      }
      return Object.keys(order).length > 0 ? { ...plan, optionOrder: order } : plan;
    },
    label(graded) {
      const scored = graded.questions.filter((q) => q.points > 0);
      return b.practiceRight(scored.filter((q) => q.status === "correct").length, scored.length);
    },
  };
  return {
    page: {
      id: PRACTICE,
      hash: store.bundle?.hash ?? first.hash,
      title: b.practice(store.bundle?.title ?? first.title),
      descriptionHtml: null,
      // `feedback: instant` when every paper has it, as a single paper's Retry missed keeps its own
      ...(papers.every((s) => s.page.feedback === "instant") ? { feedback: "instant" as const } : {}),
      uiLang: first.uiLang,
      lang: first.lang,
      sections,
      key: "",
      ...(first.materials === undefined ? {} : { materials: first.materials }),
    },
    own,
  };
}
