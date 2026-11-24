import { type Signal, signal } from "@preact/signals";

/**
 * What every form (`brief --web`, `review`, `grade --web`) keeps for the same jobs. Each form spreads it into its own
 * state, beside what is its own; nothing here is stored.
 */
export type FormBase<Dialog extends string, Current> = {
  /** the sidebar is open; a phone's starts closed (`boot`) */
  sidebar: Signal<boolean>;
  /** below 760 px (the page's `PHONE_QUERY`): the compact bar, the foot bar, the full-screen sidebar */
  phone: Signal<boolean>;
  /** the dialog open, or `none` */
  dialog: Signal<"none" | Dialog>;
  /** a submit is on its way to the server */
  sending: Signal<boolean>;
  /** why the server did not take the submit, in its own words or the form's; null: nothing to say */
  problem: Signal<string | null>;
  /** the question the keys act on */
  current: Signal<Current>;
};

/** The shared state at its start: the sidebar open, no phone, no dialog, nothing sending, no problem. */
export function formBase<Dialog extends string, Current>(current: Current): FormBase<Dialog, Current> {
  return {
    sidebar: signal(true),
    phone: signal(false),
    dialog: signal<"none" | Dialog>("none"),
    sending: signal(false),
    problem: signal<string | null>(null),
    current: signal(current),
  };
}
