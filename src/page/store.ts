import { computed, type ReadonlySignal, type Signal, signal } from "@preact/signals";
import type { Attempt, Plan, Results } from "../core/attempt";
import { resultsOf, sittingOf } from "../core/attempt/serialise";
import { FAMILIES } from "../core/font-families";
import type { FontId } from "../core/fonts";
import { type Graded, type GradedQuestion, grade } from "../core/grade";
import { planFor } from "../core/plan";
import { type Choice, isChoice, shownTheme, type ThemeName } from "../core/themes";
import { fragmentOf, isOpen, opens, paperOfFragment } from "./bundle/logic";
import { pageCatalog } from "./catalog";
import { type KeyBlob, openKey, type PageBundle, type PageData, type PageQuiz, type PageReplay } from "./data";
import { createEvents, type Events } from "./events";
import { DEFAULT_SIZE, sizeOf, stepSize } from "./look";
import { currentOf } from "./map";
import { checkable, firstOpen } from "./rapid";
import { type Action, newAttempt, reduce } from "./reducer";
import { replayAttempt } from "./replay";
import { limitOf, missedIds } from "./results";
import {
  attemptKey,
  bundleKey,
  isReplayKey,
  lookKey,
  quizPrefix,
  readList,
  readLook,
  readSaved,
  replayAttemptKey,
  type Saved,
  type Saver,
  SITTING,
  saverOver,
  saveText,
  sidebarKey,
  sidebarStart,
  sittingKey,
} from "./saved";
import { drawSeed } from "./seed";

/** An autosaved attempt that can be continued: how far it got, for the start screen. */
export type Resume = {
  attempt: Attempt;
  startMs: number | null;
  answered: number;
  total: number;
  used: number;
  /** the rapid view: the questions committed or skipped */
  moved: string[];
};

/** One quiz on the page: its data, its Attempt and, after Submit, its score. Nothing here is global (seam 2). */
export type QuizState = {
  page: PageQuiz;
  attempt: Signal<Attempt>;
  graded: Signal<Graded | null>;
  key: Signal<KeyBlob | null>;
  /** when the attempt started, in milliseconds: the deadline of a timed quiz counts from here */
  startedAt: number | null;
  /** the part chosen on the start screen: a section's id, or null for the whole quiz */
  part: Signal<string | null>;
  /** an autosaved attempt in progress, offered as Continue on the start screen */
  resume: Signal<Resume | null>;
  /** true once the browser has refused to save: the page works, without resume, and says so */
  blocked: Signal<boolean>;
  /** seconds on the clock, for the timer line */
  elapsed: Signal<number>;
  /** what a polite live region says: "5 minutes left" */
  said: Signal<string>;
  /** `feedback: instant`: the result of each checked question, by id */
  checks: Signal<Record<string, GradedQuestion>>;
  /** `quiz replay`: the attempt on show is the replayed one (null on a built page, and after Retry missed) */
  replay: Signal<PageReplay | null>;
  /** the review filter under the results card; not stored */
  filter: Signal<"all" | "missed" | "flagged">;
  /** the question the learner last focused or answered; null before any (the status line then names the first) */
  current: Signal<string | null>;
  /** the rapid view: the questions committed or skipped, in order. Saved beside the attempt, never in it. */
  moved: Signal<string[]>;
  /** seconds spent in each section so far, as the clock counts them (the attempt's copy is saved every 5 seconds) */
  sectionSeconds: Signal<Record<string, number>>;
  /** the sidebar is open (the question map) */
  sidebar: Signal<boolean>;
  /** the parts the learner opened or closed in the map, by section id; a part not here is open when it holds the current question. Not stored. */
  mapOpen: Signal<Record<string, boolean>>;
  /** the part chosen in the stacked sidebar's tab list; null follows the part that holds the current question. Not stored. */
  miniPart: Signal<string | null>;
  /** the tab the sidebar opens at after Submit (a quiz with materials); not stored */
  side: Signal<"questions" | "materials">;
  /** the sheet shown in every place that shows sheets, by index; for the page's life, never in the attempt */
  sheet: Signal<number>;
  /** the start screen's Materials panel is open */
  shelf: Signal<boolean>;
  /** a served page: whether the server took the submitted attempt (the module says so through `sent` and `send-failed`) */
  delivery: Signal<"waiting" | "sent" | "failed">;
  /** a bundle's paper: the sitting its attempt began in (G22), which its export carries; null before Start */
  sitting: string | null;
};

/** The browser's screen, for Focus mode: set once the page is running, never at build */
export type Screen = {
  /** `document.fullscreenEnabled`: false at build, and where the browser has no fullscreen for pages */
  available: Signal<boolean>;
  /** the page is fullscreen right now */
  fullscreen: Signal<boolean>;
  /** the start screen's Focus mode checkbox */
  wanted: Signal<boolean>;
  /** the local time as `14:05`, for the status line in fullscreen */
  clock: Signal<string>;
  /** the window is below 760 px wide: the phone's top bar and full-screen sidebar (`PHONE_QUERY`) */
  phone: Signal<boolean>;
};

/** The page's look (TECHNICAL_DESIGN.md, section 8, "The look: recommended or locked"): the theme and its menu. */
export type Look = {
  /** the quiz's recommended theme */
  quiz: Choice;
  /** `look: locked`: no menu, and a stored choice is ignored (not deleted) */
  locked: boolean;
  /** the learner's stored choice; null: the quiz's. Always null when locked. */
  chosen: Signal<Choice | null>;
  /** what the device says: dark colours preferred, more contrast preferred */
  device: Signal<{ dark: boolean; more: boolean }>;
  /** the Appearance menu is open */
  menu: Signal<boolean>;
  /** the theme the page shows now */
  shown: ReadonlySignal<ThemeName>;
  /** the quiz's `font` */
  quizFont: FontId;
  /** the fonts the page offers, `system` first; with one, the menu has no Font row */
  fonts: readonly FontId[];
  /** the learner's stored font; null: the quiz's. Always null when locked. */
  chosenFont: Signal<FontId | null>;
  /** the font the page shows now: the choice if the page still offers it, else the quiz's */
  font: ReadonlySignal<FontId>;
  /** the learner picks a font (the quiz's own, like null, drops the stored choice) */
  pickFont(font: FontId | null): void;
  /** the text size in px (one of five; 17 is the default). Kept under both `free` and `locked`. */
  size: Signal<number>;
  /** one step smaller (-1) or larger (1); stays at the ends */
  step(direction: -1 | 1): void;
  /** back to the default text size, stored like a step */
  resetSize(): void;
  /** Default look: the quiz's theme and the default text size */
  reset(): void;
  /** reads the stored look (once; `restore` and the page's first step both call it) */
  load(): void;
  /** the learner picks a theme (the quiz's own, like null, drops the stored choice); null resets to the quiz's */
  pick(choice: Choice | null): void;
};

