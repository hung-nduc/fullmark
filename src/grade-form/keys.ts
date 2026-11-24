import { formKeys, listen } from "../form-kit/keys";
import type { LookStore } from "../page/Appearance";
import type { GradeState } from "./state";

/**
 * The form's keys (COMMANDS.md, `quiz grade`, "Keys"): `Q` opens and closes the sidebar, `Esc` closes it or the
 * Appearance menu, `N` goes to the next question not graded. No key acts while typing, with a modifier held, or while
 * a dialog is open. `Q` and `Esc` are the forms' kit's.
 */
export function installKeys(state: GradeState, store: LookStore): () => void {
  return listen(
    formKeys({
      look: store.look,
      sidebar: state.sidebar,
      ended: () => state.saved.value !== null,
      own(event) {
        if (event.key === "n" || event.key === "N") {
          event.preventDefault();
          const next = state.nextUngraded();
          if (next !== null) state.current.value = next;
          return true;
        }
        return false;
      },
    }),
  );
}
