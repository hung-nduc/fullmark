import type { Signal } from "@preact/signals";
import { typingIn } from "../page/keys";
import type { Look } from "../page/store";

/** What a key handler reads of a key press (a `KeyboardEvent`, or a test's stand-in). */
export type KeyLike = {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  defaultPrevented?: boolean;
  target: { tagName?: string; type?: string; isContentEditable?: boolean } | null;
  preventDefault(): void;
};

/** Back to a button after Esc closes what it opened. */
export const focusOn = (selector: string): void => {
  if (typeof document !== "undefined") document.querySelector<HTMLElement>(selector)?.focus();
};

/**
 * The keys every form shares (COMMANDS.md, each form's "Keys"): no key acts while typing in a field, with a modifier
 * held, while a dialog is open or once the form has ended (`ended`). A form's own keys come first (`own`, which says
 * whether it took the key); then `Q` opens and closes the sidebar, and `Esc` closes the Appearance menu, else the
 * sidebar, and puts the focus back on the button that opened it.
 */
export function formKeys(o: {
  look: Look;
  sidebar: Signal<boolean>;
  ended(): boolean;
  own(event: KeyLike): boolean;
}): (event: KeyLike) => void {
  return (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (typingIn(event.target)) return;
    if (typeof document !== "undefined" && document.querySelector("dialog[open]") !== null) return;
    if (o.ended()) return;
    if (o.own(event)) return;
    if (event.key === "q" || event.key === "Q") {
      event.preventDefault();
      o.sidebar.value = !o.sidebar.value;
      return;
    }
    if (event.key === "Escape" && !event.defaultPrevented) {
      if (o.look.menu.value) {
        o.look.menu.value = false;
        focusOn("[data-action=appearance]");
      } else if (o.sidebar.value) {
        o.sidebar.value = false;
        focusOn("[data-action=sidebar]");
      }
    }
  };
}

/** Listens for a form's keys on the document; returns what stops listening. */
export function listen(handler: (event: KeyLike) => void): () => void {
  const listener = (event: KeyboardEvent): void => handler(event as unknown as KeyLike);
  document.addEventListener("keydown", listener);
  return () => document.removeEventListener("keydown", listener);
}
