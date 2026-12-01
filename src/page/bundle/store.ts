import { computed, signal } from "@preact/signals";
import type { Attempt, Results } from "../../core/attempt";
import { resultsOf, sittingOf } from "../../core/attempt/serialise";
import { type Graded, grade } from "../../core/grade";
import type { KeyBlob, PageBundle } from "../data";
import { bundleKey, readList, readLook, readSaved, type Saved, type Saver, SITTING, sittingKey } from "../saved";
import { drawSeed } from "../seed";
import { type Deps, localStamp, type QuizState, type Store } from "../store";
import { fragmentOf, isOpen, opens, PRACTICE } from "./logic";

/**
 * A bundle's part of the page's `Store` (TECHNICAL_DESIGN.md, section 7, "Bundles, as built in 1.4"): the paper on show,
 * the sitting and its lifecycle, the papers submitted in it and their record, `level`'s unlocking. `createStore` calls
 * `createBundleState` and spreads `part` into the store; it stays in the page runtime, since the store needs it before
 * the bundle runtime runs. On a page of one quiz `bundle` is null and every part of it is idle.
 */
export type BundlePart = Pick<
  Store,
  | "bundle"
  | "bundleStamp"
  | "paper"
  | "chosen"
  | "paperList"
  | "mapPaper"
  | "reached"
  | "last"
  | "submitted"
  | "record"
  | "finished"
  | "running"
  | "inSitting"
  | "result"
  | "startSitting"
  | "newSitting"
  | "submitAll"
  | "again"
  | "unlocked"
  | "go"
>;

/** What the rest of the store asks of the bundle's state. */
export type BundleHooks = {
  /** an attempt of the `exam` sitting: under `exam`, any but a Retry missed (untimed practice after the sitting, G23) */
  sittingAttempt(attempt: Attempt): boolean;
  /** a paper was graded: `level` keeps the papers whose submit opened the next one */
  graded(state: QuizState, attempt: Attempt, graded: Graded): void;
  /** a paper was submitted: it counts in the current sitting, and its result is the sitting's */
  submitted(quizId: string, state: QuizState, after: Attempt): void;
  /** a paper starts: the sitting its attempt begins in */
  starting(state: QuizState): void;
  /** the page opens: the papers unlocked, submitted in the current sitting and their results */
  restore(saver: Saver): void;
  /** every paper's saved attempt has been read: a paper of a running `exam` sitting that has none is started (G13) */
  restored(): void;
};

/** What the bundle's state needs from the store around it. */
export type BundleContext = {
  bundle: PageBundle | null;
  /** the papers' ids, in the bundle's order */
  ids: string[];
  quizzes: Map<string, QuizState>;
  saver: Saver | null;
  bytes: ((n: number) => Uint8Array) | undefined;
  location: Deps["location"];
  now: () => number;
  need(quizId: string): QuizState;
  keyOf(state: QuizState): KeyBlob;
  /** back to an attempt that has not started */
  resetState(state: QuizState): void;
  /** submits, at `at` (ms) */
  finish(state: QuizState, at: number, timedOut: boolean): void;
  /** the store itself, once made */
  store(): Store;
};

export function createBundleState(ctx: BundleContext): { part: BundlePart; hooks: BundleHooks } {
  const { bundle, ids, quizzes, saver, bytes, now, need, keyOf, resetState, finish } = ctx;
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

  const part: BundlePart = {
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
      const store = ctx.store();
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
      const store = ctx.store();
      loadBundle();
      mint();
      for (const state of quizzes.values()) resetState(state);
      store.fullscreen(false);
      store.go(null);
    },
    submitAll(when) {
      if (bundle?.mode !== "exam") return;
      const store = ctx.store();
      const at = when?.getTime() ?? now();
      for (const state of quizzes.values()) {
        if (state.attempt.value.phase === "answering" && sittingAttempt(state.attempt.value)) finish(state, at, false);
      }
      // Submit leaves Focus mode, so results and review open in the normal layout
      store.fullscreen(false);
      store.go(null);
    },
    again(quizId) {
      const store = ctx.store();
      resetState(need(quizId));
      store.start(quizId, { part: null });
      store.go(quizId);
    },
    unlocked,
    go(id, write = true) {
      const store = ctx.store();
      // the practice across the course ends when the learner leaves it, for the home or a paper
      const practice = quizzes.get(PRACTICE);
      if (practice !== undefined && id !== PRACTICE) {
        resetState(practice);
        quizzes.delete(PRACTICE);
      }
      const state = id === null ? undefined : quizzes.get(id);
      const shown = state !== undefined && state.attempt.value.phase !== "start" && unlocked(state.page.id) ? id : null;
      if (state !== undefined) chosen.value = id;
      if (shown !== null) store.last = shown;
      paper.value = shown;
      mapPaper.value = null;
      paperList.value = false;
      const place = ctx.location ?? (typeof location === "undefined" ? undefined : location);
      const want = fragmentOf(shown);
      if (place !== undefined && place.hash !== want) {
        // a paper shown is a step in the browser's history, so Back returns to the home (G25)
        if (write) place.hash = want;
        else place.replace(want || "#");
      }
      if (typeof scrollTo === "function") scrollTo(0, 0);
    },
  };

  const hooks: BundleHooks = {
    sittingAttempt,
    graded(state, attempt, graded) {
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
    },
    submitted(quizId, state, after) {
      // a paper's result in the sitting is its last submit of the whole paper or its bank draw: a one-part attempt and a
      // Retry missed never change it, and are not the paper's submit (G12, G23, G40)
      const whole = after.plan.source === "full" || after.plan.source === "bank";
      if (bundle !== null && whole && state.sitting === current()) {
        if (!doneList().includes(quizId)) setDone([...doneList(), quizId]);
        setRecord({
          ...kept.value,
          [quizId]: { v: 1, startMs: state.startedAt, attempt: after, s: state.sitting },
        });
      }
    },
    starting(state) {
      if (bundle !== null) {
        const kept = current();
        state.sitting = ids.every((id) => doneList().includes(id)) ? mint() : kept;
      }
    },
    restore(stored) {
      if (bundle !== null) {
        reached.value = readList(stored.get(bundleKey(bundle.id, "unlock")));
        loadBundle();
      }
    },
    restored() {
      // A sitting partly saved (step 10, G13): the `exam` sitting began on one deadline for every paper, so a paper whose
      // saved attempt is gone counts as started at the sitting's start, with no answers. Submit all and the deadline
      // then end the sitting whole, and Start never drops the other papers' results.
      if (bundle?.mode !== "exam") return;
      const done = doneList();
      const mine = peek();
      let began: number | null = null;
      for (const state of quizzes.values()) {
        const at = state.attempt.value;
        if (at.phase === "start" || !sittingAttempt(at) || state.sitting !== mine || state.startedAt === null) continue;
        began = began === null ? state.startedAt : Math.min(began, state.startedAt);
      }
      if (began === null || ids.every((id) => done.includes(id))) return;
      const store = ctx.store();
      const lost = ids.filter((id) => need(id).attempt.value.phase === "start" && !done.includes(id));
      for (const id of lost) store.start(id, { part: null, now: new Date(began) });
      if (lost.length > 0) store.tick(now());
    },
  };
  return { part, hooks };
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
    // the practice across the course is never exported
    if (id === PRACTICE) continue;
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
