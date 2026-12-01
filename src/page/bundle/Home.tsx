import { useRef, useState } from "preact/hooks";
import { bundleCatalog } from "../catalog";
import type { PageQuiz } from "../data";
import { Icon, type IconName } from "../icons";
import { LicencesButton } from "../Licences";
import { MaterialsButton, MaterialsPanel } from "../Materials";
import { Over, Picker, StartBar } from "../Picker";
import { Html, messagesFor, type PageMessages } from "../questions/shared";
import { PaperRing } from "../Ring";
import { limitOf, num } from "../results";
import { quizCount, quizPoints, wholeTime } from "../start";
import { clockText, type Store } from "../store";
import { Finished, Overall, type Picks } from "./Finished";
import { type PaperInfo, papersOf } from "./info";
import { missedAcross, resultsOf } from "./practice";
import { SittingDialog } from "./SittingDialog";

/** A tile, a rule cell: its icon, its label or title, its value or body. */
type Row = [IconName, string, string];

/** The facts tiles, in the start screen's boxes. */
const Tiles = ({ rows }: { rows: Row[] }) => (
  <ul class="fm-start-facts">
    {rows.map(([icon, label, value]) => (
      <li key={label} class="fm-tile">
        <span class="fm-label">
          <Icon name={icon} size={15} />
          {label}
        </span>
        <span class="fm-tile-value">{value}</span>
      </li>
    ))}
  </ul>
);

/** Rule cells, in the start screen's rules box. */
const Cells = ({ rows }: { rows: Row[] }) => (
  <div class="fm-rules-box">
    {rows.map(([icon, title, body]) => (
      <div key={title} class="fm-rule">
        <strong>
          <Icon name={icon} size={18} />
          {title}
        </strong>
        <span>{body}</span>
      </div>
    ))}
  </div>
);

/** A course rule as the words have it, "Any order: take the papers…": its title over its body, as every rule cell is. */
function rule(icon: IconName, text: string): Row {
  const at = text.indexOf(": ");
  return [icon, text.slice(0, at), text.charAt(at + 2).toUpperCase() + text.slice(at + 3)];
}

/** How the papers relate, by mode: said only in the course's rules. */
function courseRows(t: PageMessages, store: Store, lang: PageQuiz["uiLang"]): Row[] {
  const b = bundleCatalog(lang);
  const unlock = store.bundle?.unlock;
  if (store.bundle?.mode === "exam") {
    // one clock, one Submit, and what the deadline does; an untimed sitting has no clock to tell of
    const limit = store.bundle.timeLimit;
    return limit === undefined
      ? [rule("flag", b.oneSubmit), ["save", t.ruleSaved, t.ruleSavedBody]]
      : [
          rule("timer", b.oneClock(num(limit / 60, lang), store.quizzes.size)),
          rule("flag", b.oneSubmit),
          rule("timer", b.timeRunsOut),
        ];
  }
  return [
    store.bundle?.mode === "level"
      ? rule("list", typeof unlock === "number" ? b.inTurn(num(unlock, lang)) : b.inTurnDone)
      : rule("list", b.anyOrder),
    rule("timer", b.ownClock),
    ["save", t.ruleSaved, t.ruleSavedBody],
  ];
}

/** What a paper alone has (G24): its feedback, and its clock or its view; under `exam`, the sitting's (G5, G6). */
const paperRows = (t: PageMessages, page: PageQuiz, exam: boolean): Row[] => [
  exam
    ? rule("speech", bundleCatalog(page.uiLang).feedbackAfter)
    : page.feedback === "instant"
      ? ["speech", t.ruleFeedbackInstant, page.view === "rapid" ? t.ruleRapidInstantBody : t.ruleFeedbackInstantBody]
      : ["speech", t.ruleFeedbackEnd, t.ruleFeedbackEndBody],
  page.view === "rapid"
    ? ["list", t.ruleRapidTitle, t.ruleRapidBody]
    : exam && page.timeLimit !== undefined
      ? rule("timer", bundleCatalog(page.uiLang).oneClockPaper)
      : page.timeLimit === undefined
        ? ["save", t.ruleSaved, t.ruleSavedBody]
        : ["timer", t.ruleTimeout, t.ruleTimeoutBody],
];

