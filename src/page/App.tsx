import { type ComponentChildren, Fragment } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { en, vi } from "../core/i18n";
import { AppearanceButton, AppearanceMenu, TextSize } from "./Appearance";
import type { PageQuestion, PageQuiz, PageSection } from "./data";
import { watchDock } from "./dock";
import { Icon, type IconName } from "./icons";
import { LicencesButton } from "./Licences";
import { MaterialsButton, MaterialsPanel } from "./Materials";
import { currentOf, sideForm } from "./map";
import { type Api, QuestionCard } from "./questions/Card";
import { Html, messagesFor, type PageMessages, Passage } from "./questions/shared";
import { RapidView } from "./RapidView";
import { ResultsCard } from "./ResultsCard";
import { focusQuestion, isRapid } from "./rapid";
import { dayOf } from "./replay";
import { limitOf, missedIds, num } from "./results";
import { Sidebar, SidebarButton } from "./Sidebar";
import { SubmitDialog } from "./SubmitDialog";
import { mixedPoints, quizCount, quizPoints, sectionPoints, wholeTime } from "./start";
import { compactParts, stampParts, statusFor } from "./status";
import { clockText, download, exportFor, type QuizState, type Store } from "./store";

/** The questions of the plan, in its order, with the section each belongs to; a section's run of questions is one group. */
function groupsOf(state: QuizState): { section: PageSection; questions: PageQuestion[] }[] {
  const owner = new Map<string, { section: PageSection; question: PageQuestion }>();
  for (const section of state.page.sections) {
    for (const question of section.questions) owner.set(question.id, { section, question });
  }
  const groups: { section: PageSection; questions: PageQuestion[] }[] = [];
  for (const id of state.attempt.value.plan.questions) {
    const found = owner.get(id);
    if (!found) continue;
    const last = groups.at(-1);
    if (last && last.section === found.section) last.questions.push(found.question);
    else groups.push({ section: found.section, questions: [found.question] });
  }
  return groups;
}

const minutes = (t: PageMessages, seconds: number): string => t.duration(seconds);

function Notice({ t, state }: { t: PageMessages; state: QuizState }) {
  return state.blocked.value ? (
    <p class="fm-notice" role="status" data-notice="storage">
      {t.storageBlocked}
    </p>
  ) : null;
}

/** The start screen's Focus mode checkbox: pressing Start then enters fullscreen (a page cannot, without a click). */
function FocusBox({ t, store }: { t: PageMessages; store: Store }) {
  const { available, wanted } = store.screen;
  if (!available.value) return null;
  return (
    <label class="fm-focus-box" data-checked={wanted.value}>
      <input
        type="checkbox"
        data-focus-box
        checked={wanted.value}
        onChange={(event) => {
          wanted.value = (event.currentTarget as HTMLInputElement).checked;
        }}
      />
      <span class="fm-choice-body">
        <strong>{t.focusMode}</strong>
        <span class="fm-detail">{t.focusModeDetail}</span>
      </span>
    </label>
  );
}

/** The facts tiles: questions and points always, the time limit and the pass mark when the quiz has them. */
function Facts({ t, page }: { t: PageMessages; page: PageQuiz }) {
  const tiles: { id: string; label: string; value: string; icon: IconName }[] = [
    {
      id: "questions",
      label: t.factQuestions,
      value: num(quizCount(page), page.uiLang),
      icon: "list",
    },
  ];
  const points = quizPoints(page);
  if (points !== undefined) {
    tiles.push({
      id: "points",
      label: t.pointsCell,
      value: num(points, page.uiLang),
      icon: "star",
    });
  }
  if (page.timeLimit !== undefined) {
    tiles.push({
      id: "time",
      label: t.factTimeLimit,
      value: t.duration(page.timeLimit),
      icon: "timer",
    });
  }
  if (page.passMark !== undefined) {
    tiles.push({
      id: "pass",
      label: t.factPassMark,
      value: `${num(page.passMark, page.uiLang)}%`,
      icon: "flag",
    });
  }
  return (
    <ul class="fm-start-facts">
      {tiles.map((tile) => (
        <li key={tile.id} class="fm-tile" data-fact={tile.id}>
          <span class="fm-label">
            <Icon name={tile.icon} size={15} />
            {tile.label}
          </span>
          <span class="fm-tile-value">{tile.value}</span>
        </li>
      ))}
    </ul>
  );
}

