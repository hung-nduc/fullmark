import type { RefObject } from "preact";
import { AppearanceButton, AppearanceMenu, TextSize } from "./Appearance";
import type { PageMessages } from "./questions/shared";
import { num } from "./results";
import { mixedPoints, quizCount, quizPoints, sectionPoints, wholeTime } from "./start";
import type { QuizState, Store } from "./store";

const minutes = (t: PageMessages, seconds: number): string => t.duration(seconds);

/**
 * The part picker (the whole quiz pinned first, then the titled sections in a list of 5 visible rows). A bundle's home
 * shows it for the chosen paper, its first row named `whole` ("The whole paper").
 */
export function Picker({ t, state, whole = t.wholeQuiz }: { t: PageMessages; state: QuizState; whole?: string }) {
  const page = state.page;
  const parts = page.sections.filter((s) => s.title !== null);
  const chosen = state.part.value;
  const pick = (id: string | null) => {
    state.part.value = id;
  };
  if (parts.length === 0) return null;
  const time = wholeTime(page);
  const wholePoints = quizPoints(page);
  const many = parts.length > 5;
  return (
    <fieldset class="fm-parts">
      <legend>{t.choosePart}</legend>
      <label class="fm-part fm-part-whole" data-checked={chosen === null}>
        <input type="radio" name={`${page.id}/part`} value="" checked={chosen === null} onChange={() => pick(null)} />
        <span class="fm-part-text">
          <span class="fm-part-name">
            <strong>{whole}</strong> <span class="fm-recommend">{t.recommended}</span>
          </span>
          <span class="fm-part-meta">
            {[
              t.partsCount(parts.length),
              t.partQuestions(null, quizCount(page)),
              ...(wholePoints === undefined ? [] : [t.pointsLabel(num(wholePoints, page.uiLang))]),
            ].join(" · ")}
          </span>
        </span>
        {time !== undefined ? <span class="fm-part-time">{t.duration(time)}</span> : null}
      </label>
      <div class="fm-part-head">
        <span>{t.orOnePart}</span>
        {many ? <span>{t.partsScroll(parts.length)}</span> : null}
      </div>
      <div class={many ? "fm-part-scroll fm-part-scroll-many" : "fm-part-scroll"}>
        <div class="fm-part-list">
          {parts.map((s, i) => (
            <label class="fm-part" key={s.id} data-checked={chosen === s.id}>
              <input
                type="radio"
                name={`${page.id}/part`}
                value={s.id}
                checked={chosen === s.id}
                onChange={() => pick(s.id)}
              />
              <span class="fm-part-text">
                <strong>{t.partTitle(i + 1, s.title ?? "")}</strong>
                <span class="fm-part-meta">
                  {[
                    t.partQuestions(s.pick ?? null, s.questions.length),
                    ...(mixedPoints(s) ? [] : [t.pointsLabel(num(sectionPoints(s), page.uiLang))]),
                  ].join(" · ")}
                </span>
              </span>
              {s.time !== undefined ? <span class="fm-part-time">{t.suggestedTime(minutes(t, s.time))}</span> : null}
            </label>
          ))}
        </div>
      </div>
    </fieldset>
  );
}

/** Start over asks first: it discards the answers given so far (the resume banner's, and a bundle's home's). */
export function Over({
  t,
  id,
  box,
  onYes,
}: {
  t: PageMessages;
  id: string;
  box: RefObject<HTMLDialogElement | null>;
  onYes(): void;
}) {
  return (
    <dialog ref={box} class="fm-dialog" aria-labelledby={`${id}/over-title`}>
      <h2 id={`${id}/over-title`}>{t.startOverQuestion}</h2>
      <p>{t.startOverBody}</p>
      <div class="fm-dialog-actions">
        <button
          type="button"
          class="fm-button fm-primary"
          data-action="confirm-start-over"
          onClick={() => {
            box.current?.close();
            onYes();
          }}
        >
          {t.startOver}
        </button>
        <button type="button" class="fm-button" data-action="cancel" onClick={() => box.current?.close()}>
          {t.cancel}
        </button>
      </div>
    </dialog>
  );
}

/**
 * The start screen's bar (the Start board's `<header>`): the version on the left, A− / A+ and Appearance on the right.
 * The same controls and menu as the docked top bar, on the same look. Under `look: locked` there is no Appearance
 * and no menu; A− / A+ stay. It scrolls with the page: it is not docked. The board's "Practice quiz" is not carried
 * by the page, so the line holds only the version (on a bundle's home, the bundle's hash).
 */
export function StartBar({ t, hash, store }: { t: PageMessages; hash: string; store: Store }) {
  return (
    <div class="fm-startbar-wrap">
      <div class="fm-startbar" data-startbar>
        <span class="fm-startbar-line">
          {t.replayVersion} <code>{hash.slice(0, 4)}</code>
        </span>
        <div class="fm-startbar-actions">
          <TextSize t={t} store={store} />
          {store.look.locked ? null : <AppearanceButton t={t} store={store} labelled />}
        </div>
      </div>
      {store.look.locked ? null : <AppearanceMenu t={t} store={store} size={false} />}
    </div>
  );
}
