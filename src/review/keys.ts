import type { Verdict } from "../core/review/reasons";
import { focusOn, formKeys, type KeyLike, listen } from "../form-kit/keys";
import type { LookStore } from "../page/Appearance";
import { jump } from "./nav";
import type { FormState } from "./state";

const VERDICT_OF: Record<string, Verdict> = { "1": "keep", "2": "fix", "3": "drop" };

/**
 * The form's keys (COMMANDS.md, `quiz review`, "Keys"): `1`, `2`, `3` give Keep, Fix, Drop to the current question, `N`
 * moves to the next one not judged, `Q` opens and closes the sidebar, `M` (with materials) opens it and moves the focus
 * to the sheets' chips, and `Esc` closes it (or the Appearance menu). No key acts while typing in a note, with a
 * modifier held, or while a dialog is open. `Esc` is the forms' kit's; `Q` is the form's own, for its tabs on a phone.
 */
export function keyHandler(state: FormState, store: LookStore): (event: KeyLike) => void {
  return formKeys({
    look: store.look,
    sidebar: state.sidebar,
    ended: () => state.saved.value !== null,
    own(event) {
      const verdict = VERDICT_OF[event.key];
      if (verdict !== undefined) {
        if (state.current.value === "") return true;
        event.preventDefault();
        state.pick(state.current.value, verdict);
        return true;
      }
      if (event.key === "n" || event.key === "N") {
        event.preventDefault();
        const id = state.next();
        if (id !== null) jump(state.page, state, id, true);
        return true;
      }
      if (event.key === "q" || event.key === "Q") {
        event.preventDefault();
        // on a phone the two parts are tabs: Q from the Materials tab goes back to Questions, as on the page
        if (state.phone.value && state.materials && state.sidebar.value && state.side.value === "materials") {
          state.side.value = "questions";
          setTimeout(() => focusOn(".fm-side [data-cell]"), 0);
          return true;
        }
        state.side.value = "questions";
        state.sidebar.value = !state.sidebar.value;
        return true;
      }
      if (event.key === "m" || event.key === "M") {
        // G66: as on the page, with materials: open the sidebar and move the focus to the chips; none without
        if (!state.materials) return true;
        event.preventDefault();
        if (state.phone.value) {
          if (state.sidebar.value && state.side.value === "materials") {
            state.sidebar.value = false;
            focusOn("[data-action=sidebar]");
            return true;
          }
          state.side.value = "materials";
        }
        state.sidebar.value = true;
        setTimeout(() => focusOn(".fm-side [data-sheet-tab][aria-selected=true]"), 0);
        return true;
      }
      return false;
    },
  });
}

export function installKeys(state: FormState, store: LookStore): () => void {
  return listen(keyHandler(state, store));
}
