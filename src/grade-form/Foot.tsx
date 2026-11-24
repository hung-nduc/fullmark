import { Icon } from "../page/icons";
import { num } from "../page/results";
import { CheckIcon } from "./icons";
import { graderNames, joinNames } from "./shared";
import type { GradeState } from "./state";

export function SavedCard({ state }: { state: GradeState }) {
  const { r, data } = state;
  const s = state.saved.value;
  if (s === null) return null;
  const n = (x: number) => num(x, data.uiLang);
  const pct = s.points > 0 ? Math.round((100 * s.earned) / s.points) : 0;
  return (
    <section class="fm-question fm-grade-saved" role="status" data-grade-saved>
      <h2 class="fm-grade-saved-title">
        <CheckIcon size={22} /> {r.saved}
      </h2>
      <p class="fm-grade-saved-score">{r.doneScore(n(s.earned), n(s.points), pct)}</p>
      <p>{r.doneGraded(s.graded, s.name, s.pending.map((i) => r.qn(i.number)).join(", "))}</p>
      {graderNames(data).length === 0 ? null : <p>{r.reviewing(joinNames(r, graderNames(data)))}</p>}
      {s.unfiled !== null ? (
        <p data-grade-unfiled>{r.unfiled(s.unfiled)}</p>
      ) : (
        <ul class="fm-grade-files">
          <li>
            <code>{data.files.grades}</code> {r.gradesFile}
          </li>
          <li>
            <code>{data.files.report}</code> {r.reportFile}
          </li>
        </ul>
      )}
      <p class="fm-grade-dialog-note">{r.closed}</p>
    </section>
  );
}

/** On a phone: ← Previous, Finish and Next → docked at the foot of the screen (RubricPhone's foot bar, G79). */
export function Footbar({ state, covered }: { state: GradeState; covered: boolean }) {
  const { r } = state;
  const idx = state.all.findIndex((q) => q.id === state.current.value);
  const prev = state.all[idx - 1];
  const next = state.all[idx + 1];
  const go = (id: string | undefined): void => {
    if (id !== undefined) state.current.value = id;
  };
  return (
    <div class="fm-footbar" data-footbar data-covered={covered ? "true" : undefined}>
      <button
        type="button"
        class="fm-button fm-icon-button"
        data-action="prev"
        aria-label={r.prevName}
        title={r.prevName}
        disabled={prev === undefined}
        onClick={() => go(prev?.id)}
      >
        <Icon name="back" size={18} />
      </button>
      <button type="button" class="fm-button fm-primary" data-action="finish" onClick={state.openFinish}>
        {r.finish}
      </button>
      <button
        type="button"
        class="fm-button fm-icon-button"
        data-action="next"
        aria-label={r.nextName}
        title={r.nextName}
        disabled={next === undefined}
        onClick={() => go(next?.id)}
      >
        <span class="fm-flip">
          <Icon name="back" size={18} />
        </span>
      </button>
    </div>
  );
}
