import type { Graded } from "../../core/grade";
import { bundleCatalog } from "../catalog";
import { Icon } from "../icons";
import { type ResultCell, resultsMap } from "../map";
import { jumpTo } from "../mapdom";
import { messagesFor, type PageMessages } from "../questions/shared";
import { Percent, Points } from "../ResultsCard";
import { PaperRing } from "../Ring";
import { num, percentOf, type ResultState } from "../results";
import { clockText, download, type Store } from "../store";
import type { PaperInfo } from "./info";
import { opens } from "./logic";
import { practiceId } from "./practice";
import { sittingFor } from "./store";

/**
 * The finished course's choice for Retry missed across it (G9): the questions it offers, those waiting for a grade
 * (never in), and those the learner has left out. Ids are the practice's (`<paper>/<question>`).
 */
export type Picks = { missed: string[]; pending: string[]; out: string[]; toggle(id: string): void };

/** The map's glyphs, a result's mark beside its colour. */
const GLYPH: Record<ResultState, string> = {
  correct: "✓",
  incorrect: "✗",
  partial: "◐",
  unanswered: "–",
  pending: "…",
  ungraded: "",
};

/** A square of the finished course's map: it opens that paper's review at that question. `why` adds to its name. */
function Square({ t, cell, why, onJump }: { t: PageMessages; cell: ResultCell; why?: string; onJump(): void }) {
  const name = t.mapResultCell(cell.number, t.mapState[cell.state], cell.flagged);
  return (
    <button
      type="button"
      class="fm-cell"
      data-cell={cell.id}
      data-state={cell.state}
      data-flagged={cell.flagged ? "true" : undefined}
      aria-label={why === undefined ? name : `${name}. ${why}`}
      title={why}
      onClick={onJump}
    >
      {cell.number}
      <span class="fm-cell-glyph" aria-hidden="true">
        {GLYPH[cell.state]}
      </span>
    </button>
  );
}

/** The pass colour of a score (G33): the paper's `pass_mark` reached or, under `level`, the share that opens the next. */
function passes(store: Store, x: PaperInfo, graded: Graded): boolean {
  const mark = x.state.page.passMark;
  const percent = percentOf(graded.total.earned, graded.total.points);
  const unlock = store.bundle?.unlock;
  return (
    (mark !== undefined && percent !== null && percent >= mark) ||
    (store.bundle?.mode === "level" && typeof unlock === "number" && opens(unlock, graded.questions))
  );
}

/**
 * The overall card of the finished course (G7, G27, G35): "Overall" under `exam`, "Course" under `free` and `level`;
 * the papers' points added, earned over possible and the percentage, pending points as on a single quiz's results card;
 * no overall pass mark. Under `exam` the time used over the limit and Take the sitting again; else the papers submitted.
 */
