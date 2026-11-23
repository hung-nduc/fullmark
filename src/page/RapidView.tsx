import { useEffect, useLayoutEffect } from "preact/hooks";
import type { PageQuestion } from "./data";
import { currentOf } from "./map";
import { type Api, QuestionCard } from "./questions/Card";
import { Html, messagesFor, type PageMessages } from "./questions/shared";
import { checkable, firstControl, numberTarget, plainText, rapidKey } from "./rapid";
import type { QuizState, Store } from "./store";

/** A passage that scrolls in its box takes the keyboard's Tab, so it can be read without a pointer (as a sheet's panel). */
const reachable = (el: HTMLElement | null): void => {
  if (el !== null) el.tabIndex = 0;
};

/**
 * The rapid view (`view: rapid`; TECHNICAL_DESIGN.md, section 8, "Rapid view"; the boards Rapid, RapidInstant and
 * RapidPhone): the one question on screen, built from the same card and the same reducer as the normal page. Answering
 * is by pointer (pick, then Next) or by keyboard (`1` to `9` pick, Enter commits); Skip leaves the question unanswered.
 *
 * For a screen reader the new question is announced through the dock's polite live region ("Question 4 of 20: ..."),
 * and the focus goes to the question's first control. The focus cannot go to the heading instead: the learner is meant
 * to answer from the keyboard at once (Enter, a number key), and a focus on a heading would need a Tab first. A live
 * region says what the focus on a control does not: which question this is and what it asks, without moving the focus.
 */
export function RapidView({ state, api, store }: { state: QuizState; api: Api; store: Store }) {
  const { page } = state;
  const t = messagesFor(page);
  const attempt = state.attempt.value;
  const plan = attempt.plan.questions;
  const id = currentOf(plan, state.current.value);
  const owner = id === null ? undefined : page.sections.find((s) => s.questions.some((q) => q.id === id));
  const question = owner?.questions.find((q) => q.id === id);

  // the keys: read fresh at each press, so one listener lasts as long as the view
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (document.querySelector("dialog[open]") !== null) return;
      const target = event.target instanceof Element ? event.target : null;
      // reading the sheets in the sidebar: its keys are its own
      if (target?.closest(".fm-side") != null) return;
      const key = rapidKey(event as unknown as Parameters<typeof rapidKey>[0]);
      if (key === null) return;
      const now = state.attempt.value;
      if (now.phase !== "answering") return;
      const openId = currentOf(now.plan.questions, state.current.value);
      const q = page.sections.flatMap((s) => s.questions).find((x) => x.id === openId);
      if (q === undefined) return;
      if (key.kind === "number") {
        const control = numberTarget(q, `${page.id}/${q.id}`, now.plan.optionOrder?.[q.id], key.n);
        const el = control === null ? null : document.getElementById(control);
        if (el instanceof HTMLInputElement && !el.disabled) {
          event.preventDefault();
          el.click();
        }
        return;
      }
      event.preventDefault();
      store.advance(page.id);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [state, page, store]);

  // a new question: from the top, the focus on its first control, and the screen readers told what it is
  useLayoutEffect(() => {
    if (id === null) return;
    window.scrollTo(0, 0);
    const card = document.getElementById(`${page.id}/${id}`);
    if (card === null) return;
    firstControl(card)?.focus({ preventScroll: true });
    const prompt = document.getElementById(`${page.id}/${id}/prompt`);
    const number = plan.indexOf(id) + 1;
    state.said.value = t.rapidSaid(number, plan.length, prompt === null ? "" : plainText(prompt));
  }, [id]);

  const checked = id !== null && attempt.state.checked.includes(id);
  // after a check the answer is locked: the focus moves to Next (scrolled into view, below a long explanation), so a
  // second Enter (the button's own) moves on
  useLayoutEffect(() => {
    if (checked) document.querySelector<HTMLElement>("[data-action=rapid-next]")?.focus();
  }, [checked]);

  if (id === null || owner === undefined || question === undefined) return null;
  const number = plan.indexOf(id) + 1;
  const last = number === plan.length;
  const answered = attempt.state.answers[id] != null;
  const willCheck = checkable(page, question) && !checked;
  const label = willCheck ? t.check : last ? t.rapidFinish : checked ? t.rapidNextQuestion : t.rapidNext;
  const foot = (
    <div class="fm-rapid-foot">
      {checked ? (
        <span />
      ) : (
        <button type="button" class="fm-rapid-skip" data-action="rapid-skip" onClick={() => store.skip(page.id)}>
          {t.rapidSkip}
        </button>
      )}
      <button
        type="button"
        class="fm-button fm-primary fm-rapid-next"
        data-action="rapid-next"
        aria-keyshortcuts="Enter"
        disabled={!answered}
        onClick={() => store.advance(page.id)}
      >
        {label}
        <span class="fm-kbd" aria-hidden="true">
          Enter
        </span>
      </button>
    </div>
  );
  return (
    <section class="fm-rapid" data-rapid aria-label={page.title}>
      {owner.title !== null || owner.introHtml !== "" || owner.passageHtml !== undefined ? (
        <div class="fm-rapid-section">
          {owner.title !== null ? <span class="fm-rapid-part">{owner.title}</span> : null}
          {owner.introHtml !== "" ? <Html html={owner.introHtml} class="fm-intro" /> : null}
          {owner.passageHtml !== undefined ? (
            <section class="fm-rapid-passage" aria-label={t.rapidPassage} ref={reachable}>
              <Html html={owner.passageHtml} class="fm-passage" />
            </section>
          ) : null}
        </div>
      ) : null}
      <QuestionCard
        key={id}
        state={state}
        api={api}
        question={question}
        number={number}
        current={false}
        changed={store.changed.has(id)}
        rapid={{ total: plan.length, foot }}
      />
      {store.screen.phone.value ? null : <Keys t={t} question={question} checked={checked} willCheck={willCheck} />}
    </section>
  );
}

/** The line of keys under the card (the board's): what the number keys and Enter do for this question. */
function Keys({
  t,
  question,
  checked,
  willCheck,
}: {
  t: PageMessages;
  question: PageQuestion;
  checked: boolean;
  willCheck: boolean;
}) {
  const choices =
    question.type === "truefalse"
      ? 2
      : question.type === "single" || question.type === "multi"
        ? question.choices.length
        : 0;
  const text =
    checked && !willCheck
      ? t.rapidKeysChecked
      : choices > 0
        ? t.rapidKeysChoice(Math.min(9, choices), question.type === "multi", willCheck ? "checks" : "moves on")
        : t.rapidKeysText;
  return <p class="fm-rapid-keys">{text}</p>;
}
