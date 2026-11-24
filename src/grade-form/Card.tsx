import { Html } from "../page/questions/shared";
import { num } from "../page/results";
import { Answer, Sample } from "./Answer";
import { Box } from "./Box";
import type { GradeItem } from "./data";
import { BadgeIcon, Sparkle, TrashIcon } from "./icons";
import { kindOf, type PageT, pointsOf } from "./shared";
import type { GradeState } from "./state";

export function Card({ state, item, t }: { state: GradeState; item: GradeItem; t: PageT }) {
  const { r } = state;
  const ev = state.evaluated.value[item.id];
  const condition = ev?.condition ?? "none";
  const earned = condition === "done" ? ev?.total?.earned : undefined;
  const result =
    earned === undefined ? null : earned >= item.points ? "correct" : earned <= 0 ? "incorrect" : "partial";
  const idx = state.all.findIndex((q) => q.id === item.id);
  const prev = state.all[idx - 1];
  const next = state.all[idx + 1];
  const go = (id: string): void => {
    state.current.value = id;
  };
  return (
    <article
      class="fm-question fm-grade-card"
      data-qid={item.id}
      data-condition={condition}
      aria-label={r.qn(item.number)}
    >
      <header class="fm-grade-card-head">
        <span class="fm-grade-meta">{r.head(item.number, pointsOf(state, item), kindOf(r, item))}</span>
        <span class="fm-grade-badge" data-condition={condition} data-result={result ?? undefined}>
          <BadgeIcon condition={result ?? condition} />
          {result === null ? r.badge[condition] : t.status[result]}
          {condition === "half" && ev ? ` · ${r.halfOf(ev.given, ev.of)}` : ""}
          {result !== null && earned !== undefined
            ? ` · ${num(earned, state.data.uiLang)} / ${num(item.points, state.data.uiLang)}`
            : ""}
        </span>
      </header>
      <Html html={item.promptHtml} class="fm-grade-prompt" />
      <Answer state={state} item={item} />
      <div class="fm-grade-rubric">
        <Box state={state} item={item} t={t} />
        <div class="fm-grade-clear">
          {item.given !== null && state.adjusted(item.id) ? (
            <button
              type="button"
              class="fm-button fm-grade-undo"
              data-action="restore"
              onClick={() => state.restoreAll(item.id)}
            >
              <Sparkle size={16} /> {r.restoreAll(item.given.grader.kind === "human")}
            </button>
          ) : null}
          <button type="button" class="fm-button" data-action="clear" onClick={() => state.clear(item.id)}>
            <TrashIcon /> {r.clearQuestion}
          </button>
        </div>
      </div>
      {state.phone.value ? null : (
        <footer class="fm-grade-foot">
          <button
            type="button"
            class="fm-button"
            data-action="prev"
            disabled={prev === undefined}
            onClick={() => prev && go(prev.id)}
          >
            ← {r.prev}
          </button>
          <button
            type="button"
            class="fm-button"
            data-action="next"
            disabled={next === undefined}
            onClick={() => next && go(next.id)}
          >
            {r.next} →
          </button>
        </footer>
      )}
    </article>
  );
}

/** An essay or code question left blank (G82): read-only, nothing about it is written. */
export function BlankCard({ state, item }: { state: GradeState; item: GradeItem }) {
  const { r } = state;
  const lang = state.data.uiLang;
  const idx = state.all.findIndex((q) => q.id === item.id);
  const prev = state.all[idx - 1];
  const next = state.all[idx + 1];
  return (
    <article class="fm-question fm-grade-card" data-qid={item.id} data-blank aria-label={r.qn(item.number)}>
      <header class="fm-grade-card-head">
        <span class="fm-grade-meta">{r.head(item.number, pointsOf(state, item), kindOf(r, item))}</span>
        <span class="fm-grade-badge" data-condition="blank">
          <BadgeIcon condition="blank" />
          {r.noAnswer(num(item.points, lang))}
        </span>
      </header>
      <Html html={item.promptHtml} class="fm-grade-prompt" />
      <p class="fm-grade-blank">{r.noAnswerBody(num(item.points, lang))}</p>
      {item.criteria.length > 0 ? (
        <ul class="fm-grade-criteria">
          {item.criteria.map((c) => (
            <li key={c.id}>
              <Html html={c.html} tag="span" />
              {c.max !== null ? <span class="fm-box-sub"> · {num(c.max, lang)}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      <Sample state={state} item={item} />
      {state.phone.value ? null : (
        <footer class="fm-grade-foot">
          <button
            type="button"
            class="fm-button"
            data-action="prev"
            disabled={prev === undefined}
            onClick={() => {
              if (prev) state.current.value = prev.id;
            }}
          >
            ← {r.prev}
          </button>
          <button
            type="button"
            class="fm-button"
            data-action="next"
            disabled={next === undefined}
            onClick={() => {
              if (next) state.current.value = next.id;
            }}
          >
            {r.next} →
          </button>
        </footer>
      )}
    </article>
  );
}