/** The rules cells: feedback, what happens at the deadline (timed quizzes), and whether the attempt is saved. */
function Rules({
  t,
  state,
  autosave,
  named,
}: {
  t: PageMessages;
  state: QuizState;
  autosave: boolean;
  /** the page holds several papers: each rules box is named for its paper, so that no two landmarks share a name */
  named: boolean;
}) {
  const page = state.page;
  const blocked = state.blocked.value;
  const cells: {
    id: string;
    icon: IconName;
    title: string;
    body: ComponentChildren;
  }[] = [
    page.feedback === "instant"
      ? {
          id: "feedback",
          icon: "speech",
          title: t.ruleFeedbackInstant,
          body: page.view === "rapid" ? t.ruleRapidInstantBody : t.ruleFeedbackInstantBody,
        }
      : {
          id: "feedback",
          icon: "speech",
          title: t.ruleFeedbackEnd,
          body: t.ruleFeedbackEndBody,
        },
  ];
  if (page.view === "rapid") {
    cells.push({ id: "view", icon: "list", title: t.ruleRapidTitle, body: t.ruleRapidBody });
  }
  if (page.timeLimit !== undefined) {
    cells.push({
      id: "timeout",
      icon: "timer",
      title: t.ruleTimeout,
      body: t.ruleTimeoutBody,
    });
  }
  cells.push(
    blocked
      ? {
          id: "saved",
          icon: "save",
          title: t.ruleNotSaved,
          body: (
            <span role="status" data-notice="storage">
              {t.storageBlocked}
            </span>
          ),
        }
      : {
          id: "saved",
          icon: "save",
          title: t.ruleSaved,
          body: autosave ? t.ruleSavedFileBody : t.ruleSavedBody,
        },
  );
  return (
    <section
      class="fm-rules"
      {...(named
        ? { "aria-label": `${t.rulesHeading}: ${page.title}` }
        : { "aria-labelledby": `${page.id}/rules-title` })}
    >
      <h2 id={`${page.id}/rules-title`}>{t.rulesHeading}</h2>
      <div class="fm-rules-box">
        {cells.map((cell) => (
          <div key={cell.id} class="fm-rule" data-rule={cell.id}>
            <strong>
              <Icon name={cell.icon} size={18} />
              {cell.title}
            </strong>
            <span>{cell.body}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** The part picker (the whole quiz pinned first, then the titled sections in a list of 5 visible rows). */
function Picker({ t, state }: { t: PageMessages; state: QuizState }) {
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
            <strong>{t.wholeQuiz}</strong> <span class="fm-recommend">{t.recommended}</span>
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

/** "Started 26 Oct · 13 of 32 answered · 21:18 left on the clock", or "... · 18:00 used" when untimed. */
function resumeLine(t: PageMessages, page: PageQuiz, resume: NonNullable<QuizState["resume"]["value"]>): string {
  const stamp = stampParts(resume.attempt.state.startedAt ?? "");
  const limit = limitOf(page, resume.attempt);
  return [
    ...(stamp === null ? [] : [t.startedOn(stamp.day, t.monthsShort[stamp.month - 1] ?? "")]),
    t.answeredOf(resume.answered, resume.total),
    limit === undefined ? t.clockUsed(clockText(resume.used)) : t.clockLeft(clockText(limit - resume.used)),
  ].join(" · ");
}

/** The banner of an attempt that can be continued: how far it got, Start over (which asks first) and Continue. */
function Resume({ t, state, store }: { t: PageMessages; state: QuizState; store: Store }) {
  const resume = state.resume.value;
  const dialog = useRef<HTMLDialogElement>(null);
  if (resume === null) return null;
  const id = state.page.id;
  // on a replay page the saved attempt is a Retry missed: the page still opens on the replay and offers it back
  const replaying = state.replay.value !== null;
  return (
    <div class="fm-resume-banner" data-resume-banner={replaying ? "retry" : undefined}>
      <div class="fm-resume-text">
        <strong>{replaying ? t.unfinishedRetry : t.unfinishedAttempt}</strong>
        <span class="fm-resume-line" data-resume>
          {resumeLine(t, state.page, resume)}
        </span>
      </div>
      <div class="fm-resume">
        <button type="button" class="fm-button" data-action="start-over" onClick={() => dialog.current?.showModal()}>
          {t.startOver}
        </button>
        <button
          type="button"
          class="fm-button fm-primary"
          data-action="continue"
          onClick={() => store.continueAttempt(id)}
        >
          {replaying ? t.continueRetry : t.continue}
        </button>
      </div>
      <dialog ref={dialog} class="fm-dialog" aria-labelledby={`${id}/over-title`}>
        <h2 id={`${id}/over-title`}>{t.startOverQuestion}</h2>
        <p>{t.startOverBody}</p>
        <div class="fm-dialog-actions">
          <button
            type="button"
            class="fm-button fm-primary"
            data-action="confirm-start-over"
            onClick={() => {
              dialog.current?.close();
              store.startOver(id);
            }}
          >
            {t.startOver}
          </button>
          <button type="button" class="fm-button" data-action="cancel" onClick={() => dialog.current?.close()}>
            {t.cancel}
          </button>
        </div>
      </dialog>
    </div>
  );
}
const CLOCK = /\d+:\d\d(?::\d\d)?/;
const FIRST_NUMBER = /\d+/;

/** A segment's text with its value in bold (the part's time in the warning colour), as the design has it. */
function Emphasis({ kind, text }: { kind: string; text: string }) {
  const found = (kind === "question" ? FIRST_NUMBER : CLOCK).exec(text);
  if (found === null || kind === "submitted" || kind === "taken" || kind === "flags") return <>{text}</>;
  const at = found.index;
  return (
    <span>
      {text.slice(0, at)}
      <b class={kind === "part" ? "fm-status-warn" : undefined}>{found[0]}</b>
      {text.slice(at + found[0].length)}
    </span>
  );
}

/** The status line: plain segments divided by thin rules, every value labelled. The timer is one of them, never hidden. */
function StatusLine({ t, state, store }: { t: PageMessages; state: QuizState; store: Store }) {
  const screen = store.screen;
  const segments = statusFor({
    page: state.page,
    attempt: state.attempt.value,
    elapsed: state.elapsed.value,
    sectionSeconds: state.sectionSeconds.value,
    current: state.current.value,
    fullscreenClock: screen.fullscreen.value ? screen.clock.value : null,
    replay: state.replay.value !== null,
    ...(isRapid(state.page, state.attempt.value.phase) ? { moved: state.moved.value } : {}),
  });
  return (
    <ul class="fm-status" aria-label={t.statusLabel}>
      {segments.map((segment) => (
        <li
          key={segment.kind}
          class="fm-status-seg"
          data-seg={segment.kind}
          data-timer={segment.kind === "time" ? "" : undefined}
        >
          {segment.kind === "progress" ? (
            <>
              <span>{segment.text}</span>
              <progress
                class="fm-progress"
                max={segment.max}
                value={segment.value}
                aria-label={segment.text}
                data-progress
              />
              <b>{segment.percent}%</b>
            </>
          ) : (
            <Emphasis kind={segment.kind} text={segment.text} />
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * The start screen's bar (the Start board's `<header>`): the version on the left, A− / A+ and Appearance on the right.
 * The same controls and menu as the docked top bar, on the same look. Under `look: locked` there is no Appearance
 * and no menu; A− / A+ stay. It scrolls with the page: it is not docked. The board's "Practice quiz" is not carried
 * by the page, so the line holds only the version.
 */
function StartBar({ t, state, store }: { t: PageMessages; state: QuizState; store: Store }) {
  return (
    <div class="fm-startbar-wrap">
      <div class="fm-startbar" data-startbar>
        <span class="fm-startbar-line">
          {t.replayVersion} <code>{state.page.hash.slice(0, 4)}</code>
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

/** Focus mode's button: fullscreen through the browser, labelled and pressed as the page really is. */
function FocusButton({ t, store, rapid }: { t: PageMessages; store: Store; rapid: boolean }) {
  const { available, fullscreen } = store.screen;
  if (!available.value) return null;
  const phone = store.screen.phone.value;
  const label = fullscreen.value ? t.focusModeOn : t.focusMode;
  return (
    <button
      type="button"
      class={phone ? "fm-button fm-icon-button" : "fm-button"}
      data-action="focus-mode"
      aria-pressed={fullscreen.value}
      aria-label={phone ? label : undefined}
      title={phone ? label : undefined}
      onClick={() => {
        store.fullscreen();
        // the rapid view's Enter commits: it must not find the focus left on this button, where it would press it again
        if (rapid) focusQuestion();
      }}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
      </svg>
      {phone ? null : label}
    </button>
  );
}

/**
 * The docked block: the top bar (title, Focus mode, Submit), the status line under it and, after Submit, the review
 * filter. The live region for "5 minutes left" sits here too (the visible text is not live).
 */
function Dock({
  t,
  state,
  store,
  api,
  children,
}: {
  t: PageMessages;
  state: QuizState;
  store: Store;
  api: Api;
  children?: ComponentChildren;
}) {
  const answering = state.attempt.value.phase === "answering";
  // `quiz grade --web`'s frame (G103): no bar and no status line, so the page starts at the Replay banner
  const grader = state.replay.value?.grader === true;
  // Submit asks first; a deadline that passes submits with no dialog (the phase changes and the dialog goes)
  const [asking, setAsking] = useState(false);
  const dock = useRef<HTMLDivElement>(null);
  // the sidebar and the cards' scroll margin sit below the docked block, whatever height it wraps to
  useEffect(() => {
    const el = dock.current;
    const quiz = el?.parentElement;
    if (!el || !quiz) return;
    return watchDock(el, quiz);
  }, []);
  const phone = store.screen.phone.value;
  const screen = store.screen;
  const line = phone
    ? compactParts({
        page: state.page,
        attempt: state.attempt.value,
        elapsed: state.elapsed.value,
        sectionSeconds: state.sectionSeconds.value,
        current: state.current.value,
        fullscreenClock: screen.fullscreen.value ? screen.clock.value : null,
        replay: state.replay.value !== null,
        rapid: isRapid(state.page, state.attempt.value.phase),
        ...(isRapid(state.page, state.attempt.value.phase) ? { moved: state.moved.value } : {}),
      })
    : [];
  return (
    <div class="fm-dock" data-dock data-phone={phone ? "true" : undefined} ref={dock}>
      {grader ? null : (
        <div class="fm-topbar">
          {phone ? (
            <>
              <h1 class="fm-sr">{state.page.title}</h1>
              <span class="fm-phone-line" data-compact>
                {line.map((part, i) => (
                  <Fragment key={part.kind}>
                    {i > 0 ? " · " : null}
                    <span class="fm-phone-seg">
                      <Emphasis kind={part.kind === "progress" ? "question" : part.kind} text={part.text} />
                    </span>
                  </Fragment>
                ))}
              </span>
            </>
          ) : (
            <h1 class="fm-title">{state.page.title}</h1>
          )}
          <div class="fm-topbar-actions">
            <SidebarButton t={t} state={state} store={store} />
            <FocusButton t={t} store={store} rapid={isRapid(state.page, state.attempt.value.phase)} />
            {phone ? null : <TextSize t={t} store={store} />}
            {store.look.locked && !phone ? null : <AppearanceButton t={t} store={store} />}
            {answering ? (
              <button type="button" class="fm-button fm-primary" data-action="submit" onClick={() => setAsking(true)}>
                {t.submit}
              </button>
            ) : null}
          </div>
        </div>
      )}
      {phone || grader ? null : <StatusLine t={t} state={state} store={store} />}
      <p class="fm-sr" role="status" aria-live="polite">
        {state.said.value}
      </p>
      {children}
      {grader || (store.look.locked && !phone) ? null : <AppearanceMenu t={t} store={store} />}
      {answering && asking ? (
        <SubmitDialog
          t={t}
          state={state}
          store={store}
          onClose={() => setAsking(false)}
          onSubmit={() => {
            setAsking(false);
            api.submit();
          }}
        />
      ) : null}
    </div>
  );
}

/**
 * The banner of a replay (`quiz replay`), under the status line: "Replay · Attempt of 20 Oct 2026 · version a3f9 ·
 * grades from the report of 21 Oct", or "grades pending" when the page has none.
 */
function ReplayBanner({ t, state }: { t: PageMessages; state: QuizState }) {
  const replay = state.replay.value;
  if (replay === null) return null;
  const { startedAt, submittedAt } = state.attempt.value.state;
  const attemptDay = dayOf(startedAt ?? submittedAt);
  const gradesDay = dayOf(replay.grades?.at);
  const month = (n: number): string => t.monthsShort[n - 1] ?? "";
  return (
    <div class="fm-replay-banner" data-replay-banner>
      <Icon name="replay" size={18} />
      <strong class="fm-replay-label">{t.replayLabel}</strong>
      <span class="fm-replay-line">
        {attemptDay === null ? null : (
          <>{t.replayAttemptOf(attemptDay.day, month(attemptDay.month), attemptDay.year)} · </>
        )}
        {t.replayVersion} <code>{state.page.hash.slice(0, 4)}</code> ·{" "}
        {replay.grades === null
          ? t.replayGradesPending
          : gradesDay === null
            ? t.replayGradesGiven
            : t.replayGradesFrom(gradesDay.day, month(gradesDay.month))}
      </span>
    </div>
  );
}

/** All · Missed · Flagged, under the results card. The choice is not stored. */
function Filter({ t, state, missed, flagged }: { t: PageMessages; state: QuizState; missed: number; flagged: number }) {
  const all = state.attempt.value.plan.questions.length;
  const chosen = state.filter.value;
  const options = [
    { id: "all", label: t.filterAll, count: all, title: undefined },
    { id: "missed", label: t.filterMissed, count: missed, title: t.missedHint },
    { id: "flagged", label: t.filterFlagged, count: flagged, title: undefined },
  ] as const;
  return (
    <fieldset class="fm-filter">
      <legend class="fm-sr">{t.filterLabel}</legend>
      <div class="fm-filter-group">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            class="fm-filter-button"
            data-filter={o.id}
            aria-pressed={chosen === o.id}
            title={o.title}
            onClick={() => {
              state.filter.value = o.id;
            }}
          >
            {o.label} <span class="fm-filter-count">{o.count}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function QuizView({
  state,
  api,
  store,
  first,
  last,
}: {
  state: QuizState;
  api: Api;
  store: Store;
  first: boolean;
  last: boolean;
}) {
  const { page } = state;
  const t = messagesFor(page);
  const attempt = state.attempt.value;
  const graded = state.graded.value;
  const started = attempt.phase !== "start";
  const phone = store.screen.phone.value;
  // the grader's frame (G103) has no sidebar: the form's own is the only one
  const grader = state.replay.value?.grader === true;
  const materials = page.materials !== undefined && page.materials.length > 0;
  // the rapid view while answering: the sidebar holds the materials, and a quiz without any has no sidebar
  const rapid = isRapid(page, attempt.phase) && !grader;
  const sidebarOpen = state.sidebar.value && !grader && !(rapid && !materials);
  const form = sideForm(page, attempt.phase, phone);
  const wide =
    !phone &&
    started &&
    sidebarOpen &&
    (form === "stacked" || form === "materials" || (form === "tabs" && state.side.value === "materials"));
  // on a phone an open sidebar takes the screen: what is under it is not there (the start screen's Materials pop-up is a modal dialog)
  const covered = phone && started && sidebarOpen;
  let number = 0;
  const missed = graded ? new Set(missedIds(graded)) : new Set<string>();
  const flaggedIds = new Set(attempt.state.flagged.filter((id) => attempt.plan.questions.includes(id)));
  const filter = attempt.phase === "submitted" ? state.filter.value : "all";
  // the card the status line and the map call current; none after Submit and none in Focus mode
  const currentId =
    attempt.phase === "answering" && !store.screen.fullscreen.value
      ? currentOf(attempt.plan.questions, state.current.value)
      : null;
  const shown = (id: string): boolean =>
    filter === "all" || (filter === "missed" ? missed.has(id) : flaggedIds.has(id));

  return (
    <section class="fm-quiz" id={page.id} data-phase={attempt.phase} data-quiz={page.id}>
      {started ? (
        <Dock t={t} state={state} store={store} api={api}>
          {state.replay.value !== null ? <ReplayBanner t={t} state={state} /> : null}
          {attempt.phase === "submitted" ? (
            <Filter t={t} state={state} missed={missed.size} flagged={flaggedIds.size} />
          ) : null}
        </Dock>
      ) : null}
      {!started && first ? <StartBar t={t} state={state} store={store} /> : null}
      <div class="fm-body" data-side={started && sidebarOpen ? "open" : "closed"} data-wide={wide ? "true" : undefined}>
        <div
          class="fm-main"
          data-covered={covered ? "true" : undefined}
          inert={covered}
          aria-hidden={covered ? "true" : undefined}
        >
          {attempt.phase === "start" || state.replay.value !== null ? (
            <Resume t={t} state={state} store={store} />
          ) : null}
          {!started ? (
            <header class="fm-header">
              <h1>{page.title}</h1>
              {page.descriptionHtml !== null ? <Html html={page.descriptionHtml} class="fm-description" /> : null}
            </header>
          ) : null}
          {attempt.phase === "start" ? (
            <>
              {store.plan !== undefined ? (
                <p class="fm-plan" data-plan={store.plan.source}>
                  <strong>{(page.uiLang === "vi" ? vi : en).report.source.missed}</strong>
                  {` · ${store.plan.questions.length}`}
                </p>
              ) : null}
              <Facts t={t} page={page} />
              {state.resume.value === null && store.section === undefined && store.plan === undefined ? (
                <Picker t={t} state={state} />
              ) : null}
              <Rules t={t} state={state} autosave={store.autosave} named={store.bundle !== null} />
              <FocusBox t={t} store={store} />
              {state.resume.value === null ? (
                <div class="fm-start">
                  <button
                    type="button"
                    class="fm-button fm-primary fm-start-button"
                    data-action="start"
                    onClick={() => api.start()}
                  >
                    {t.start}
                  </button>
                  {materials ? <MaterialsButton t={t} state={state} /> : null}
                  <span class="fm-clock-note">{materials ? t.clockStartsMaterials : t.clockStarts}</span>
                </div>
              ) : null}
            </>
          ) : null}
          {attempt.phase === "answering" ? <Notice t={t} state={state} /> : null}
          {attempt.phase === "submitted" ? (
            <>
              {attempt.state.timedOut ? (
                <p class="fm-notice" role="status" data-notice="timed-out">
                  {t.timedOutNote}
                </p>
              ) : null}
              {graded ? (
                <ResultsCard
                  page={page}
                  state={state}
                  graded={graded}
                  onDownload={() => {
                    const file = exportFor(state, new Date(), store.bundleStamp());
                    download(file.name, file.text);
                  }}
                  onNew={() => store.newAttempt(page.id)}
                  onRetry={() => store.retry(page.id)}
                  replaying={state.replay.value !== null}
                  grader={grader}
                  served={store.served}
                  delivery={state.delivery.value}
                />
              ) : null}
            </>
          ) : null}
          {rapid ? (
            <RapidView state={state} api={api} store={store} />
          ) : (
            <div class="fm-questions" hidden={!started}>
              {groupsOf(state).map(({ section, questions }) => (
                <section
                  class="fm-section"
                  key={section.id}
                  hidden={!questions.some((q) => shown(q.id))}
                  id={section.title !== null ? `${page.id}/${section.id}` : undefined}
                >
                  {section.title !== null ? (
                    <h2>
                      {section.title}
                      {section.time !== undefined ? (
                        <span class="fm-section-time"> · {t.suggestedTime(minutes(t, section.time))}</span>
                      ) : null}
                    </h2>
                  ) : null}
                  {section.introHtml !== "" ? <Html html={section.introHtml} class="fm-intro" /> : null}
                  {section.passageHtml !== undefined ? (
                    <Passage
                      html={section.passageHtml}
                      label={store.bundle === null ? t.passage : `${t.passage}: ${page.title}`}
                    />
                  ) : null}
                  {questions.map((question) => {
                    number += 1;
                    return (
                      <QuestionCard
                        key={question.id}
                        state={state}
                        api={api}
                        question={question}
                        number={number}
                        current={question.id === currentId}
                        hidden={!shown(question.id)}
                        changed={store.changed.has(question.id)}
                      />
                    );
                  })}
                </section>
              ))}
            </div>
          )}
        </div>
        {/* the page's foot, after the last question; Focus mode shows nothing but the quiz: no button, no tab stop */}
        {last && !store.screen.fullscreen.value ? <LicencesButton t={t} /> : null}
        {started && sidebarOpen ? <Sidebar t={t} state={state} store={store} /> : null}
        {attempt.phase === "start" && materials && state.shelf.value ? <MaterialsPanel t={t} state={state} /> : null}
      </div>
    </section>
  );
}

export function App({ store }: { store: Store }) {
  return (
    <main class="fm-page">
      {[...store.quizzes.values()].map((state, index, all) => {
        const id = state.page.id;
        const api: Api = {
          dispatch: (action) => store.dispatch(id, action),
          start: () => {
            // inside the click: a browser allows fullscreen only after a gesture
            if (store.screen.wanted.value && store.screen.available.value) store.fullscreen(true);
            // the start bar's menu stays behind: the docked bar opens without it
            store.look.menu.value = false;
            // the questions open at the top: the page does not keep the start screen's scroll (Start sits at its end)
            window.scrollTo(0, 0);
            store.start(id, { part: state.part.value });
          },
          submit: () => store.submit(id),
          flag: (questionId) => store.dispatch(id, { type: "flag", question: questionId }),
          check: (questionId) => store.check(id, questionId),
          focus: (questionId) => store.focus(id, questionId),
        };
        return (
          <QuizView
            key={id}
            state={state}
            api={api}
            store={store}
            first={index === 0}
            last={index === all.length - 1}
          />
        );
      })}
    </main>
  );
}
