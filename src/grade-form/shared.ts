import type { en } from "../core/i18n";
import type { GradeMessages } from "../core/i18n/grade";
import { num } from "../page/results";
import type { GradeData, GradeItem } from "./data";
import type { GradeState } from "./state";

export type PageT = typeof en.page;

/** Spread, so the linter does not ask for `<input type="radio">` and `<fieldset>`: these are styled segmented buttons. */
export const radio = (checked: boolean) => ({ role: "radio", "aria-checked": checked }) as const;
/** A scrolling box the keyboard can reach (axe: scrollable-region-focusable). */
export const reachable = { tabIndex: 0 } as const;
export const group = (labelledby: string) => ({ role: "group", "aria-labelledby": labelledby }) as const;

/** "A, B and C": names joined as the form's language does. */
export const joinNames = (r: GradeMessages, names: readonly string[]): string =>
  names.length <= 2 ? names.join(r.and) : `${names.slice(0, -1).join(", ")}${r.and}${names[names.length - 1]}`;

/** The pre-filled questions' graders with their counts, in the order they first appear: "A (2) and B (2)". */
export function gradersOf(state: GradeState): string {
  const counts = new Map<string, number>();
  for (const i of state.data.items) {
    if (i.given !== null) counts.set(i.given.grader.name, (counts.get(i.given.grader.name) ?? 0) + 1);
  }
  return joinNames(
    state.r,
    [...counts].map(([name, n]) => `${name} (${n})`),
  );
}

/** The distinct graders of the pre-filled questions, in the order they first appear. */
export function graderNames(data: GradeData): string[] {
  return [...new Set(data.items.flatMap((i) => (i.given === null ? [] : [i.given.grader.name])))];
}

export const kindOf = (r: GradeMessages, item: GradeItem): string => (item.type === "essay" ? r.essay : r.code);
export const pointsOf = (state: GradeState, item: GradeItem): string =>
  state.r.points(num(item.points, state.data.uiLang), item.points === 1);
