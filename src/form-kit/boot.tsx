import type { Signal } from "@preact/signals";
import { render, type VNode } from "preact";
import type { LookStore } from "../page/Appearance";
import { applyLook } from "../page/look";
import type { Look } from "../page/store";

/**
 * Starts a form (`brief --web`, `review`, `grade --web`), each an IIFE of its own (`scripts/build-page.mjs`): reads the
 * data block (`#fm-data`) and draws the form into the empty root (`#fm-root`), with the look applied, the phone's
 * media query followed, the keys listening, and the `ready` flag set on `window`. What a form adds is its own:
 * `rendered` runs after the form is drawn and before the keys, `started` after the keys.
 */
export function boot<D, S extends { phone: Signal<boolean>; sidebar: Signal<boolean> }>(o: {
  /** the flag on `window` that says the form is running */
  ready: string;
  state(data: D): S;
  look(data: D): Look;
  view(data: D, state: S, store: LookStore): VNode;
  keys(state: S, store: LookStore): unknown;
  rendered?(data: D, root: HTMLElement): void;
  started?(data: D, state: S): void;
}): void {
  const dataElement = document.getElementById("fm-data");
  const root = document.getElementById("fm-root");
  if (!dataElement || !root) return;
  const data = JSON.parse(dataElement.textContent ?? "") as D;
  const state = o.state(data);
  const store = { look: o.look(data), screen: { phone: state.phone } };
  applyLook(store);
  // below 760 px (the page's `PHONE_QUERY`) the form is a phone's: the sidebar starts closed, and closes when the window
  // narrows to a phone, since there it takes the whole screen
  const narrow = typeof window.matchMedia === "function" ? window.matchMedia("(max-width: 759px)") : null;
  const onNarrow = (): void => {
    const was = state.phone.value;
    state.phone.value = narrow?.matches === true;
    if (state.phone.value && !was) state.sidebar.value = false;
  };
  onNarrow();
  narrow?.addEventListener("change", onNarrow);
  render(o.view(data, state, store), root);
  o.rendered?.(data, root);
  o.keys(state, store);
  o.started?.(data, state);
  (window as unknown as Record<string, unknown>)[o.ready] = { ready: true };
}
