import type { ComponentChildren } from "preact";
import { RubricHead, RubricRow, RubricTotal, resOf } from "../page/questions/RubricBox";
import { Html } from "../page/questions/shared";
import { dayOf } from "../page/replay";
import { num } from "../page/results";
import type { GradeItem } from "./data";
import { EraserIcon, Sparkle } from "./icons";
import {
  acceptedValue,
  evaluate,
  type Fill,
  sameCell,
  sameImprove,
  sameScore,
  sameVerdict,
  sameWhy,
  specOf,
} from "./logic";
import { group, type PageT, radio } from "./shared";
import type { GradeState } from "./state";

const VERDICTS = ["met", "partly", "missed"] as const;

/**
 * A pre-filled value's box (the GradeAI board's `aiChip`): the sparkle and the value. Lit and pressed while the value is
 * as given, and a press does nothing; plain once it changed, still showing the given value, and a press puts it back.
 * `kind` is its size: `score` (76 px), `verdict` (88 px) or `text` (the small "AI's" by a label).
 */
function GivenChip({
  on,
  text,
  label,
  kind,
  restore,
}: {
  on: boolean;
  text: string;
  label: string;
  kind: "score" | "verdict" | "text";
  restore: () => void;
}) {
  return (
    <button
      type="button"
      class="fm-given"
      data-kind={kind}
      data-act="given"
      data-on={on ? "" : undefined}
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={on ? undefined : restore}
    >
      <Sparkle size={kind === "text" ? 13 : 14} />
      {text === "" ? null : <span>{text}</span>}
    </button>
  );
}

// -- the controls ----------------------------------------------------------------------------------------------------

/** The slot [erase | − | value | +] / [max] of every mode but verdicts (RubricC, the grade side). */
function Control({
  state,
  item,
  crit,
  what,
  chip,
}: {
  state: GradeState;
  item: GradeItem;
  crit: string | null;
  what: string;
  /** `--grades`: the pre-filled box that leads the slot */
  chip?: ComponentChildren;
}) {
  const { r } = state;
  const n = (x: number) => num(x, state.data.uiLang);
  const spec = specOf(item, crit ?? undefined);
  const fill = state.fills.value[item.id] as Fill;
  const raw = crit === null ? fill.score : (fill.cells[crit]?.raw ?? "");
  const value = raw.trim() === "" ? null : acceptedValue(spec, raw);
  const invalid = raw.trim() !== "" && value === null;
  const step = spec.step ?? 0.5;
  const banded = item.mode === "banded";
  const label = banded ? r.bandOf(what) : r.pointsFor(what);
  const empty = raw === "";
  const stateAttr = invalid ? "bad" : value !== null ? "set" : undefined;
  return (
    <span class="fm-ctl" data-ctl={crit ?? "score"}>
      {chip}
      <span class="fm-ctl-group" data-state={stateAttr}>
        <button
          type="button"
          class="fm-ctl-erase"
          data-act="erase"
          aria-label={r.erase(what)}
          aria-disabled={empty}
          onClick={() => (crit === null ? state.setRaw(item.id, null, "") : state.setRaw(item.id, crit, ""))}
        >
          <EraserIcon />
        </button>
        <button
          type="button"
          class="fm-ctl-step"
          data-act="less"
          aria-label={r.less(what, n(step))}
          title={r.lessTip(n(step))}
          disabled={value !== null && value - step < spec.min - 1e-9}
          onClick={() => state.press(item.id, crit, -1)}
        >
          −
        </button>
        <input
          class="fm-ctl-value"
          type="text"
          inputMode="decimal"
          autocomplete="off"
          aria-label={label}
          aria-invalid={invalid ? "true" : undefined}
          value={raw}
          placeholder="–"
          onInput={(e) => state.setRaw(item.id, crit, (e.currentTarget as HTMLInputElement).value)}
        />
        <button
          type="button"
          class="fm-ctl-step"
          data-act="more"
          aria-label={r.more(what, n(step))}
          title={r.moreTip(n(step))}
          disabled={value !== null && value + step > spec.max + 1e-9}
          onClick={() => state.press(item.id, crit, 1)}
        >
          +
        </button>
      </span>
      <span class="fm-ctl-of" aria-hidden="true">
        /
      </span>
      <button
        type="button"
        class="fm-ctl-max"
        data-act="full"
        data-full={value !== null && value >= spec.max ? "" : undefined}
        aria-label={r.full(what, n(spec.max))}
        onClick={() => state.setRaw(item.id, crit, n(spec.max))}
      >
        {n(spec.max)}
      </button>
      {invalid ? (
        <span class="fm-ctl-error" role="alert">
          {spec.step === null ? r.offAny(n(spec.max)) : r.offStep(n(spec.min), n(spec.max), n(spec.step))}
        </span>
      ) : null}
    </span>
  );
}

