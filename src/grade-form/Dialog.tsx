import { useLayoutEffect, useRef } from "preact/hooks";
import { num } from "../page/results";
import type { GradeState } from "./state";

export function Dialog({ state }: { state: GradeState }) {
  const { r, data } = state;
  const lang = data.uiLang;
  const n = (x: number) => num(x, lang);
  const dialog = useRef<HTMLDialogElement>(null);
  const open = state.dialog.value === "finish";
  useLayoutEffect(() => {
    const el = dialog.current;
    if (el === null || !open) return;
    if (!el.open) el.showModal();
  }, [open]);
  if (!open) return null;
  const close = (goTo: string | null = null): void => {
    state.dialog.value = "none";
    state.problem.value = null;
    dialog.current?.close();
    if (goTo !== null) state.current.value = goTo;
    else document.querySelector<HTMLElement>("[data-action=finish]")?.focus();
  };
  const problems = data.items.flatMap((i) =>
    (state.evaluated.value[i.id]?.problems ?? []).map((p) => ({ item: i, p })),
  );
  const totals = state.totals.value;
  const left = data.items.filter((i) => state.evaluated.value[i.id]?.condition !== "done");
  const none = totals.graded === 0;
  const fromFlag = data.name !== null;
  const nameOk = state.name.value.trim() !== "";
  const save = async (): Promise<void> => {
    state.sending.value = true;
    state.problem.value = null;
    try {
      const reply = await fetch("./submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quizId: data.quizId, quizHash: data.quizHash, grades: state.document() }),
      });
      if (reply.ok) {
        const who = (fromFlag ? data.name : state.name.value.trim()) as string;
        // `library grade --web` says when the lock was busy, so the card does not name files that were not written
        const said = (await reply.json().catch(() => null)) as { filed?: unknown; command?: unknown } | null;
        const unfiled = said?.filed === false && typeof said.command === "string" ? said.command : null;
        state.saved.value = {
          graded: totals.graded,
          pending: left,
          earned: totals.score.earned,
          points: totals.score.points,
          name: who,
          unfiled,
        };
        state.dialog.value = "none";
        dialog.current?.close();
      } else state.problem.value = `${r.refused} ${await reply.text()}`;
    } catch {
      state.problem.value = r.failed;
    } finally {
      state.sending.value = false;
    }
  };
  return (
    <dialog
      ref={dialog}
      class="fm-dialog fm-grade-dialog"
      data-grade-dialog={problems.length > 0 ? "blocked" : "finish"}
      aria-labelledby="fm-grade-dialog-title"
      onCancel={() => {
        state.dialog.value = "none";
      }}
    >
      <h2 id="fm-grade-dialog-title">{problems.length > 0 ? r.blockedT : r.finishT}</h2>
      {problems.length > 0 ? (
        <>
          <p>{r.blockedBody}</p>
          <ul class="fm-grade-problems">
            {problems.map(({ item, p }) => (
              <li key={`${item.id}-${p}`}>
                <a
                  href={`#${item.id}`}
                  data-problem={item.id}
                  onClick={(e) => {
                    e.preventDefault();
                    close(item.id);
                  }}
                >
                  {r.qn(item.number)}
                </a>
                : {r.problems[p]}
              </li>
            ))}
          </ul>
          <div class="fm-dialog-actions">
            <button type="button" class="fm-button" data-action="dialog-back" autofocus onClick={() => close()}>
              {r.goBack}
            </button>
          </div>
        </>
      ) : (
        <>
          {none ? (
            <p>{r.nothing}</p>
          ) : (
            <>
              <p>{r.summary(totals.graded, data.items.length, n(totals.given.earned), n(totals.given.points))}</p>
              {left.length > 0 ? (
                <p class="fm-grade-dialog-note">{r.pending(left.map((i) => r.qn(i.number)).join(", "), left.length)}</p>
              ) : null}
            </>
          )}
          {fromFlag ? (
            <p>{r.gradedAs(data.name as string)}</p>
          ) : (
            <label class="fm-grade-name">
              <span>{r.yourName}</span>
              <input
                type="text"
                data-field="name"
                autocomplete="off"
                value={state.name.value}
                onInput={(e) => {
                  state.name.value = (e.currentTarget as HTMLInputElement).value;
                }}
              />
              <span class="fm-grade-dialog-note">{r.nameHelp}</span>
            </label>
          )}
          {state.problem.value !== null ? (
            <p class="fm-grade-error" role="alert">
              {state.problem.value}
            </p>
          ) : null}
          <div class="fm-dialog-actions">
            <button type="button" class="fm-button" data-action="dialog-back" autofocus onClick={() => close()}>
              {r.goBack}
            </button>
            <button
              type="button"
              class="fm-button fm-primary"
              data-action="save"
              disabled={none || (!fromFlag && !nameOk) || state.sending.value}
              onClick={() => void save()}
            >
              {state.sending.value ? r.saving : r.saveGrades}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
