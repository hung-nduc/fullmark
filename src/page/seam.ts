import type { ComponentType } from "preact";
import type { Attempt, Plan } from "../core/attempt";
import type { Graded } from "../core/grade";
import type { Messages } from "../core/i18n";
import type { KeyBlob, PageQuiz } from "./data";
import type { PageMessages } from "./questions/shared";
import type { QuizState, Store } from "./store";

/** A bundle page's texts: the bundle runtime's own catalog (`bundleCatalog`, step 12, G2). */
export type BundleMessages = Messages["bundle"];

/**
 * What a quiz that is not a paper brings to the store: the practice across a finished course ("Retry missed across a
 * course"), whose questions are the papers' own. Its key, its grader and its plans are the papers', through the bundle
 * runtime: each question is graded by its paper's grader and planned by its paper's rules.
 */
export type Own = {
  /** the papers' keys, as one: what the question cards show after Submit */
  key: KeyBlob;
  grade(attempt: Attempt): Graded;
  /** a plan of these questions (Retry missed), drawn with `seed` */
  plan(questions: readonly string[], seed: string): Plan;
  /** what its results card says in place of "Your score": "Practice · 9 of 12 right" */
  label(graded: Graded): string;
};

/**
 * The seam between the page runtime and the bundle runtime (TECHNICAL_DESIGN.md, section 7, "Bundles, as built in 1.4").
 * The code only a bundle page uses (the course's home, the paper list, the Submit all dialog) is a runtime of its own,
 * which `quiz bundle build` adds after the page runtime. It fills this registry; the page runtime reads it when it renders
 * a bundle's part, so a single-quiz page carries none of that code, nor the bundle's texts. The registry is on
 * `globalThis`, since the two runtimes are separate scripts.
 */
export type BundleParts = {
  /** the course's home: the list of papers, the overall card, Start for a sitting */
  Home: ComponentType<{ store: Store }>;
  /** the paper list at the head of a paper's sidebar */
  PaperList: ComponentType<{ t: PageMessages; store: Store; here: QuizState }>;
  /** the Submit all dialog of an exam sitting */
  SittingDialog: ComponentType<{ t: PageMessages; store: Store; onClose: () => void }>;
  /** the practice across the finished course: its page (every paper's questions) and what it brings */
  practice(store: Store): { page: PageQuiz; own: Own };
  /** the bundle's texts in a language; the page runtime reads its few here (Course, Submit all, the status line) */
  texts(lang: string | undefined): BundleMessages;
};

const KEY = "fullmarkBundle";
const registry = globalThis as unknown as Record<string, BundleParts | undefined>;

/** Called by the bundle runtime (and by the page renderer at build time) before a bundle page is rendered. */
export function registerBundle(parts: BundleParts): void {
  registry[KEY] = parts;
}

/** Whether a bundle runtime has filled the registry yet. */
export const bundleReady = (): boolean => registry[KEY] !== undefined;

/** The bundle's parts; a bundle page without its runtime is a build error, and says so. */
export function bundleParts(): BundleParts {
  const parts = registry[KEY];
  if (parts === undefined) throw new Error("this page is a bundle's, but its bundle runtime is missing");
  return parts;
}
