import { Icon } from "../page/icons";
import { num } from "../page/results";
import type { GradeItem } from "./data";
import {
  BangIcon,
  CheckIcon,
  ChevronIcon,
  CloseIcon,
  PenIcon,
  RingIcon,
  Sparkle,
  SparklePen,
  stateIcon,
} from "./icons";
import { gradersOf, kindOf, type PageT } from "./shared";
import type { GradeState } from "./state";

/** A sidebar group's head: a button with its chevron, its name and its count; it folds the group under it. */
function GroupHead({ state, id, name, count }: { state: GradeState; id: string; name: string; count: string }) {
  const open = !state.fold.value[id];
  return (
    <button
      type="button"
      class="fm-grade-group"
      data-group={id}
      aria-expanded={open}
      onClick={() => {
        state.fold.value = { ...state.fold.value, [id]: open };
      }}
    >
      <ChevronIcon open={open} />
      <span class="fm-grade-group-name">{name}</span>
      <span class="fm-grade-group-count">{count}</span>
    </button>
  );
}

export function Side({ state, t }: { state: GradeState; t: PageT }) {
  const { r, data } = state;
  const lang = data.uiLang;
  const n = (x: number) => num(x, lang);
  const modeOf = (i: GradeItem): string =>
    i.mode === "banded" && i.scale
      ? (t.boxBands(n(i.scale.min), n(i.scale.max), n(i.scale.step)).split(",")[0] ?? "")
      : (i.mode === "holistic" ? t.boxHolistic : t.boxAdditive).toLowerCase();
  const gradedCount = data.items.filter((i) => state.evaluated.value[i.id]?.condition === "done").length;
  const pre = state.prefilled.value;
  const fold = state.fold.value;
  const phone = state.phone.value;
  /** a row's click: the question opens; on a phone the sidebar covers the screen, so it closes first */
  const open = (id: string): void => {
    // the same question again after the frame: the card comes back, so `marked` goes down with no change of `current`
    state.marked.value = false;
    state.current.value = id;
    if (phone) state.sidebar.value = false;
  };
  /** the "Scored by fullmark" row, chosen as a question row is (G100) */
  const openMarked = (): void => {
    state.marked.value = true;
    if (phone) state.sidebar.value = false;
  };
  const sub = (kinds: readonly (keyof typeof r.autoKinds)[]): string =>
    kinds.length === 0 ? r.autoSub : `${r.autoSub} · ${kinds.map((k) => r.autoKinds[k]).join(", ")}`;
  return (
    <aside class="fm-side fm-grade-side" aria-label={r.questions} data-phone={phone ? "" : undefined}>
      {phone ? (
        <>
          <div class="fm-back-row">
            <button
              type="button"
              class="fm-back"
              data-action="close-sidebar"
              onClick={() => {
                state.sidebar.value = false;
                document.querySelector<HTMLElement>("[data-action=sidebar]")?.focus();
              }}
            >
              <Icon name="back" size={18} stroke={2.2} />
              {t.backToQuestion(state.all.find((q) => q.id === state.current.value)?.number ?? 1)}
            </button>
          </div>
          <div class="fm-side-head">
            <h2 class="fm-side-title">{r.questions}</h2>
          </div>
          {pre.total === 0 ? null : (
            <div class="fm-status-pill" data-seg="prefilled" title={r.preFilledFrom(gradersOf(state))}>
              <Sparkle size={15} />
              <span>{r.preFilled(pre.asGiven, pre.adjusted)}</span>
            </div>
          )}
        </>
      ) : (
        <div class="fm-side-head">
          <h2 class="fm-side-title">{r.questions}</h2>
          <button
            type="button"
            class="fm-button fm-side-close"
            data-action="close-sidebar"
            aria-label={r.closeSide}
            title={r.closeSide}
            onClick={() => {
              state.sidebar.value = false;
            }}
          >
            <CloseIcon />
          </button>
        </div>
      )}
      <div class="fm-grade-side-body">
        <nav class="fm-grade-section" aria-label={r.toGrade}>
          <GroupHead state={state} id="grade" name={r.toGrade} count={r.gradedShort(gradedCount, data.items.length)} />
          {fold.grade ? null : (
            <ul class="fm-grade-list">
              {data.items.map((i) => {
                const ev = state.evaluated.value[i.id];
                const c = ev?.condition ?? "none";
                // `--grades`: where the grade came from (the sparkle: an AI; the tick: a person), and whether it was
                // changed in this sitting (a pencil); a question that is not graded keeps its state's mark
                const given = i.given;
                const changed = state.adjusted(i.id);
                const mark =
                  given === null || c !== "done"
                    ? null
                    : given.grader.kind === "ai"
                      ? changed
                        ? "ai-adjusted"
                        : "ai"
                      : changed
                        ? "person-adjusted"
                        : "person";
                const subText =
                  given === null
                    ? null
                    : c === "done"
                      ? changed
                        ? r.adjustedSub
                        : r.gradeOf(given.grader.name)
                      : r.states[c].toLowerCase();
                return (
                  <li key={i.id}>
                    <button
                      type="button"
                      class="fm-grade-row"
                      data-row={i.id}
                      data-condition={c}
                      data-mark={mark ?? undefined}
                      data-adjusted={mark !== null && changed ? "" : undefined}
                      aria-current={state.current.value === i.id && !state.marked.value ? "true" : undefined}
                      onClick={() => open(i.id)}
                    >
                      <span class="fm-grade-mark" aria-hidden="true">
                        {mark === "ai" ? (
                          <Sparkle size={15} />
                        ) : mark === "ai-adjusted" ? (
                          <SparklePen />
                        ) : mark === "person-adjusted" ? (
                          <PenIcon />
                        ) : (
                          stateIcon(c)
                        )}
                      </span>
                      <span class="fm-grade-row-text">
                        <span class="fm-grade-row-name">{r.qn(i.number)}</span>
                        <span class="fm-grade-row-sub">{subText ?? `${kindOf(r, i)} · ${modeOf(i)}`}</span>
                      </span>
                      <span class="fm-grade-row-score">
                        {ev?.total ? n(ev.total.earned) : r.none} / {n(i.points)}
                      </span>
                      <span class="fm-sr">{r.states[c]}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>
        {data.unanswered.length > 0 ? (
          <div class="fm-grade-section">
            <GroupHead state={state} id="blank" name={r.notAnswered} count={String(data.unanswered.length)} />
            {fold.blank ? null : (
              <ul class="fm-grade-list">
                {data.unanswered.map((i) => (
                  <li key={i.id}>
                    <button
                      type="button"
                      class="fm-grade-row"
                      data-blank
                      data-row={i.id}
                      aria-current={state.current.value === i.id && !state.marked.value ? "true" : undefined}
                      onClick={() => open(i.id)}
                    >
                      <span class="fm-grade-row-name">{r.qnKind(i.number, kindOf(r, i))}</span>
                      <span class="fm-grade-row-score">0 / {n(i.points)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
        <div class="fm-grade-section">
          <GroupHead
            state={state}
            id="auto"
            name={r.autoHead}
            count={`${n(data.auto.earned)} / ${n(data.auto.points)}`}
          />
          {fold.auto ? null : (
            <button
              type="button"
              class="fm-grade-row fm-grade-auto"
              data-auto
              data-condition="done"
              aria-current={state.marked.value ? "true" : undefined}
              onClick={openMarked}
            >
              <span class="fm-grade-mark" aria-hidden="true">
                <CheckIcon />
              </span>
              <span class="fm-grade-row-text">
                <span class="fm-grade-row-name">{r.autoTitle(data.auto.count)}</span>
                <span class="fm-grade-row-sub">{sub(data.auto.kinds)}</span>
              </span>
              <span class="fm-grade-row-score">
                {n(data.auto.earned)} / {n(data.auto.points)}
              </span>
            </button>
          )}
        </div>
        {pre.total > 0 ? (
          <div class="fm-grade-legend" data-legend data-given>
            <span>
              <span class="fm-grade-key" data-key="ai">
                <Sparkle size={11} />
              </span>
              {r.legendAi}
            </span>
            <span>
              <span class="fm-grade-key" data-key="ai">
                <SparklePen size={13} />
              </span>
              {r.legendAiAdjusted}
            </span>
            <span>
              <span class="fm-grade-key" data-key="done">
                <CheckIcon size={10} />
              </span>
              {r.legendPerson}
            </span>
            <span>
              <span class="fm-grade-key" data-key="pen">
                <PenIcon size={11} />
              </span>
              {r.legendPersonAdjusted}
            </span>
            <span>
              <span class="fm-grade-key" data-key="note">
                <BangIcon />
              </span>
              {r.states.note}
            </span>
            <span>
              <span class="fm-grade-key" data-key="current" />
              {r.current}
            </span>
          </div>
        ) : (
          <div class="fm-grade-legend" data-legend>
            <span>
              <span class="fm-grade-key" data-key="done">
                <CheckIcon size={10} />
              </span>
              {r.states.done}
            </span>
            <span>
              <span class="fm-grade-key" data-key="half">
                <RingIcon />
              </span>
              {r.states.half}
            </span>
            <span>
              <span class="fm-grade-key" data-key="note">
                <BangIcon />
              </span>
              {r.states.note}
            </span>
            <span>
              <span class="fm-grade-key" data-key="none" />
              {r.states.none}
            </span>
            <span>
              <span class="fm-grade-key" data-key="current" />
              {r.current}
            </span>
            <span>
              <span class="fm-grade-key" data-key="required">
                <i />
              </span>
              {r.required}
            </span>
          </div>
        )}
        <p class="fm-grade-keys">
          <span>
            <kbd>N</kbd> {r.keyNext}
          </span>
          <span>
            <kbd>Q</kbd> {r.keyQuestions}
          </span>
          <span>
            <kbd>Esc</kbd> {r.keyClose}
          </span>
        </p>
      </div>
    </aside>
  );
}