/** The phone layout's one media query; the CSS repeats it (`max-width: 759px`). */
export const PHONE_QUERY = "(max-width: 759px)";

export type StartOptions = { part?: string | null; seed?: string; now?: Date };

export type Store = {
  events: Events;
  /** the page is served by `quiz serve` (`PageData.served`) */
  served: boolean;
  /** the attempt lives in a file the server keeps, not in the browser's storage (`PageData.autosave`) */
  autosave: boolean;
  /** `serve --section`: the one section the page offers (its id) */
  section: string | undefined;
  /** `library take --missed`: Start makes this plan; the questions whose text changed since they were missed */
  plan: { source: "missed"; questions: string[] } | undefined;
  changed: ReadonlySet<string>;
  screen: Screen;
  look: Look;
  /** `Map<QuizId, Attempt>` (TECHNICAL_DESIGN.md, seam 2), with the rest of each quiz's state beside it */
  quizzes: Map<string, QuizState>;
  /** the papers are one bundle (`PageData.bundle`); null on a page of one quiz */
  bundle: PageBundle | null;
  /**
   * What a paper's export carries (`results-v2`'s `bundle`): the bundle's hash and the sitting the paper's attempt began
   * in (the current one, minted here if the page has none yet). Null outside a bundle.
   */
  bundleStamp(quizId: string): { hash: string; sitting: string } | null;
  /** a bundle page: the paper on show, or null for the course's home ("Moving between papers") */
  paper: Signal<string | null>;
  /** the home: the paper chosen in the list (null: the open paper, else the first not started) */
  chosen: Signal<string | null>;
  /** the sidebar's paper list is open */
  paperList: Signal<boolean>;
  /** the paper whose map the sidebar shows; null: the paper on show */
  mapPaper: Signal<string | null>;
  /** `level`: the papers whose submit opened the next one, kept in the page's storage */
  reached: Signal<string[]>;
  /** the paper last shown, for the home's banner; null before any */
  last: string | null;
  /** the papers submitted in the current sitting (section 4, G22), kept in the page's storage */
  submitted: Signal<string[]>;
  /**
   * The current sitting's results, by quiz id: each paper's last submit in it that is not a Retry missed, which never
   * changes the sitting (G23). Kept in the page's storage; the finished course and the overall card read it.
   */
  record: Signal<Record<string, Saved>>;
  /** every paper of the current sitting is submitted, or the `exam` sitting has ended: the finished course (G18) */
  finished: ReadonlySignal<boolean>;
  /** `exam`: the sitting has started and has not ended (Submit all, or the deadline) */
  running: ReadonlySignal<boolean>;
  /** whether a paper's attempt is the `exam` sitting's (not a Retry missed after it, which is untimed practice) */
  inSitting(quizId: string): boolean;
  /** a paper's result in the current sitting, graded: its record, else its submitted attempt; null before one */
  result(quizId: string): { attempt: Attempt; graded: Graded } | null;
  /**
   * `exam`, Start on the home (G5): a new sitting, every paper new and started at once on the one deadline, and the
   * first paper shown.
   */
  startSitting(now?: Date): void;
  /** `exam`, Take the sitting again (G39): a new sitting, every paper new, back on the home with the sitting not started */
  newSitting(): void;
  /** `exam`, Submit all (G6): every paper of the sitting is submitted together, and the home shows the overall card */
  submitAll(now?: Date): void;
  /** Take again from the finished course (G36): the paper starts at once, a new sitting with it, and shows */
  again(quizId: string): void;
  /**
   * Shows a paper, or the home (null), and writes the fragment (`#<quiz id>`, G25). A paper not started, or locked,
   * shows as the home's chosen paper: it has no start screen of its own (G24). `write` false: the fragment is the
   * browser's (Back), and one that names no paper to show is replaced, not added to the history.
   */
  go(paper: string | null, write?: boolean): void;
  /** `level`: whether a paper can be opened (always under the other modes) */
  unlocked(quizId: string): boolean;
  dispatch(quizId: string, action: Action): void;
  /** Start: draws a seed and the plan (the whole quiz, or the one `part`). A `Date` stands for `{ now }`. */
  start(quizId: string, options?: StartOptions | Date): void;
  submit(quizId: string, now?: Date): void;
  /** Check one answered question (`feedback: instant`): its result shows and its answer locks */
  check(quizId: string, questionId: string): void;
  /**
   * The rapid view: Next, or Enter, on the open question. It needs an answer (Enter on an empty one does nothing). Under
   * `feedback: instant` the first press checks the question; the next, and every press under `end`, moves on. The last
   * question submits at once, with no dialog: nothing is left to change.
   */
  advance(quizId: string): void;
  /** The rapid view: Skip. The open question is left unanswered and the view moves on, as `advance` does. */
  skip(quizId: string): void;
  /** Retry missed: a new attempt of this plan's missed questions, with a fresh seed, replacing the saved one */
  retry(quizId: string, seed?: string): void;
  /** the learner is on this question: its section gets the time that follows */
  focus(quizId: string, questionId: string): void;
  /** Opens, closes or (without `open`) toggles a quiz's sidebar, and stores the choice. */
  sidebar(quizId: string, open?: boolean): void;
  /** the quiz the sidebar keys act on: the first one that has started */
  sidebarTarget(): string | null;
  /** Focus mode: fullscreen on, off or toggled. A refused request is ignored. */
  fullscreen(on?: boolean): void;
  /** reads what was saved: a submitted attempt shows its results, one in progress is offered as Continue */
  restore(): void;
  continueAttempt(quizId: string): void;
  /** discards the autosaved attempt in progress */
  startOver(quizId: string): void;
  /** clears a submitted attempt and goes back to the start screen */
  newAttempt(quizId: string): void;
  /** moves every clock to `now` (ms); the interval of `run` calls it each second */
  tick(now?: number): void;
  /** starts the clock: a tick each second, and saving when the page is hidden or left. Returns what stops it. */
  run(): () => void;
};

/** What the store needs from its surroundings; the defaults are the browser's. */
export type Deps = {
  events?: Events;
  now?: () => number;
  /** where to save; absent: nothing is saved (the build, tests) */
  storage?: () => Storage | null | undefined;
  /** random bytes for the seed */
  bytes?: (n: number) => Uint8Array;
  /** the window width, for the sidebar's first state; the default is `window.innerWidth` */
  width?: () => number;
  /** a bundle page's fragment; the default is the window's `location` */
  location?: { hash: string; replace(url: string): void };
};

