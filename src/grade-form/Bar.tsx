import { useEffect, useRef } from "preact/hooks";
import { AppearanceButton, AppearanceMenu, type LookStore } from "../page/Appearance";
import { watchDock } from "../page/dock";
import { Icon } from "../page/icons";
import { dayOf } from "../page/replay";
import { num } from "../page/results";
import { Sparkle } from "./icons";
import { gradersOf, type PageT } from "./shared";
import type { GradeState } from "./state";

export function Bar({ state, store, t }: { state: GradeState; store: LookStore; t: PageT }) {
  const { r, data } = state;
  const lang = data.uiLang;
  const dock = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = dock.current;
    const root = document.documentElement;
    if (!el) return;
    return watchDock(el, root);
  }, []);
  const at = dayOf(data.attemptAt);
  const date = at === null ? null : t.gradedOn(at.day, t.monthsShort[at.month - 1] ?? "", at.year);
  const totals = state.totals.value;
  const pre = state.prefilled.value;
  const done = state.saved.value !== null;
  const pct = totals.score.points > 0 ? Math.round((100 * totals.score.earned) / totals.score.points) : 0;
  const phone = state.phone.value;
  const here = state.all.find((q) => q.id === state.current.value);
  return (
    <header class="fm-dock" data-dock data-phone={phone ? "true" : undefined} ref={dock}>
      <div class="fm-topbar">
        {phone ? (
          <div class="fm-phone-head">
            <h1 class="fm-title">{r.phoneTitle(data.title)}</h1>
            <span class="fm-phone-line" data-compact>
              {r.gradedOf(totals.graded, data.items.length)}
              {here === undefined ? "" : ` · ${r.qn(here.number)}`}
            </span>
          </div>
        ) : (
          <h1 class="fm-title">
            <span class="fm-review-label">{r.label}</span> {data.title}
            {date === null ? null : <span class="fm-grade-attempt"> {r.attemptOf(date)}</span>}
          </h1>
        )}
        <div class="fm-topbar-actions">
          <button
            type="button"
            class={phone ? "fm-button fm-icon-button fm-side-button" : "fm-button fm-side-button"}
            data-action="sidebar"
            aria-expanded={state.sidebar.value}
            aria-keyshortcuts="Q"
            aria-label={phone ? r.questions : undefined}
            title={r.sideTitle}
            onClick={() => {
              state.sidebar.value = !state.sidebar.value;
            }}
          >
            <Icon name="panel" size={18} />
            {phone ? null : r.questions}
          </button>
          {store.look.locked && !phone ? null : <AppearanceButton t={t} store={store} />}
          {phone ? null : (
            <button
              type="button"
              class="fm-button fm-primary"
              data-action="finish"
              disabled={done}
              onClick={state.openFinish}
            >
              {r.finish}
            </button>
          )}
        </div>
      </div>
      {phone ? null : (
        <ul class="fm-status" aria-label={t.statusLabel}>
          <li class="fm-status-seg" data-seg="graded">
            {r.gradedOf(totals.graded, data.items.length)}
          </li>
          <li class="fm-status-seg" data-seg="given">
            {r.given(num(totals.given.earned, lang), num(totals.given.points, lang))}
          </li>
          <li class="fm-status-seg" data-seg="score">
            {r.scoreSoFar(num(totals.score.earned, lang), num(totals.score.points, lang), pct)}
          </li>
          {pre.total === 0 ? null : (
            // where the grades came from, once, for the whole sitting: the pill's tooltip lists the graders
            <li class="fm-status-pill" data-seg="prefilled" title={r.preFilledFrom(gradersOf(state))}>
              <Sparkle size={15} />
              <span>{r.preFilled(pre.asGiven, pre.adjusted)}</span>
            </li>
          )}
        </ul>
      )}
      {store.look.locked && !phone ? null : <AppearanceMenu t={t} store={store} />}
    </header>
  );
}