/** [erase | Met | Partly | Missed]: an optional verdict, not scored, a radio group (the arrow keys move within it). */
function VerdictGroup({
  state,
  item,
  crit,
  what,
  t,
}: {
  state: GradeState;
  item: GradeItem;
  crit: string;
  what: string;
  t: PageT;
}) {
  const { r } = state;
  const chosen = (state.fills.value[item.id] as Fill).verdicts[crit] ?? null;
  const onKey = (e: KeyboardEvent): void => {
    const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
    const at = chosen === null ? (dir === 1 ? -1 : 3) : VERDICTS.indexOf(chosen);
    const next = VERDICTS[(at + dir + 3) % 3] as (typeof VERDICTS)[number];
    state.setVerdict(item.id, crit, next);
    queueMicrotask(() =>
      (e.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>(`[data-verdict="${next}"]`)?.focus(),
    );
  };
  return (
    <span class="fm-ctl fm-ctl-verdicts" role="radiogroup" aria-label={r.verdictFor(what)} data-ctl={crit}>
      <button
        type="button"
        class="fm-ctl-erase"
        data-act="erase"
        aria-label={r.erase(what)}
        aria-disabled={chosen === null}
        onClick={() => state.setVerdict(item.id, crit, null)}
      >
        <EraserIcon />
      </button>
      {VERDICTS.map((v) => (
        <button
          key={v}
          type="button"
          {...radio(chosen === v)}
          class="fm-ctl-verdict"
          data-verdict={v}
          tabIndex={chosen === v || (chosen === null && v === "met") ? 0 : -1}
          onKeyDown={onKey}
          onClick={() => state.setVerdict(item.id, crit, chosen === v ? null : v)}
        >
          {t.gradeVerdicts[v]}
        </button>
      ))}
    </span>
  );
}

// -- the box ----------------------------------------------------------------------------------------------------------

const plain = (html: string): string =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();

function NoteField({
  label,
  required,
  value,
  missing,
  tried,
  id,
  onInput,
}: {
  label: string;
  required: boolean;
  value: string;
  missing: string | null;
  tried: boolean;
  id: string;
  onInput: (v: string) => void;
}) {
  return (
    <div class="fm-note-field">
      <div class="fm-note-row">
        <textarea
          id={id}
          class="fm-note-input"
          rows={2}
          aria-label={label}
          aria-required={required ? "true" : undefined}
          aria-invalid={missing !== null ? "true" : undefined}
          aria-describedby={missing !== null ? `${id}-req` : undefined}
          placeholder={label}
          data-required={required ? "" : undefined}
          data-missing={missing !== null ? (tried ? "tried" : "") : undefined}
          value={value}
          onInput={(e) => onInput((e.currentTarget as HTMLTextAreaElement).value)}
        />
        {required ? (
          <span class="fm-note-dot" aria-hidden="true" data-tried={missing !== null && tried ? "" : undefined} />
        ) : null}
      </div>
      {missing !== null ? (
        <span class="fm-note-missing" id={`${id}-req`}>
          {missing}
        </span>
      ) : null}
    </div>
  );
}

export function Box({ state, item, t }: { state: GradeState; item: GradeItem; t: PageT }) {
  const { r } = state;
  const lang = state.data.uiLang;
  const n = (x: number) => num(x, lang);
  const fill = state.fills.value[item.id] as Fill;
  const ev = state.evaluated.value[item.id];
  const holistic = item.mode === "holistic";
  const banded = item.mode === "banded";
  const scale = item.scale;
  const id = `grade/${item.id}`;
  const step =
    banded && scale
      ? t.boxBands(n(scale.min), n(scale.max), n(scale.step))
      : item.step === null
        ? ""
        : t.boxStep(n(item.step));
  const total = ev?.total ?? null;
  const how = holistic
    ? r.holHow
    : total === null
      ? (banded ? r.bandPart : r.sumPart)(ev?.given ?? 0, ev?.of ?? item.criteria.length)
      : banded && total.mean !== null && total.band !== null && scale && item.round
        ? t.boxMean(n(total.mean), item.round, n(scale.step), n(total.band))
        : r.sumHow;
  const maxOf = banded && scale ? scale.max : item.points;
  const whyRequired = holistic && fill.score.trim() !== "";
  // `--grades`: what the file gave this question, and the grader it is from
  const given = item.given;
  const base = state.base[item.id];
  const human = given?.grader.kind === "human";
  const adjusted = state.adjusted(item.id);
  const givenTotal = given && base ? (evaluate(item, base).total ?? null) : null;
  const shownTotal = (x: { earned: number; band: number | null } | null): number | null =>
    x === null ? null : banded && x.band !== null ? x.band : x.earned;
  const head = (() => {
    if (!given) return { by: r.gradedByYou, at: r.savedAtFinish as string | null };
    const name = given.grader.name;
    const ai = given.grader.kind === "ai";
    const day = dayOf(given.grader.at ?? null);
    const date = day === null ? null : t.gradedOn(day.day, t.monthsShort[day.month - 1] ?? "", day.year);
    return adjusted
      ? { by: r.adjustedBy(`${name}${ai ? ` ${r.aiMark}` : ""}`), at: r.savedAtFinish as string | null }
      : {
          by: t.boxGradedBy(name, given.grader.kind),
          at: date === null ? r.unchanged : `${date} · ${r.unchanged}`,
        };
  })();
  /** a text's "✦ AI's" by its label (Why this score, To improve) */
  const textChip = (which: "why" | "improve", label: string) =>
    given && base ? (
      <GivenChip
        kind="text"
        on={which === "why" ? sameWhy(fill, base) : sameImprove(fill, base)}
        text={r.chipText(human)}
        label={
          (which === "why" ? sameWhy(fill, base) : sameImprove(fill, base))
            ? r.chipInUse(r.whatText(label), "", human)
            : r.chipBack(r.whatText(label), "", human)
        }
        restore={() => state.restoreText(item.id, which)}
      />
    ) : null;
  return (
    <div
      class="fm-box fm-box-edit"
      id={id}
      {...group(`${id}-type`)}
      data-grade-mode={item.mode}
      data-given={given ? "" : undefined}
    >
      <RubricHead
        id={`${id}-type`}
        type={banded ? t.boxBanded : holistic ? t.boxHolistic : t.boxAdditive}
        step={step}
        by={head.by}
        at={head.at}
      />
      <ul class="fm-box-list">
        {item.criteria.map((c) => {
          const what = plain(c.html);
          const cell = fill.cells[c.id];
          const lostCap = banded ? (scale?.max ?? 0) : (c.max ?? 0);
          const v = cell ? acceptedValue(specOf(item, c.id), cell.raw) : null;
          const lost = v !== null && v < lostCap;
          const missing = lost && (cell?.note ?? "").trim() === "";
          return (
            <li class="fm-box-sec" key={c.id} data-crit={c.id}>
              <RubricRow
                name={<Html html={c.html} tag="span" />}
                meta={holistic ? t.boxVerdictNote : undefined}
                wide={holistic}
                slot={
                  holistic ? (
                    given && base ? (
                      <span class="fm-ctl-pair">
                        <GivenChip
                          kind="verdict"
                          on={sameVerdict(c.id, fill, base)}
                          text={
                            base.verdicts[c.id]
                              ? t.gradeVerdicts[base.verdicts[c.id] as keyof typeof t.gradeVerdicts]
                              : r.none
                          }
                          label={
                            sameVerdict(c.id, fill, base)
                              ? r.chipInUse(
                                  r.whatVerdict(what),
                                  base.verdicts[c.id]
                                    ? t.gradeVerdicts[base.verdicts[c.id] as keyof typeof t.gradeVerdicts]
                                    : "",
                                  human,
                                )
                              : r.chipBack(
                                  r.whatVerdict(what),
                                  base.verdicts[c.id]
                                    ? t.gradeVerdicts[base.verdicts[c.id] as keyof typeof t.gradeVerdicts]
                                    : "",
                                  human,
                                )
                          }
                          restore={() => state.restoreVerdict(item.id, c.id)}
                        />
                        <VerdictGroup state={state} item={item} crit={c.id} what={what} t={t} />
                      </span>
                    ) : (
                      <VerdictGroup state={state} item={item} crit={c.id} what={what} t={t} />
                    )
                  ) : (
                    <Control
                      state={state}
                      item={item}
                      crit={c.id}
                      what={what}
                      chip={
                        given && base ? (
                          <GivenChip
                            kind="score"
                            on={sameCell(item, c.id, fill, base)}
                            text={base.cells[c.id]?.raw === "" ? r.none : (base.cells[c.id]?.raw ?? r.none)}
                            label={
                              sameCell(item, c.id, fill, base)
                                ? r.chipInUse(r.whatRow(what), base.cells[c.id]?.raw ?? "", human)
                                : r.chipBack(r.whatRow(what), base.cells[c.id]?.raw ?? "", human)
                            }
                            restore={() => state.restoreRow(item.id, c.id)}
                          />
                        ) : undefined
                      }
                    />
                  )
                }
              />
              {holistic ? null : (
                <NoteField
                  id={`${id}/${c.id}/note`}
                  label={lost ? r.noteReq : r.noteOpt}
                  required={lost}
                  value={cell?.note ?? ""}
                  missing={missing ? r.noteMissing : null}
                  tried={state.tried.value}
                  onInput={(text) => state.setNote(item.id, c.id, text)}
                />
              )}
            </li>
          );
        })}
      </ul>
      <RubricTotal
        label={banded ? t.boxOverall : holistic ? t.boxScore : t.boxTotal}
        how={how}
        wide={holistic}
        slot={
          holistic ? (
            <Control
              state={state}
              item={item}
              crit={null}
              what={r.scoreName}
              chip={
                given && base ? (
                  <GivenChip
                    kind="score"
                    on={sameScore(item, fill, base)}
                    text={base.score === "" ? r.none : base.score}
                    label={
                      sameScore(item, fill, base)
                        ? r.chipInUse(r.whatScore, base.score, human)
                        : r.chipBack(r.whatScore, base.score, human)
                    }
                    restore={() => state.restoreScore(item.id)}
                  />
                ) : undefined
              }
            />
          ) : (
            <span class="fm-ctl fm-ctl-calc" data-ctl="total">
              {given && base && givenTotal ? (
                // a computed total shows the given total, display only: dashed once it differs from the rows' total
                <span
                  class="fm-given"
                  data-kind="score"
                  data-act="given"
                  data-total=""
                  data-on={shownTotal(total) === shownTotal(givenTotal) ? "" : undefined}
                  role="img"
                  aria-label={
                    shownTotal(total) === shownTotal(givenTotal)
                      ? r.totalOn(human)
                      : r.totalWas(n(shownTotal(givenTotal) as number), human)
                  }
                  title={
                    shownTotal(total) === shownTotal(givenTotal)
                      ? r.totalOn(human)
                      : r.totalWas(n(shownTotal(givenTotal) as number), human)
                  }
                >
                  <Sparkle size={14} />
                  <span>{n(shownTotal(givenTotal) as number)}</span>
                </span>
              ) : null}
              <span
                class="fm-ctl-calc-value"
                data-res={total === null ? "none" : banded ? "band" : resOf(total.earned, item.points)}
              >
                {total === null ? r.none : n(banded && total.band !== null ? total.band : total.earned)}
              </span>
              <span class="fm-ctl-of" aria-hidden="true">
                /
              </span>
              <span class="fm-ctl-max" data-static>
                {n(maxOf)}
              </span>
            </span>
          )
        }
      />
      <div class="fm-box-sec">
        <div class="fm-box-label-row">
          <span class="fm-box-label-line">
            {t.gradeJustification} <span class="fm-box-tag">· {whyRequired ? r.whyReq : t.boxOptional}</span>
          </span>
          {textChip("why", t.gradeJustification)}
        </div>
        <NoteField
          id={`${id}/why`}
          label={t.gradeJustification}
          required={whyRequired}
          value={fill.why}
          missing={whyRequired && fill.why.trim() === "" ? r.whyMissing : null}
          tried={state.tried.value}
          onInput={(text) => state.setText(item.id, "why", text)}
        />
      </div>
      <div class="fm-box-sec">
        <div class="fm-box-label-row">
          <span class="fm-box-label-line">
            {t.gradeImprovement} <span class="fm-box-tag">· {t.boxOptional}</span>
          </span>
          {textChip("improve", t.gradeImprovement)}
        </div>
        <NoteField
          id={`${id}/improve`}
          label={t.gradeImprovement}
          required={false}
          value={fill.improve}
          missing={null}
          tried={false}
          onInput={(text) => state.setText(item.id, "improve", text)}
        />
      </div>
    </div>
  );
}