const pad = (n: number): string => String(n).padStart(2, "0");

/** The learner's local time as the page writes it into results: `2026-10-23T16:02:00` (no zone). */
export function localIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** The local time of day as `14:05`. */
const clockOf = (ms: number): string => {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** `YYYYMMDD-HHMMSS` in the learner's local time, for the export's file name. */
export function localStamp(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

/** `04:10` (minutes padded), or `1:02:03` from an hour on. */
export function clockText(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h > 0 ? `${h}:` : ""}${pad(m)}:${pad(s % 60)}`;
}

/** The clock of one attempt: what is counted, and where it goes. */
type Run = {
  startMs: number;
  /** untimed: the visible milliseconds so far, and when they were last added */
  ms: number;
  lastMs: number;
  visible: boolean;
  /** seconds counted so far */
  counted: number;
  /** the section the seconds go to */
  section: string;
  sectionTime: Record<string, number>;
  /** the "N minutes left" announcements already made */
  fired: Set<number>;
};

/** Seconds left at which a polite announcement is made (minutes: 5, then 1). */
const ANNOUNCE = [300, 60];
/** The attempt is saved every this many seconds of the clock. */
const SAVE_EVERY = 5;

export function createStore(data: PageData, deps: Deps = {}): Store {
  const events = deps.events ?? createEvents();
  const now = deps.now ?? (() => Date.now());
  const bytes = deps.bytes;
  const quizzes = new Map<string, QuizState>();
  const screen: Screen = {
    available: signal(false),
    fullscreen: signal(false),
    wanted: signal(data.focus === true),
    clock: signal(clockOf(now())),
    phone: signal(false),
  };
  const first = data.quizzes[0] as PageQuiz;
  const bundle = data.bundle ?? null;
  /**
   * The identity a paper's storage keys are made from (TECHNICAL_DESIGN.md, foundation 2): inside a bundle the quiz id
   * sits under the bundle's, so the same quiz on its own page and in a bundle never resume each other's attempt. `/`
   * cannot be in a quiz id, so no single quiz's prefix is a bundle paper's prefix. A single-quiz page's keys do not change.
   */
  const keyed = (page: Pick<PageQuiz, "id" | "hash">): Pick<PageQuiz, "id" | "hash"> =>
    bundle === null ? page : { id: `${bundle.id}/${page.id}`, hash: page.hash };
  const look: Look = (() => {
    const quiz = data.theme ?? "auto";
    const locked = data.look === "locked";
    const chosen = signal<Choice | null>(null);
    const quizFont: FontId = data.font ?? "system";
    const fonts: readonly FontId[] = data.fonts ?? ["system"];
    const chosenFont = signal<FontId | null>(null);
    const device = signal({ dark: false, more: false });
    const size = signal(DEFAULT_SIZE);
    let loaded = false;
    /** writes the look object with `patch` applied (a null value drops the field); an empty object is removed */
    const write = (patch: Record<string, unknown>): void => {
      if (saver === null) return;
      const next: Record<string, unknown> = { ...readLook(saver.get(lookKey(keyed(first)))), ...patch };
      for (const [k, v] of Object.entries(patch)) if (v === null) delete next[k];
      if (Object.keys(next).length === 0) saver.remove(lookKey(keyed(first)));
      else saver.set(lookKey(keyed(first)), JSON.stringify(next));
    };
    const pick = (choice: Choice | null): void => {
      if (locked) return;
      if (choice === quiz) choice = null;
      chosen.value = choice;
      write({ theme: choice });
    };
    const pickFont = (font: FontId | null): void => {
      if (locked) return;
      if (font === quizFont || (font !== null && !fonts.includes(font))) font = null;
      chosenFont.value = font;
      write({ font });
    };
    const setSize = (next: number): void => {
      size.value = next;
      write({ size: next === DEFAULT_SIZE ? null : next });
    };
    return {
      quiz,
      locked,
      chosen,
      device,
      size,
      quizFont,
      fonts,
      chosenFont,
      font: computed(() =>
        chosenFont.value !== null && fonts.includes(chosenFont.value) ? chosenFont.value : quizFont,
      ),
      pickFont,
      menu: signal(false),
      shown: computed(() => shownTheme(chosen.value ?? quiz, device.value)),
      load() {
        if (loaded || saver === null) return;
        loaded = true;
        const stored = readLook(saver.get(lookKey(keyed(first))));
        size.value = sizeOf(stored.size);
        // under `look: locked` the stored theme is ignored (not deleted); the size is applied
        if (!locked && isChoice(stored.theme)) chosen.value = stored.theme;
        // a stored font the page no longer offers is ignored (the quiz's font stands in); kept in storage
        if (!locked && typeof stored.font === "string" && stored.font in FAMILIES) {
          const id = stored.font as FontId;
          if (fonts.includes(id) && id !== quizFont) chosenFont.value = id;
        }
      },
      pick,
      step: (direction) => setSize(stepSize(size.value, direction)),
      resetSize: () => setSize(DEFAULT_SIZE),
      reset() {
        pick(null);
        pickFont(null);
        setSize(DEFAULT_SIZE);
      },
    };
  })();
  const runs = new Map<string, Run>();
  /** the section of every question, per quiz */
  const sectionOf = new Map<string, Map<string, string>>();
  // under `serve --autosave` the file is the one copy of the attempt: the browser's storage is not used
  // the frame of `quiz grade --web` (`PageReplay.grader`) reads and writes nothing: the form sets its look (G103)
  const grader = data.quizzes.some((q) => q.replay?.grader === true);
  const stored: Saver | null =
    deps.storage && data.autosave !== true
      ? saverOver(deps.storage, () => {
          for (const state of quizzes.values()) state.blocked.value = true;
        })
      : null;
  const saver: Saver | null = grader ? null : stored;

  // a bundle has one set of materials (G19), carried once, by its first paper: every paper shows it, at one sheet
  const sheet = signal(0);
  for (const given of data.quizzes) {
    const shared = bundle === null || first.materials === undefined ? given : { ...given, materials: first.materials };
    // under `exam` every paper runs on the sitting's clock (G5): the bundle's `time_limit`, one deadline for all
    const page =
      bundle?.mode !== "exam"
        ? shared
        : bundle.timeLimit === undefined
          ? (({ timeLimit: _none, ...rest }) => rest)(shared)
          : { ...shared, timeLimit: bundle.timeLimit };
    const ids = page.sections.flatMap((s) => s.questions.map((q) => q.id));
    sectionOf.set(page.id, new Map(page.sections.flatMap((s) => s.questions.map((q) => [q.id, s.id] as const))));
    quizzes.set(page.id, {
      page,
      sitting: null,
      // before Start the plan is a stand-in: every question, in the data's order
      attempt: signal(newAttempt(page.hash, { source: "full", questions: ids })),
      graded: signal(null),
      replay: signal(null),
      key: signal(null),
      startedAt: null,
      // `serve --section`: the page offers this one part and Start plans it
      part: signal(data.section ?? null),
      resume: signal(null),
      blocked: signal(false),
      elapsed: signal(0),
      said: signal(""),
      checks: signal({}),
      filter: signal("all"),
      current: signal(null),
      moved: signal([]),
      sectionSeconds: signal({}),
      sidebar: signal(false),
      mapOpen: signal({}),
      miniPart: signal(null),
      side: signal("questions"),
      sheet: bundle === null ? signal(0) : sheet,
      shelf: signal(false),
      delivery: signal("waiting"),
    });
  }
  const ids = data.quizzes.map((q) => q.id);
  const paper = signal<string | null>(null);
  const chosen = signal<string | null>(null);
  const paperList = signal(false);
  const mapPaper = signal<string | null>(null);
  const reached = signal<string[]>([]);
  /**
   * A bundle's sitting (section 4, G22): an id kept in the page's storage. Under `free` and `level` a new one begins
   * when every paper has been submitted in the current one and the learner starts a paper again; a paper retaken
   * before then keeps it. `done` is the papers submitted in the current sitting.
   */
  let sitting: string | null = null;
  const submitted = signal<string[]>([]);
  const kept = signal<Record<string, Saved>>({});
  let loadedBundle = false;
  /** reads the papers submitted in the current sitting and its results, once */
  const loadBundle = (): void => {
    if (loadedBundle || bundle === null) return;
    loadedBundle = true;
    submitted.value = readList(saver?.get(bundleKey(bundle.id, "submitted")) ?? null);
    const found: Record<string, Saved> = {};
    const s = peek();
    for (const [id, entry] of Object.entries(readLook(saver?.get(bundleKey(bundle.id, "results")) ?? null))) {
      const state = quizzes.get(id);
      const saved = state === undefined ? null : readSaved(JSON.stringify(entry), state.page);
      if (saved !== null && saved.attempt.phase === "submitted" && saved.s === s) found[id] = saved;
    }
    kept.value = found;
  };
  const doneList = (): string[] => {
    loadBundle();
    return submitted.value;
  };
  const setDone = (list: string[]): void => {
    submitted.value = list;
    if (bundle !== null) saver?.set(bundleKey(bundle.id, "submitted"), JSON.stringify(list));
  };
  const setRecord = (next: Record<string, Saved>): void => {
    kept.value = next;
    if (bundle === null) return;
    if (Object.keys(next).length === 0) saver?.remove(bundleKey(bundle.id, "results"));
    else saver?.set(bundleKey(bundle.id, "results"), JSON.stringify(next));
  };
  const mint = (): string => {
    loadedBundle = true;
    sitting = `${drawSeed(bytes)}${drawSeed(bytes)}`;
    if (bundle !== null) saver?.set(sittingKey(bundle.id), sitting);
    submitted.value = [];
    if (bundle !== null) saver?.remove(bundleKey(bundle.id, "submitted"));
    setRecord({});
    return sitting;
  };
  /** an attempt of the `exam` sitting: under `exam`, any but a Retry missed (untimed practice after the sitting, G23) */
  const sittingAttempt = (attempt: Attempt): boolean =>
    bundle?.mode === "exam" && attempt.plan.source !== "retry" && attempt.plan.source !== "missed";
  const finished = computed(() => bundle !== null && ids.every((id) => submitted.value.includes(id)));
  const running = computed(
    () =>
      bundle?.mode === "exam" &&
      !finished.value &&
      [...quizzes.values()].some((s) => s.attempt.value.phase === "answering" && sittingAttempt(s.attempt.value)),
  );
  /** the graded results of the finished course, by the attempt they grade */
  const results = new WeakMap<Attempt, Graded>();
  /** the current sitting, if the page has one (none is minted here) */
  const peek = (): string | null => {
    if (sitting === null && bundle !== null) {
      const stored = saver?.get(sittingKey(bundle.id)) ?? null;
      if (stored !== null && SITTING.test(stored)) sitting = stored;
    }
    return sitting;
  };
  const current = (): string => peek() ?? mint();
  const unlocked = (quizId: string): boolean =>
    bundle === null || isOpen(bundle, ids, reached.value, ids.indexOf(quizId));
  const need = (quizId: string): QuizState => {
    const state = quizzes.get(quizId);
    if (!state) throw new Error(`no quiz "${quizId}" on this page`);
    return state;
  };
  const keyOf = (state: QuizState): KeyBlob => {
    state.key.value ??= openKey(state.page);
    return state.key.value;
  };

  /** where this quiz's attempt is saved: a replay page keeps its own, apart from the page built from the source */
  const attemptKeyOf = (state: QuizState): string =>
    state.page.replay === undefined ? attemptKey(keyed(state.page)) : replayAttemptKey(keyed(state.page));

  const save = (state: QuizState): void => {
    const attempt = state.attempt.value;
    // the replayed attempt is never saved: it is already a file
    if (saver === null || attempt.phase === "start" || state.replay.value !== null) return;
    saver.set(attemptKeyOf(state), saveText(state.startedAt, attempt, state.moved.value, state.sitting));
  };

  const grading = (state: QuizState, attempt: Attempt): void => {
    // the key is decoded only now: the page grades with the one grader, `core/grade`
    const key = keyOf(state);
    // a replay's grades file gives the essay and code marks; any other attempt has none
    const graded = grade(key.quiz, attempt, state.replay.value?.grades?.marks ?? {});
    state.graded.value = graded;
    // `level`: a submit of the whole paper that opens the next one is kept for good (a lower retake never relocks)
    const id = state.page.id;
    const source = attempt.plan.source;
    if (
      bundle?.mode === "level" &&
      (source === "full" || source === "bank") &&
      opens(bundle.unlock, graded.questions) &&
      !reached.value.includes(id)
    ) {
      reached.value = [...reached.value, id];
      saver?.set(bundleKey(bundle.id, "unlock"), JSON.stringify(reached.value));
    }
  };

  /** The result of each checked question, graded alone by core's `grade` on the attempt cut down to that question. */
  const gradeChecks = (state: QuizState): void => {
    const attempt = state.attempt.value;
    const ids = attempt.state.checked;
    if (ids.length === 0) {
      state.checks.value = {};
      return;
    }
    const key = keyOf(state);
    const found: Record<string, GradedQuestion> = {};
    for (const id of ids) {
      const one = grade(key.quiz, { ...attempt, plan: { ...attempt.plan, questions: [id] } });
      const result = one.questions[0];
      if (result) found[id] = result;
    }
    state.checks.value = found;
  };

  /** Moves a clock to `at` (ms) and returns the seconds it gained. */
  const advance = (state: QuizState, run: Run, at: number): number => {
    const limit = limitOf(state.page, state.attempt.value);
    let target: number;
    if (limit !== undefined) {
      target = Math.max(0, Math.floor((at - run.startMs) / 1000));
    } else {
      // inside a bundle an untimed paper counts only while it is the one on show
      if (run.visible && (bundle === null || paper.value === state.page.id)) run.ms += Math.max(0, at - run.lastMs);
      run.lastMs = at;
      target = Math.floor(run.ms / 1000);
    }
    const gained = target - run.counted;
    if (gained > 0) {
      run.sectionTime[run.section] = (run.sectionTime[run.section] ?? 0) + gained;
      run.counted = target;
    }
    return Math.max(0, gained);
  };

  const record = (state: QuizState, run: Run): void => {
    store.dispatch(state.page.id, { type: "tick", timeUsed: run.counted, sectionTime: run.sectionTime });
  };

  /** Submits, at `at` (ms): the learner's Submit, or the deadline (`timedOut`). */
  const finish = (state: QuizState, at: number, timedOut: boolean): void => {
    const id = state.page.id;
    const run = runs.get(id);
    const limit = limitOf(state.page, state.attempt.value);
    if (run) {
      advance(state, run, at);
    }
    const used =
      timedOut && limit !== undefined ? limit : Math.min(run?.counted ?? 0, limit ?? Number.POSITIVE_INFINITY);
    // a deadline submits as of the deadline, not as of the moment the page noticed
    const when = timedOut && run && limit !== undefined ? run.startMs + limit * 1000 : at;
    runs.delete(id);
    // Submit leaves Focus mode, so results and review open in the normal layout; a bundle's paper that times out
    // while another is on show leaves it as it is
    if (bundle === null || paper.value === id) store.fullscreen(false);
    store.dispatch(id, {
      type: "submit",
      at: localIso(new Date(when)),
      timeUsed: used,
      timedOut,
      ...(run ? { sectionTime: run.sectionTime } : {}),
    });
  };

  /** What the resume banner says of a saved attempt: how far it got and the clock (a timed one counts from its start). */
  const resumeOf = (
    page: PageQuiz,
    attempt: Attempt,
    startMs: number,
    moved?: string[],
  ): NonNullable<QuizState["resume"]["value"]> => {
    const plan = attempt.plan.questions;
    const limit = limitOf(page, attempt);
    // a save with no record of the rapid view's moves (an older one, a served file): what has an answer was committed
    const done = moved ?? plan.filter((id) => attempt.state.answers[id] != null);
    const answered =
      page.view === "rapid"
        ? plan.filter((id) => done.includes(id) && attempt.state.answers[id] != null).length
        : plan.filter((id) => attempt.state.answers[id] != null).length;
    const used =
      limit !== undefined ? Math.min(limit, Math.floor((now() - startMs) / 1000)) : Math.floor(attempt.state.timeUsed);
    return { attempt, startMs, answered, total: plan.length, used, moved: done };
  };

  const beginRun = (state: QuizState, startMs: number, at: number): void => {
    const attempt = state.attempt.value;
    const limit = limitOf(state.page, state.attempt.value);
    const first = attempt.plan.questions[0];
    const section = (first !== undefined ? sectionOf.get(state.page.id)?.get(first) : undefined) ?? "";
    // a timed clock is the wall clock: the time since Start counts, whether or not the page was open
    const counted =
      limit !== undefined ? Math.max(0, Math.floor((at - startMs) / 1000)) : Math.floor(attempt.state.timeUsed);
    const remaining = limit === undefined ? Number.POSITIVE_INFINITY : limit - counted;
    runs.set(state.page.id, {
      startMs,
      ms: counted * 1000,
      lastMs: at,
      visible: typeof document === "undefined" || document.visibilityState !== "hidden",
      counted,
      section,
      sectionTime: { ...attempt.state.sectionTime },
      // an announcement the clock has already passed is not made late
      fired: new Set(ANNOUNCE.filter((s) => s >= remaining)),
    });
    state.startedAt = startMs;
    state.sectionSeconds.value = { ...attempt.state.sectionTime };
    state.elapsed.value = counted;
    state.said.value = "";
  };

  const tickOne = (state: QuizState, at: number): void => {
    if (state.attempt.value.phase !== "answering") return;
    const run = runs.get(state.page.id);
    if (!run) return;
    const before = run.counted;
    advance(state, run, at);
    state.elapsed.value = run.counted;
    state.sectionSeconds.value = { ...run.sectionTime };
    const limit = limitOf(state.page, state.attempt.value);
    if (limit !== undefined) {
      const remaining = limit - run.counted;
      if (remaining <= 0) {
        finish(state, at, true);
        return;
      }
      for (const s of ANNOUNCE) {
        if (remaining <= s && !run.fired.has(s)) {
          run.fired.add(s);
          state.said.value = announcement(state.page, s / 60);
        }
      }
    }
    // the attempt is saved each time the clock crosses a multiple of 5 seconds
    if (Math.floor(run.counted / SAVE_EVERY) > Math.floor(before / SAVE_EVERY)) record(state, run);
  };

  /** Back to an attempt that has not started: the saved one is removed, and the plan is a stand-in again. */
  const resetState = (state: QuizState): void => {
    saver?.remove(attemptKeyOf(state));
    const ids = state.page.sections.flatMap((s) => s.questions.map((q) => q.id));
    runs.delete(state.page.id);
    state.attempt.value = newAttempt(state.page.hash, { source: "full", questions: ids });
    state.replay.value = null;
    state.graded.value = null;
    state.key.value = null;
    state.startedAt = null;
    state.part.value = null;
    state.resume.value = null;
    state.delivery.value = "waiting";
    state.elapsed.value = 0;
    state.said.value = "";
    state.checks.value = {};
    state.filter.value = "all";
    state.current.value = null;
    state.moved.value = [];
    state.sectionSeconds.value = {};
    state.mapOpen.value = {};
  };

  // a replay page opens on its attempt, submitted and graded: no Start screen, no clock
  for (const state of quizzes.values()) {
    const replay = state.page.replay;
    if (replay === undefined) continue;
    const attempt = replayAttempt(replay);
    state.attempt.value = attempt;
    state.replay.value = replay;
    state.sectionSeconds.value = { ...attempt.state.sectionTime };
    state.elapsed.value = attempt.state.timeUsed;
    grading(state, attempt);
    // the grader's frame opens on what fullmark marked wrong
    if (replay.grader === true) state.filter.value = "missed";
  }

  // the server module (when the page has one) says whether it could hand the submit over
  events.on("sent", ({ quizId }) => {
    for (const state of quizzes.values()) {
      if ((quizId === undefined || quizId === state.page.id) && state.attempt.value.phase === "submitted") {
        state.delivery.value = "sent";
      }
    }
  });
  events.on("send-failed", ({ quizId }) => {
    for (const state of quizzes.values()) {
      if ((quizId === undefined || quizId === state.page.id) && state.attempt.value.phase === "submitted") {
        state.delivery.value = "failed";
      }
    }
  });

  /** A saved attempt found on start: shown, submitted now (its deadline passed) or offered as Continue. */
  const offerSaved = (state: QuizState, saved: Saved, at: number): void => {
    const { attempt, startMs } = saved;
    const page = state.page;
    const limit = limitOf(page, attempt);
    if (attempt.phase === "submitted") {
      state.attempt.value = attempt;
      state.startedAt = startMs;
      grading(state, attempt);
      return;
    }
    const started = startMs ?? at;
    if (limit !== undefined && at >= started + limit * 1000) {
      // the deadline passed while the page was closed: the attempt is submitted now, as of the deadline
      state.attempt.value = attempt;
      state.startedAt = started;
      beginRun(state, started, at);
      finish(state, at, true);
      return;
    }
    state.resume.value = resumeOf(page, attempt, started, saved.moved);
  };

  /** The rapid view's open question: the one the store calls current (the plan's first before any). */
  const openQuestion = (state: QuizState): string | null =>
    currentOf(state.attempt.value.plan.questions, state.current.value);

  const questionOf = (state: QuizState, id: string) =>
    state.page.sections.flatMap((s) => s.questions).find((q) => q.id === id);

  /** The view moves on from `id`: to the next question of the plan, or, from the last, to the results. */
  const moveOn = (state: QuizState, id: string): void => {
    const plan = state.attempt.value.plan.questions;
    const next = plan[plan.indexOf(id) + 1];
    if (!state.moved.value.includes(id)) state.moved.value = [...state.moved.value, id];
    save(state);
    // inside the `exam` sitting a paper has no Submit of its own: its last question stays open until Submit all (G13)
    if (next === undefined) {
      if (!sittingAttempt(state.attempt.value)) finish(state, now(), false);
    } else store.focus(state.page.id, next);
  };

  const store: Store = {
    look,
    events,
    served: data.served === true,
    autosave: data.autosave === true,
    section: data.section,
    plan: data.plan,
    changed: new Set(data.changed ?? []),
    screen,
    quizzes,
    bundle,
    bundleStamp(quizId) {
      return bundle === null ? null : { hash: bundle.hash, sitting: quizzes.get(quizId)?.sitting ?? current() };
    },
    paper,
    chosen,
    paperList,
    mapPaper,
    reached,
    last: null,
    submitted,
    record: kept,
    finished,
    running,
    inSitting: (quizId) => {
      const state = quizzes.get(quizId);
      return state !== undefined && sittingAttempt(state.attempt.value);
    },
    result(quizId) {
      const state = quizzes.get(quizId);
      if (state === undefined) return null;
      const attempt =
        kept.value[quizId]?.attempt ?? (state.attempt.value.phase === "submitted" ? state.attempt.value : null);
      if (attempt === null) return null;
      if (attempt === state.attempt.value && state.graded.value !== null)
        return { attempt, graded: state.graded.value };
      let graded = results.get(attempt);
      if (graded === undefined) {
        graded = grade(keyOf(state).quiz, attempt);
        results.set(attempt, graded);
      }
      return { attempt, graded };
    },
    startSitting(when) {
      if (bundle?.mode !== "exam") return;
      const at = when ?? new Date(now());
      loadBundle();
      mint();
      for (const state of quizzes.values()) {
        if (state.attempt.value.phase !== "start") resetState(state);
      }
      for (const id of ids) store.start(id, { part: null, now: at });
      store.go(ids[0] ?? null);
    },
    newSitting() {
      if (bundle?.mode !== "exam") return;
      loadBundle();
      mint();
      for (const state of quizzes.values()) resetState(state);
      store.fullscreen(false);
      store.go(null);
    },
    submitAll(when) {
      if (bundle?.mode !== "exam") return;
      const at = when?.getTime() ?? now();
      for (const state of quizzes.values()) {
        if (state.attempt.value.phase === "answering" && sittingAttempt(state.attempt.value)) finish(state, at, false);
      }
      // Submit leaves Focus mode, so results and review open in the normal layout
      store.fullscreen(false);
      store.go(null);
    },
    again(quizId) {
      resetState(need(quizId));
      store.start(quizId, { part: null });
      store.go(quizId);
    },
    unlocked,
    go(id, write = true) {
      const state = id === null ? undefined : quizzes.get(id);
      const shown = state !== undefined && state.attempt.value.phase !== "start" && unlocked(state.page.id) ? id : null;
      if (state !== undefined) chosen.value = id;
      if (shown !== null) store.last = shown;
      paper.value = shown;
      mapPaper.value = null;
      paperList.value = false;
      const place = deps.location ?? (typeof location === "undefined" ? undefined : location);
      const want = fragmentOf(shown);
      if (place !== undefined && place.hash !== want) {
        // a paper shown is a step in the browser's history, so Back returns to the home (G25)
        if (write) place.hash = want;
        else place.replace(want || "#");
      }
      if (typeof scrollTo === "function") scrollTo(0, 0);
    },
    dispatch(quizId, action) {
      const state = need(quizId);
      const before = state.attempt.value;
      const after = reduce(before, action);
      if (after === before) return;
      state.attempt.value = after;
      if (action.type === "answer") {
        const section = sectionOf.get(quizId)?.get(action.question);
        const run = runs.get(quizId);
        if (run && section !== undefined) run.section = section;
        state.current.value = action.question;
      }
      if (action.type === "submit") {
        grading(state, after);
        if (bundle !== null && state.sitting === current()) {
          if (!doneList().includes(quizId)) setDone([...doneList(), quizId]);
          // the sitting's result: a Retry missed never changes it (G23)
          if (after.plan.source !== "retry" && after.plan.source !== "missed") {
            setRecord({
              ...kept.value,
              [quizId]: { v: 1, startMs: state.startedAt, attempt: after, s: state.sitting },
            });
          }
        }
      }
      if (action.type === "check") gradeChecks(state);
      save(state);
      events.emit("progress", { quizId, attempt: after });
      if (action.type === "submit") events.emit("submit", { quizId, attempt: after });
    },
    start(quizId, options = {}) {
      const state = need(quizId);
      if (state.attempt.value.phase !== "start") return;
      if (bundle !== null) {
        const kept = current();
        state.sitting = ids.every((id) => doneList().includes(id)) ? mint() : kept;
      }
      state.shelf.value = false;
      const o = options instanceof Date ? { now: options } : options;
      const at = o.now?.getTime() ?? now();
      const key = keyOf(state);
      const part = o.part === undefined ? state.part.value : o.part;
      const seed = o.seed ?? drawSeed(bytes);
      const plan: Plan =
        data.plan !== undefined
          ? planFor(key.quiz, { source: "missed", questions: data.plan.questions, seed, quizHash: state.page.hash })
          : part === null
            ? planFor(key.quiz, {
                source: key.quiz.sections.some((s) => s.pick !== null) ? "bank" : "full",
                seed,
                quizHash: state.page.hash,
              })
            : planFor(key.quiz, { source: "section", section: part, seed, quizHash: state.page.hash });
      state.startedAt = at;
      store.dispatch(quizId, { type: "start", at: localIso(new Date(at)), plan });
      beginRun(state, at, at);
    },
    check(quizId, questionId) {
      const state = need(quizId);
      store.dispatch(quizId, { type: "check", question: questionId });
      const result = state.checks.value[questionId];
      if (result === undefined) return;
      const t = pageCatalog(state.page.uiLang);
      const number = state.attempt.value.plan.questions.indexOf(questionId) + 1;
      state.said.value = t.checkedSaid(number, t.status[result.status]);
    },
    advance(quizId) {
      const state = need(quizId);
      const attempt = state.attempt.value;
      const id = openQuestion(state);
      if (attempt.phase !== "answering" || state.page.view !== "rapid" || id === null) return;
      if (attempt.state.answers[id] == null) return;
      const question = questionOf(state, id);
      if (question !== undefined && checkable(state.page, question) && !attempt.state.checked.includes(id)) {
        store.check(quizId, id);
        return;
      }
      moveOn(state, id);
    },
    skip(quizId) {
      const state = need(quizId);
      const attempt = state.attempt.value;
      const id = openQuestion(state);
      if (attempt.phase !== "answering" || state.page.view !== "rapid" || id === null) return;
      // a checked question is final: it can be moved on from, not skipped
      if (attempt.state.checked.includes(id)) return;
      store.dispatch(quizId, { type: "answer", question: id, answer: null });
      moveOn(state, id);
    },
    retry(quizId, seed) {
      const state = need(quizId);
      const before = state.attempt.value;
      const graded = state.graded.value;
      if (before.phase !== "submitted" || graded === null) return;
      const missed = missedIds(graded);
      if (missed.length === 0) return;
      const at = now();
      const plan = planFor(keyOf(state).quiz, {
        source: "retry",
        questions: missed,
        seed: seed ?? drawSeed(bytes),
        quizHash: state.page.hash,
      });
      // the one saved attempt is replaced: the retry is saved from its first answer on, like any attempt
      resetState(state);
      keyOf(state);
      state.startedAt = at;
      store.dispatch(quizId, { type: "start", at: localIso(new Date(at)), plan });
      beginRun(state, at, at);
    },
    submit(quizId, at) {
      const state = need(quizId);
      if (state.attempt.value.phase !== "answering") return;
      finish(state, at?.getTime() ?? now(), false);
    },
    focus(quizId, questionId) {
      const found = quizzes.get(quizId);
      if (found && found.attempt.value.phase === "answering") found.current.value = questionId;
      const section = sectionOf.get(quizId)?.get(questionId);
      const run = runs.get(quizId);
      if (run && section !== undefined) run.section = section;
    },
    sidebar(quizId, open) {
      const want = open ?? !need(quizId).sidebar.value;
      // inside a bundle the sidebar is one, open or closed on every paper
      for (const state of quizzes.values()) {
        if (bundle === null && state.page.id !== quizId) continue;
        state.sidebar.value = want;
        saver?.set(sidebarKey(keyed(state.page)), want ? "open" : "closed");
      }
      if (!want) paperList.value = false;
    },
    sidebarTarget() {
      if (bundle !== null) return paper.value;
      for (const state of quizzes.values()) if (state.attempt.value.phase !== "start") return state.page.id;
      return null;
    },
    restore() {
      const width = deps.width?.() ?? (typeof window === "undefined" ? 0 : window.innerWidth);
      for (const state of quizzes.values()) {
        state.sidebar.value = sidebarStart(saver?.get(sidebarKey(keyed(state.page))) ?? null, width);
      }
      look.load();
      if (data.autosave === true) {
        // `serve --autosave`: the server's file stands in for the browser's storage, and is offered as Continue
        const text = data.saved === undefined ? null : JSON.stringify(data.saved);
        for (const state of quizzes.values()) {
          const saved = readSaved(text, state.page);
          if (saved === null) continue;
          // the file holds the attempt's zoneless local start time (a results file has no millisecond clock)
          const started = saved.attempt.state.startedAt;
          offerSaved(
            state,
            saved.startMs === null && started !== null ? { ...saved, startMs: new Date(started).getTime() } : saved,
            now(),
          );
        }
        return;
      }
      if (saver === null) return;
      // the probe: a browser that refuses to save says so now, not at the first answer
      saver.set("fullmark:v1:probe", "1");
      saver.remove("fullmark:v1:probe");
      if (bundle !== null) {
        reached.value = readList(saver.get(bundleKey(bundle.id, "unlock")));
        loadBundle();
      }
      const at = now();
      for (const state of quizzes.values()) {
        const page = state.page;
        // a replay page opens on its file, whatever is stored, and touches no key but its own: a Retry missed
        // saved under its `:replay:` key is offered back through the resume banner
        if (page.replay?.grader === true) continue;
        if (page.replay !== undefined) {
          const own = saver.get(replayAttemptKey(keyed(page)));
          const kept = readSaved(own, page);
          if (kept === null) {
            if (own !== null) saver.remove(replayAttemptKey(keyed(page)));
          } else state.resume.value = resumeOf(page, kept.attempt, kept.startMs ?? at, kept.moved);
          continue;
        }
        const mine = attemptKey(keyed(page));
        const side = sidebarKey(keyed(page));
        const looks = lookKey(keyed(page));
        for (const key of saver.keys(quizPrefix(keyed(page).id))) {
          // the keys of a replay page (`…:replay:…`) are not this page's to clean
          if (key !== mine && key !== side && key !== looks && !isReplayKey(key)) saver.remove(key);
        }
        const text = saver.get(mine);
        const saved = readSaved(text, page);
        if (saved === null) {
          if (text !== null) saver.remove(mine);
          continue;
        }
        state.sitting = saved.s ?? null;
        offerSaved(state, saved, at);
        // inside a bundle a paper has no start screen: an attempt in progress goes on, its clock with it (G4, G24)
        if (bundle !== null && state.resume.value !== null) store.continueAttempt(page.id);
      }
    },
    continueAttempt(quizId) {
      const state = need(quizId);
      const resume = state.resume.value;
      if (resume === null || (state.attempt.value.phase !== "start" && state.replay.value === null)) return;
      const at = now();
      state.resume.value = null;
      // a replay page leaves the replay for the retry that was saved: its grades belong to the replayed attempt only
      const leaving = state.replay.value !== null;
      state.replay.value = null;
      state.attempt.value = resume.attempt;
      keyOf(state);
      if (leaving) {
        state.filter.value = "all";
        state.current.value = null;
        state.mapOpen.value = {};
      }
      if (resume.attempt.phase === "submitted") {
        state.startedAt = resume.startMs;
        state.sectionSeconds.value = { ...resume.attempt.state.sectionTime };
        state.elapsed.value = resume.attempt.state.timeUsed;
        grading(state, resume.attempt);
        return;
      }
      gradeChecks(state);
      // the rapid view opens on the first question still to be answered (committed ones stay final)
      if (state.page.view === "rapid") {
        state.moved.value = resume.moved;
        state.current.value = firstOpen(resume.attempt.plan.questions, resume.moved);
      }
      beginRun(state, resume.startMs ?? at, at);
      store.tick(at);
    },
    startOver(quizId) {
      const state = need(quizId);
      saver?.remove(attemptKeyOf(state));
      state.resume.value = null;
      // a bundle's paper in progress is discarded where it stands, and the home offers it afresh
      if (bundle !== null) store.newAttempt(quizId);
    },
    newAttempt(quizId) {
      resetState(need(quizId));
      // a bundle's paper has no start screen: Take again, or New attempt on its results, leads to the home, on it
      if (bundle !== null) store.go(quizId);
    },
    fullscreen(on) {
      if (typeof document === "undefined" || !document.fullscreenEnabled) return;
      const full = document.fullscreenElement !== null;
      const want = on ?? !full;
      if (want === full) return;
      // a refused request (no user gesture, a policy) is ignored: the page stays as it is
      if (want) document.documentElement.requestFullscreen().catch(() => undefined);
      else document.exitFullscreen().catch(() => undefined);
    },
    tick(at = now()) {
      screen.clock.value = clockOf(at);
      for (const state of quizzes.values()) tickOne(state, at);
    },
    run() {
      if (typeof document !== "undefined") {
        screen.available.value = document.fullscreenEnabled === true;
        screen.fullscreen.value = document.fullscreenElement !== null;
      }
      const narrow = typeof window.matchMedia === "function" ? window.matchMedia(PHONE_QUERY) : null;
      const onNarrow = (): void => {
        screen.phone.value = narrow?.matches === true;
      };
      onNarrow();
      narrow?.addEventListener("change", onNarrow);
      const onFullscreen = (): void => {
        const was = screen.fullscreen.value;
        screen.fullscreen.value = document.fullscreenElement !== null;
        // entering Focus mode closes the sidebars; nothing is stored, so leaving finds them closed. Only the change
        // from windowed to full does it: a repeated event (Firefox sends one when the window has finished resizing)
        // must not close a sidebar the learner has just opened
        if (screen.fullscreen.value && !was) for (const state of quizzes.values()) state.sidebar.value = false;
      };
      document.addEventListener("fullscreenchange", onFullscreen);
      const timer = setInterval(() => store.tick(), 1000);
      const onVisibility = (): void => {
        const at = now();
        const hidden = document.visibilityState === "hidden";
        for (const [id, run] of runs) {
          const state = need(id);
          advance(state, run, at);
          run.visible = !hidden;
          run.lastMs = at;
          if (hidden) record(state, run);
        }
      };
      const onLeave = (): void => {
        const at = now();
        for (const [id, run] of runs) {
          advance(need(id), run, at);
          record(need(id), run);
        }
      };
      document.addEventListener("visibilitychange", onVisibility);
      window.addEventListener("pagehide", onLeave);
      // a bundle's fragment names the paper on show: a link opens it, Back returns to the home (G25)
      const onHash = (): void => {
        const id = paperOfFragment(location.hash, ids);
        // the page's own step has already shown it
        if (id !== paper.value || location.hash !== fragmentOf(id)) store.go(id, false);
      };
      if (bundle !== null) {
        window.addEventListener("hashchange", onHash);
        if (location.hash !== "") onHash();
      }
      return () => {
        window.removeEventListener("hashchange", onHash);
        clearInterval(timer);
        narrow?.removeEventListener("change", onNarrow);
        document.removeEventListener("fullscreenchange", onFullscreen);
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("pagehide", onLeave);
      };
    },
  };
  return store;
}

const announcement = (page: PageQuiz, minutes: number): string => pageCatalog(page.uiLang).timeLeftSaid(minutes);

/** The export: `<quiz id>-results-<stamp>.json` and its text (`results-v2`). */
export function exportFor(
  state: QuizState,
  now: Date,
  bundle?: { hash: string; sitting: string } | null,
): { name: string; text: string } {
  // a replay gives back the results file it was made from, byte for byte; after Retry missed, the new attempt
  const replay = state.replay.value;
  if (replay !== null) return { name: replay.name, text: replay.results };
  return {
    name: `${state.page.id}-results-${localStamp(now)}.json`,
    text: `${JSON.stringify(resultsOf(state.attempt.value, bundle ?? undefined), null, 2)}\n`,
  };
}

/**
 * The sitting file of an `exam` bundle (TECHNICAL_DESIGN.md, section 4): `<bundle id>-sitting-<stamp>.json`, each
 * paper's `results-v2` exactly as its own export is, in the bundle's order. Null before every paper is submitted.
 */
export function sittingFor(store: Store, now: Date): { name: string; text: string } | null {
  const bundle = store.bundle;
  if (bundle === null || bundle.mode !== "exam") return null;
  const results: Results[] = [];
  let stamp: { hash: string; sitting: string } | null = null;
  for (const id of store.quizzes.keys()) {
    const found = store.result(id);
    stamp = store.bundleStamp(id);
    if (found === null || stamp === null) return null;
    results.push(resultsOf(found.attempt, stamp));
  }
  if (stamp === null) return null;
  return {
    name: `${bundle.id}-sitting-${localStamp(now)}.json`,
    text: `${JSON.stringify(sittingOf(stamp, results), null, 2)}\n`,
  };
}

/** Hands a text file to the browser's download. Works from `file://` and needs no server. */
export function download(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
