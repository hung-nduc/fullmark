import { useLayoutEffect, useRef } from "preact/hooks";
import { bundleCatalog } from "../catalog";
import { jumpTo } from "../mapdom";
import type { PageMessages } from "../questions/shared";
import { limitOf } from "../results";
import { submitSummary } from "../SubmitDialog";
import { clockText, type Store } from "../store";

/** Submit all, where the focus returns when the dialog is cancelled: the paper's bar, else the home's banner. */
const focusSubmitAll = (): void =>
  document
    .querySelector<HTMLElement>(
      ".fm-quiz:not([hidden]) [data-action=submit-all], [data-banner] [data-action=submit-all]",
    )
    ?.focus();

/**
 * The `exam` sitting's Submit dialog ("The exam sitting", G6, G18): the single quiz's dialog, with each paper's answered
 * and flagged counts and "Go to the first", then the sitting's time left. No squares. Only Submit all submits.
 */
export function SittingDialog({ t, store, onClose }: { t: PageMessages; store: Store; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  /** where "Go to the first" is going: the paper and its question; read when the dialog has closed */
  const going = useRef<{ paper: string; question: string } | null>(null);
  useLayoutEffect(() => {
    const el = dialog.current;
    if (el === null) return;
    if (!el.open) el.showModal();
    keep.current?.focus();
    // a click outside the dialog's box (on the backdrop) cancels, as on the single quiz's
    const outside = (event: MouseEvent): void => {
      const box = el.getBoundingClientRect();
      const inside =
        event.clientX >= box.left &&
        event.clientX <= box.right &&
        event.clientY >= box.top &&
        event.clientY <= box.bottom;
      if (event.target === el && !inside) el.close();
    };
    el.addEventListener("click", outside);
    return () => el.removeEventListener("click", outside);
  }, []);
  const states = [...store.quizzes.values()];
  const b = bundleCatalog(states[0]?.page.uiLang);
  const papers = states.filter((s) => s.attempt.value.phase === "answering" && store.inSitting(s.page.id));
  const first = papers[0];
  const limit = first === undefined ? undefined : limitOf(first.page, first.attempt.value);
  // the sitting's clock: one deadline under a time limit, else the papers' times added
  const clock =
    limit === undefined
      ? t.submitUsed(clockText(papers.reduce((n, s) => n + s.elapsed.value, 0)))
      : t.submitLeft(clockText(Math.max(0, limit - (first?.elapsed.value ?? 0))));
  return (
    <dialog
      ref={dialog}
      class="fm-dialog fm-submit-dialog"
      data-submit-dialog="sitting"
      aria-labelledby="fm-sitting-submit-title"
      onClose={() => {
        onClose();
        const target = going.current;
        if (target === null) {
          focusSubmitAll();
          return;
        }
        store.go(target.paper);
        // the paper shows after the next render
        setTimeout(() => jumpTo(store, target.paper, target.question, true), 0);
      }}
    >
      <h2 id="fm-sitting-submit-title">{b.submitAllTitle}</h2>
      <p class="fm-submit-body">{t.submitBody}</p>
      {store.served ? (
        <p class="fm-submit-served" data-served-line>
          {t.submitServed}
        </p>
      ) : null}
      {papers.map((state) => {
        const n = states.indexOf(state) + 1;
        const lines = submitSummary(t, state).filter((line) => line.kind !== "clock");
        return (
          <section key={state.page.id} class="fm-submit-paper" data-paper={state.page.id}>
            <h3 class="fm-cut" title={b.paperTitle(n, state.page.title)}>
              {b.paperTitle(n, state.page.title)}
            </h3>
            <ul class="fm-submit-summary">
              {lines.map((line) => (
                <li key={line.kind} data-line={line.kind}>
                  <span>{line.text}</span>
                  {line.first === undefined ? null : (
                    <button
                      type="button"
                      class="fm-link-button"
                      data-go={line.kind}
                      aria-label={`${t.submitGoFirst}: ${line.text}, ${state.page.title}`}
                      onClick={() => {
                        going.current = { paper: state.page.id, question: line.first ?? "" };
                        dialog.current?.close();
                      }}
                    >
                      {t.submitGoFirst}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <ul class="fm-submit-summary">
        <li data-line="clock">
          <span>{clock}</span>
        </li>
      </ul>
      <div class="fm-dialog-actions fm-submit-actions">
        <button
          type="button"
          class="fm-button"
          data-action="keep-answering"
          ref={keep}
          onClick={() => dialog.current?.close()}
        >
          {t.keepAnswering}
        </button>
        <button
          type="button"
          class="fm-button fm-primary"
          data-action="confirm-submit"
          onClick={() => {
            going.current = null;
            onClose();
            store.submitAll();
          }}
        >
          {b.submitAll}
        </button>
      </div>
    </dialog>
  );
}
