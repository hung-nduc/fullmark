import { formKeys, type KeyLike, listen } from "../form-kit/keys";
import type { Look } from "../page/store";
import { jump } from "./Form";
import { cardId } from "./parts";
import type { FormState } from "./state";

/**
 * The form's keys (COMMANDS.md and the Brief board): `N` goes to the next question still to answer, `Q` opens and
 * closes the sidebar, `Esc` closes the Appearance menu or the sidebar (a dialog closes itself). No key acts while
 * typing in a field, with a modifier held, or while a dialog is open. `Q` and `Esc` are the forms' kit's.
 */
export function keyHandler(state: FormState, look: Look): (event: KeyLike) => void {
  return formKeys({
    look,
    sidebar: state.sidebar,
    ended: () => state.ended.value !== null,
    own(event) {
      if (event.key === "n" || event.key === "N") {
        event.preventDefault();
        const here = state.current.value === null ? null : document.getElementById(cardId(state.current.value));
        const key = state.next(here?.matches(":focus-within") === true);
        if (key !== null) jump(state, key);
        return true;
      }
      return false;
    },
  });
}

export function installKeys(state: FormState, look: Look): () => void {
  return listen(keyHandler(state, look));
}
