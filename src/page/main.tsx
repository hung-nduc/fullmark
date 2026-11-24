import * as signals from "@preact/signals";
import * as preact from "preact";
import * as hooks from "preact/hooks";
import * as jsxRuntime from "preact/jsx-runtime";
import { App } from "./App";
import { BundleMissing } from "./BundleMissing";
import { pageCatalog } from "./catalog";
import type { PageData } from "./data";
import { installKeys } from "./keys";
import { applyLook } from "./look";
import { focusScrollingCode } from "./scrollfocus";
import { bundleReady } from "./seam";
import { createStore } from "./store";

/**
 * The page runtime's entry (bundled by `scripts/build-page.mjs` into one IIFE). It reads the data block, hydrates the
 * tree the build rendered and announces itself on the attach point. It knows nothing about a server.
 */
const dataElement = document.getElementById("fm-data");
const root = document.getElementById("fm-root");
if (dataElement && root) {
  const data = JSON.parse(dataElement.textContent ?? "") as PageData;
  // a bundle page's second script, the bundle runtime, renders with this runtime's Preact and signals (two copies of
  // Preact cannot render one tree): they are handed over before it runs
  if (data.bundle !== undefined) {
    (globalThis as unknown as { fullmarkPage: unknown }).fullmarkPage = {
      preact,
      "preact/hooks": hooks,
      "preact/jsx-runtime": jsxRuntime,
      "@preact/signals": signals,
    };
  }
  const run = (): void => {
    // a bundle page whose bundle runtime did not load: one plain line, never a blank page
    if (data.bundle !== undefined && !bundleReady()) {
      // no store runs, so the look is the device's: the page's themes are set by an attribute, not by a media query
      document.documentElement.dataset.theme = window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
      root.textContent = "";
      preact.render(<BundleMissing lang={data.quizzes[0]?.uiLang} />, root);
      return;
    }
    // `localStorage` may throw on access (a blocked or sandboxed page): the store wraps every use
    const store = createStore(data, { storage: () => window.localStorage });
    // the grader's frame (G103) has the look of the form that holds it: the form sets it, the page sets none and has no keys
    const grader = data.quizzes.some((q) => q.replay?.grader === true);
    // first: the theme, so the page never shows another one than the learner's
    if (!grader) applyLook(store);
    preact.hydrate(<App store={store} />, root);
    focusScrollingCode(root, pageCatalog(data.quizzes[0]?.uiLang).codeBlock);
    (window as unknown as { fullmark: unknown }).fullmark = { events: store.events, autosave: store.autosave };
    // after hydration, so the first render is the one the build made: then a saved attempt is restored over it
    const start = (): void => {
      store.restore();
      store.run();
      if (!grader) installKeys(store);
      store.events.emit("ready", { quizIds: [...store.quizzes.keys()] });
    };
    // a served page has a second script (the server module) after this one: it is listening before anything is emitted,
    // so a restored attempt that is submitted on the spot (its deadline passed) is heard
    if (store.served && document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  };
  // a bundle's page has a second script, the bundle runtime, after this one: the page starts once it has filled the seam
  if (data.bundle !== undefined && !bundleReady() && document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else run();
}
