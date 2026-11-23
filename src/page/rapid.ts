import type { Attempt } from "../core/attempt";
import type { PageQuestion, PageQuiz } from "./data";

/**
 * The rapid view (`view: rapid`, TECHNICAL_DESIGN.md, section 8, "Rapid view"): what is pure about it, apart from the
 * components. It adds no state to the `Attempt`: the open question is the store's `current`, and an answered question
 * is one with an answer (or, under `feedback: instant`, one that was checked).
 */

/** The page is the rapid view and is being answered (the results, review and replay are the normal page). */
export const isRapid = (page: Pick<PageQuiz, "view">, phase: Attempt["phase"]): boolean =>
  page.view === "rapid" && phase === "answering";

/** Whether a question has a Check (`feedback: instant`): auto-graded and scored, as the Check button's rule on the card. */
export const checkable = (page: Pick<PageQuiz, "feedback">, question: PageQuestion): boolean =>
  page.feedback === "instant" && question.graded && question.type !== "essay" && question.type !== "code";

/**
 * The first question of the plan still to be answered, for Continue and a fresh start: one with no answer; under
 * `feedback: instant`, also one answered but not yet checked (the answer stays in its controls). A skipped question has
 * no answer, so it comes round again after a reload: the attempt holds no record of a skip.
 */
export function firstOpen(
  page: PageQuiz,
  attempt: Pick<Attempt, "plan" | "state">,
  find: (id: string) => PageQuestion | undefined,
): string | null {
  const { plan, state } = attempt;
  const open = plan.questions.find((id) => {
    if (state.answers[id] == null) return true;
    const question = find(id);
    return question !== undefined && checkable(page, question) && !state.checked.includes(id);
  });
  return open ?? plan.questions.at(-1) ?? null;
}

/** A key of the rapid view, once the page has decided whether it is for it. */
export type RapidKey = { kind: "number"; n: number } | { kind: "enter" };

type KeyEvent = {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  repeat?: boolean;
  isComposing?: boolean;
  keyCode?: number;
  target: { tagName?: string; type?: string; isContentEditable?: boolean } | null;
};

const NOT_TEXT = new Set(["checkbox", "radio", "button", "submit", "reset", "image", "file", "color", "range"]);

/** A text field, a `select` or a `contenteditable`: only Enter acts there. */
function typingIn(target: KeyEvent["target"]): boolean {
  if (target === null) return false;
  if (target.isContentEditable === true) return true;
  const tag = target.tagName?.toUpperCase();
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  return tag === "INPUT" && !NOT_TEXT.has((target.type ?? "text").toLowerCase());
}

/**
 * What a key means in the rapid view, or null when the page leaves it alone. `1` to `9` pick a choice and never commit;
 * Enter commits. Neither acts with a modifier held, while an input method is composing (Telex ends a word with Enter),
 * or on auto-repeat (a held Enter must not rush through the questions). In a text field only Enter acts; on a button or
 * a link Enter is that control's own (it presses it).
 */
export function rapidKey(event: KeyEvent): RapidKey | null {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  if (event.repeat === true || event.isComposing === true || event.keyCode === 229) return null;
  const typing = typingIn(event.target);
  if (/^[1-9]$/.test(event.key)) return typing ? null : { kind: "number", n: Number(event.key) };
  if (event.key !== "Enter") return null;
  const tag = event.target?.tagName?.toUpperCase();
  if (!typing && (tag === "BUTTON" || tag === "A" || tag === "SUMMARY")) return null;
  return { kind: "enter" };
}

/**
 * The id of the control a number key presses: the nth choice as shown (the plan's `optionOrder` says which source choice
 * stands there), or for a true-false question `1` True and `2` False. Null for a number with no choice, and for the
 * types that have none.
 */
export function numberTarget(
  question: PageQuestion,
  name: string,
  order: readonly number[] | undefined,
  n: number,
): string | null {
  if (question.type === "truefalse") return n === 1 ? `${name}/true` : n === 2 ? `${name}/false` : null;
  if (question.type !== "single" && question.type !== "multi") return null;
  if (n < 1 || n > question.choices.length || n > 9) return null;
  const shown = order && order.length === question.choices.length ? order : question.choices.map((_, i) => i);
  const source = shown[n - 1];
  return source === undefined ? null : `${name}/c${source}`;
}

/** The text a screen reader is told of a new question: its prompt as plain words (KaTeX's visual copy left out). */
export function plainText(root: Element, limit = 400): string {
  const copy = root.cloneNode(true) as Element;
  for (const el of copy.querySelectorAll(".katex-html")) el.remove();
  const text = (copy.textContent ?? "").replace(/\s+/g, " ").trim();
  return text.length > limit ? `${text.slice(0, limit).trimEnd()}…` : text;
}

/** The open question's first control, focused: where the focus returns after a dialog or a bar button. */
export function focusQuestion(): void {
  const card = document.querySelector(".fm-rapid .fm-question");
  if (card !== null) firstControl(card)?.focus();
}

/** The question card's first control, where the focus goes when a question appears: its answer field or first choice. */
export function firstControl(card: Element): HTMLElement | null {
  return (
    card.querySelector<HTMLElement>("input:not([disabled]):not([type=hidden])") ??
    card.querySelector<HTMLElement>("[data-action=rapid-next]")
  );
}