export function Overall({ store, xs, picks }: { store: Store; xs: PaperInfo[]; picks: Picks }) {
  const first = xs[0];
  const bundle = store.bundle;
  if (first === undefined || bundle === null) return null;
  const t = messagesFor(first.state.page);
  const b = bundleCatalog(first.state.page.uiLang);
  const lang = first.state.page.uiLang;
  const exam = bundle.mode === "exam";
  const results = xs.map((x) => store.result(x.id));
  let earned = 0;
  let points = 0;
  let pending = 0;
  let waiting = 0;
  const used: number[] = [];
  for (const r of results) {
    if (r === null) continue;
    earned += r.graded.total.earned;
    points += r.graded.total.points;
    pending += r.graded.total.pending;
    waiting += r.graded.questions.filter((q) => q.status === "pending").length;
    used.push(r.attempt.state.timeUsed);
  }
  const limit = bundle.timeLimit;
  // one clock: the sitting's time used is the papers' (they share one deadline); untimed, each counted while on show
  const timeUsed = limit === undefined ? used.reduce((n, s) => n + s, 0) : Math.max(0, ...used);
  const percent = percentOf(earned, points);
  // Retry N missed across the course (G10): the questions offered less those left out, when there is one
  const chosen = picks.missed.filter((id) => !picks.out.includes(id));
  return (
    <section class="fm-results fm-overall" data-overall aria-labelledby="fm-overall-title">
      <div class="fm-overall-row">
        <div class="fm-overall-head">
          <span class="fm-label">{exam ? b.overall : b.course}</span>
          <h2 id="fm-overall-title">{exam ? b.sittingOver : b.everySubmitted}</h2>
        </div>
        <div class="fm-results-top">
          <div class="fm-score">
            <p
              class="fm-total"
              data-earned={earned}
              data-points={points}
              data-pending={pending}
              data-percent={percent ?? undefined}
            >
              <span class="fm-percent">
                <Percent earned={earned} points={points} pending={pending} />
              </span>
            </p>
            <dl class="fm-facts">
              <div class="fm-fact">
                <dt>{t.pointsCell}</dt>
                <dd data-cell="points">
                  <Points earned={earned} points={points} pending={pending} lang={lang} />
                </dd>
              </div>
              {exam ? (
                <div class="fm-fact fm-fact-time">
                  <dt>{t.timeUsedCell}</dt>
                  <dd data-cell="time">
                    {limit === undefined ? clockText(timeUsed) : `${clockText(timeUsed)} / ${clockText(limit)}`}
                    {limit !== undefined ? (
                      <progress
                        class="fm-timebar"
                        aria-label={t.timeUsedCell}
                        max={limit}
                        value={Math.min(timeUsed, limit)}
                      />
                    ) : null}
                  </dd>
                </div>
              ) : (
                <div class="fm-fact">
                  <dt>{b.papers}</dt>
                  <dd data-cell="papers">{b.submittedOf(store.submitted.value.length, xs.length)}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
        {exam || chosen.length > 0 ? (
          <div class="fm-actions">
            {chosen.length > 0 ? (
              <button
                type="button"
                class="fm-button fm-primary"
                data-action="retry-across"
                data-count={chosen.length}
                title={b.retryAcrossHint}
                onClick={() => {
                  store.look.menu.value = false;
                  store.practise(chosen);
                }}
              >
                <Icon name="retry" size={18} />
                {b.retryAcross(chosen.length)}
              </button>
            ) : null}
            {exam ? (
              <>
                <button
                  type="button"
                  class={chosen.length > 0 ? "fm-button" : "fm-button fm-primary"}
                  data-action="download-sitting"
                  onClick={() => {
                    const file = sittingFor(store, new Date());
                    if (file !== null) download(file.name, file.text);
                  }}
                >
                  {t.download}
                </button>
                <button type="button" class="fm-button" data-action="sitting-again" onClick={() => store.newSitting()}>
                  {b.takeSittingAgain}
                </button>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
      {waiting > 0 ? (
        <p class="fm-pending-note" data-pending-note={waiting}>
          {t.pendingNote(waiting)}
        </p>
      ) : null}
    </section>
  );
}

/**
 * The finished course's map (G18, Home 3's cards): a card per paper with its ring, its score and every question as a
 * square of its map, ✓ and ✗ marked, pending as on the map. A square opens that paper's review at that question. Each
 * card's head carries its paper's actions (G36): Review, and Take again under `free` and `level`.
 */
export function Finished({ store, xs, picks }: { store: Store; xs: PaperInfo[]; picks: Picks }) {
  const first = xs[0];
  if (first === undefined || store.bundle === null) return null;
  const t = messagesFor(first.state.page);
  const b = bundleCatalog(first.state.page.uiLang);
  const exam = store.bundle.mode === "exam";
  return (
    <section class="fm-home-papers" aria-labelledby="fm-home-cards">
      <div class="fm-home-papers-head">
        <h2 id="fm-home-cards">{b.papers}</h2>
        <span>{b.submittedOf(store.submitted.value.length, xs.length)}</span>
      </div>
      <div class="fm-home-cards">
        {xs.map((x) => {
          const page = x.state.page;
          const r = store.result(x.id);
          const name = b.paperTitle(x.n, page.title);
          const lang = page.uiLang;
          const total = r?.graded.total;
          const percent = total === undefined ? null : percentOf(total.earned, total.points);
          const review = (question?: string): void => {
            store.go(x.id);
            if (question !== undefined) setTimeout(() => jumpTo(store, x.id, question), 0);
          };
          const cells = r === null ? [] : resultsMap(page, r.attempt, r.graded).flatMap((part) => part.cells);
          return (
            <article key={x.id} class="fm-home-card" data-paper={x.id} aria-label={name}>
              <div class="fm-home-card-head">
                <PaperRing x={{ locked: false, done: r !== null, parts: x.parts }} />
                <span class="fm-home-row-text">
                  <strong class="fm-cut" title={name}>
                    {name}
                  </strong>
                  {total === undefined ? null : (
                    <span class="fm-part-meta">
                      <Points earned={total.earned} points={total.points} pending={total.pending} lang={lang} />
                    </span>
                  )}
                </span>
                <span
                  class="fm-home-state"
                  data-state="submitted"
                  data-pass={r !== null && passes(store, x, r.graded) ? "true" : undefined}
                >
                  {percent === null ? "–" : b.submitted(num(percent, lang) + ((total?.pending ?? 0) > 0 ? "*" : ""))}
                </span>
                <span class="fm-home-card-actions">
                  <button type="button" class="fm-button" data-action="review" onClick={() => review()}>
                    {b.review}
                  </button>
                  {exam ? null : (
                    <button type="button" class="fm-button" data-action="take-again" onClick={() => store.again(x.id)}>
                      {b.takeAgain}
                    </button>
                  )}
                </span>
              </div>
              <div class="fm-grid fm-home-card-grid">
                {cells.map((cell) => {
                  const id = practiceId(x.id, cell.id);
                  const missed = picks.missed.includes(id);
                  const waits = picks.pending.includes(id);
                  const out = picks.out.includes(id);
                  const square = (
                    <Square
                      key={cell.id}
                      t={t}
                      cell={cell}
                      why={waits ? b.waitsGrade : undefined}
                      onJump={() => review(cell.id)}
                    />
                  );
                  // a missed square carries its toggle under it (G9): in the retry or left out, said by its mark and
                  // its name; a square waiting for a grade says why it is not in
                  return missed || waits ? (
                    <span key={cell.id} class="fm-pick" data-out={out ? "true" : undefined}>
                      {square}
                      {missed ? (
                        <button
                          type="button"
                          class="fm-pick-toggle"
                          data-pick={id}
                          aria-label={out ? b.leftOut(cell.number) : b.inRetry(cell.number)}
                          title={out ? b.putBack : b.leaveOut}
                          onClick={() => picks.toggle(id)}
                        >
                          <span class="fm-pick-box" aria-hidden="true">
                            {out ? null : <Icon name="check" size={12} stroke={3} />}
                          </span>
                        </button>
                      ) : (
                        <span class="fm-pick-why" title={b.waitsGrade} aria-hidden="true">
                          <Icon name="clock" size={14} />
                        </span>
                      )}
                    </span>
                  ) : (
                    square
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