/**
 * The chosen paper, beside the list on a wide screen and in place under its row on a phone ("Bundle home"): its title
 * and description, three tiles, What to take, its rules (the course's first rule too on a phone), then its actions.
 */
function Detail({ store, x, count }: { store: Store; x: PaperInfo; count: number }) {
  const over = useRef<HTMLDialogElement>(null);
  const s = x.state;
  const page = s.page;
  const id = page.id;
  const t = messagesFor(page);
  const b = bundleCatalog(page.uiLang);
  const lang = page.uiLang;
  const exam = store.bundle?.mode === "exam";
  const titled = page.sections.filter((sec) => sec.title !== null);
  const time = wholeTime(page);
  const limit = limitOf(page, s.attempt.value);
  const first = store.quizzes.values().next().value;
  const part = titled.findIndex((sec) => sec.id === s.part.value) + 1;
  const start = (): void => {
    store.look.menu.value = false;
    // under `exam` Start starts the sitting: every paper at once, and the first one opens (G5)
    if (exam) {
      store.startSitting();
      return;
    }
    store.start(id, { part: s.part.value });
    store.go(id);
  };
  const rows = paperRows(t, page, exam);
  // on a phone the course's rule that bears on the paper comes too: how papers relate, or the sitting's one Submit
  if (store.screen.phone.value) {
    const course = courseRows(t, store, lang);
    rows.push((exam && course.length > 2 ? course[1] : course[0]) as Row);
  }
  return (
    <div class="fm-home-detail" data-detail={id}>
      <div class="fm-home-detail-head">
        <span class="fm-label">{b.paperOf(x.n, count)}</span>
        <h3>{page.title}</h3>
      </div>
      {page.descriptionHtml !== null ? <Html html={page.descriptionHtml} class="fm-description" /> : null}
      <Tiles
        rows={[
          ["list", b.parts, titled.length > 0 ? num(titled.length, lang) : "–"],
          [
            "timer",
            b.time,
            x.phase === "answering" && limit !== undefined
              ? t.timeLeftCompact(clockText(limit - s.elapsed.value))
              : time === undefined
                ? "–"
                : t.duration(time),
          ],
          ["flag", t.factPassMark, page.passMark === undefined ? "–" : `${num(page.passMark, lang)}%`],
        ]}
      />
      {x.phase !== "start" ? null : !x.locked && !exam ? (
        <Picker t={t} state={s} whole={b.wholePaper} />
      ) : titled.length > 0 ? (
        <div class="fm-parts">
          <strong>{t.partsLabel}</strong>
          <ul class="fm-home-parts">
            {titled.map((sec, i) => (
              <li key={sec.id}>
                {t.partTitle(i + 1, sec.title ?? "")} · {t.partQuestions(sec.pick ?? null, sec.questions.length)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div class="fm-rules">
        <h4>{b.paperRules}</h4>
        <Cells rows={rows} />
      </div>
      {x.locked ? (
        <p class="fm-home-note" data-locked-note>
          <Icon name="lock" size={18} />
          {x.why}
        </p>
      ) : null}
      <div class="fm-start">
        {x.locked ? null : x.phase === "start" ? (
          <button type="button" class="fm-button fm-primary fm-start-button" data-action="start" onClick={start}>
            {part > 0 && !exam ? b.startPart(part) : t.start}
          </button>
        ) : x.phase === "answering" ? (
          <>
            <button type="button" class="fm-button fm-primary" data-action="continue" onClick={() => store.go(id)}>
              {t.continue}
            </button>
            {exam ? null : (
              <button
                type="button"
                class="fm-button"
                data-action="start-over"
                onClick={() => over.current?.showModal()}
              >
                {t.startOver}
              </button>
            )}
          </>
        ) : (
          <>
            <button type="button" class="fm-button fm-primary" data-action="review" onClick={() => store.go(id)}>
              {b.review}
            </button>
            {exam ? null : (
              <button type="button" class="fm-button" data-action="take-again" onClick={() => store.newAttempt(id)}>
                {b.takeAgain}
              </button>
            )}
          </>
        )}
        {first?.page.materials ? <MaterialsButton t={t} state={first} /> : null}
      </div>
      <Over t={t} id={id} box={over} onYes={() => store.startOver(id)} />
    </div>
  );
}

/**
 * The course's home ("Bundle home", G24), in the start screen's language: its bar, the banner of the paper in progress,
 * the course's title and tiles, Papers as split (the rows on the left, the chosen paper beside them), and the course's
 * rules. No paper shows a start screen of its own.
 */
export function Home({ store }: { store: Store }) {
  const xs = papersOf(store);
  const first = xs[0]?.state;
  if (first === undefined || store.bundle === null) return null;
  const bundle = store.bundle;
  const t = messagesFor(first.page);
  const b = bundleCatalog(first.page.uiLang);
  const lang = first.page.uiLang;
  const pages = xs.map((x) => x.state.page);
  const phone = store.screen.phone.value;
  const chosen =
    xs.find((x) => x.id === store.chosen.value) ??
    xs.find((x) => x.phase === "answering") ??
    xs.find((x) => x.phase === "start" && !x.locked) ??
    xs[0];
  const open =
    xs.find((x) => x.phase === "answering" && x.id === store.last) ?? xs.find((x) => x.phase === "answering");
  const points = pages.map(quizPoints);
  // the papers' own time limits, added (G30): a dash when no paper is timed
  const limits = pages.map((p) => p.timeLimit).filter((n) => n !== undefined);
  const unlock = bundle.unlock;
  const detail = (x: PaperInfo) => <Detail store={store} x={x} count={xs.length} />;
  const [asking, setAsking] = useState(false);
  const running = store.running.value;
  const finished = store.finished.value;
  // Retry missed across the finished course (G9): what it offers, all in at first; the squares left out, for the home's life
  const [out, setOut] = useState<string[]>([]);
  const picks: Picks = {
    ...(finished ? missedAcross(resultsOf(store)) : { missed: [], pending: [] }),
    out,
    toggle: (id) => setOut(out.includes(id) ? out.filter((o) => o !== id) : [...out, id]),
  };
  const answers = xs.reduce(
    (n, x) => {
      const c = x.state.attempt.value.phase === "answering" ? x.counts : { answered: 0, total: 0 };
      return { answered: n.answered + c.answered, total: n.total + c.total };
    },
    { answered: 0, total: 0 },
  );
  const lead = xs.find((x) => store.inSitting(x.id) && x.phase === "answering");
  const sittingLimit = lead === undefined ? undefined : limitOf(lead.state.page, lead.state.attempt.value);
  const sittingLine = [
    ...(lead === undefined || sittingLimit === undefined
      ? []
      : [b.sittingLeftOf(clockText(sittingLimit - lead.state.elapsed.value), clockText(sittingLimit))]),
    b.answeredAcross(answers.answered, answers.total, xs.length),
  ].join(" · ");
  return (
    <div class="fm-home" data-home={bundle.mode}>
      <StartBar t={t} hash={bundle.hash} store={store} />
      <div class="fm-home-main">
        {running ? (
          // the `exam` sitting is running: its clock, Submit all and Continue (G5, G6)
          <div class="fm-resume-banner" data-banner="sitting">
            <div class="fm-resume-text">
              <strong>{b.sittingRunning}</strong>
              <span class="fm-resume-line">{sittingLine.charAt(0).toUpperCase() + sittingLine.slice(1)}</span>
            </div>
            <div class="fm-resume">
              <button type="button" class="fm-button" data-action="submit-all" onClick={() => setAsking(true)}>
                {b.submitAll}
              </button>
              <button
                type="button"
                class="fm-button fm-primary"
                data-action="continue"
                onClick={() => store.go((open ?? lead)?.id ?? null)}
              >
                {t.continue}
              </button>
            </div>
          </div>
        ) : open === undefined ? null : (
          <div class="fm-resume-banner" data-banner>
            <div class="fm-resume-text">
              <strong>{t.unfinishedAttempt}</strong>
              <span class="fm-resume-line">
                {b.paperTitle(open.n, open.state.page.title)} · {open.text}
              </span>
            </div>
            <div class="fm-resume">
              <button type="button" class="fm-button fm-primary" onClick={() => store.go(open.id)}>
                {t.continue}
              </button>
            </div>
          </div>
        )}
        <header class="fm-header">
          <h1>{bundle.title}</h1>
        </header>
        {finished ? <Overall store={store} xs={xs} picks={picks} /> : null}
        <Tiles
          rows={[
            ["papers", b.papers, num(xs.length, lang)],
            [
              "list",
              t.factQuestions,
              num(
                pages.reduce((n, p) => n + quizCount(p), 0),
                lang,
              ),
            ],
            ...(points.every((p) => p !== undefined)
              ? [
                  [
                    "star",
                    t.pointsCell,
                    num(
                      points.reduce((n: number, p) => n + (p ?? 0), 0),
                      lang,
                    ),
                  ] as Row,
                ]
              : []),
            // the fourth tile, by mode (G30)
            bundle.mode === "exam"
              ? ["timer", t.factTimeLimit, bundle.timeLimit === undefined ? "–" : t.duration(bundle.timeLimit)]
              : bundle.mode === "level"
                ? ["lock", b.toUnlock, typeof unlock === "number" ? `${num(unlock, lang)}%` : t.submit]
                : ["timer", b.timeInAll, limits.length > 0 ? t.duration(limits.reduce((n, s) => n + s, 0)) : "–"],
          ]}
        />
        {finished ? (
          <Finished store={store} xs={xs} picks={picks} />
        ) : (
          <section class="fm-home-papers" aria-labelledby="fm-home-papers">
            <div class="fm-home-papers-head">
              <h2 id="fm-home-papers">{b.papers}</h2>
              <span>{b.submittedOf(xs.filter((x) => x.done).length, xs.length)}</span>
            </div>
            <div class="fm-home-split">
              <fieldset class="fm-home-rows">
                <legend class="fm-sr">{b.papers}</legend>
                {xs.map((x) => {
                  const page = x.state.page;
                  const on = x === chosen;
                  const parts = page.sections.filter((sec) => sec.title !== null).length;
                  const name = b.paperTitle(x.n, page.title);
                  return (
                    <div key={x.id} class="fm-home-item">
                      <label
                        class="fm-home-row"
                        data-paper={x.id}
                        data-checked={on}
                        data-locked={x.locked ? "true" : undefined}
                      >
                        <input
                          type="radio"
                          class="fm-sr"
                          name="fm-home-paper"
                          checked={on}
                          onChange={() => {
                            store.chosen.value = x.id;
                          }}
                        />
                        <PaperRing x={x} />
                        <span class="fm-home-row-text">
                          <strong class="fm-cut" title={name}>
                            {name}
                          </strong>
                          <span class="fm-part-meta">
                            {[
                              t.questionsCount(quizCount(page)),
                              ...(points[x.n - 1] === undefined
                                ? []
                                : [t.pointsLabel(num(points[x.n - 1] ?? 0, lang))]),
                              ...(parts > 0 ? [t.partsCount(parts)] : []),
                            ].join(" · ")}
                          </span>
                        </span>
                        <span
                          class="fm-home-state"
                          data-state={x.locked ? "locked" : x.phase}
                          data-pass={x.pass ? "true" : undefined}
                        >
                          {x.locked ? (
                            <>
                              <b>{b.locked}</b>
                              <span>{x.why}</span>
                            </>
                          ) : x.part === null ? (
                            x.text
                          ) : (
                            <>
                              <span>{x.text}</span>
                              <span class="fm-home-part">{x.part}</span>
                            </>
                          )}
                        </span>
                      </label>
                      {phone && on ? detail(x) : null}
                    </div>
                  );
                })}
              </fieldset>
              {phone ? null : detail(chosen as PaperInfo)}
            </div>
          </section>
        )}
        <section class="fm-rules" aria-labelledby="fm-home-rules">
          <h2 id="fm-home-rules">{b.courseRules}</h2>
          <Cells rows={courseRows(t, store, lang)} />
        </section>
      </div>
      {store.screen.fullscreen.value ? null : <LicencesButton t={t} />}
      {first.shelf.value ? <MaterialsPanel t={t} state={first} /> : null}
      {running && asking ? <SittingDialog t={t} store={store} onClose={() => setAsking(false)} /> : null}
    </div>
  );
}
