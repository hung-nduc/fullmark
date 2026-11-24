import { boot } from "../form-kit/boot";
import { createFormLook } from "../form-kit/look";
import type { BriefData } from "./data";
import { Form } from "./Form";
import { installKeys } from "./keys";
import { createFormState, type FormState, minutesIn } from "./state";

/**
 * The brief form's entry (bundled by `scripts/build-page.mjs` into `dist/brief.js`, an IIFE of its own beside
 * `dist/review.js`). It reads the data block and draws the form into the empty root. The form starts in light or dark
 * as the system is, in the system font (G114); a choice in Appearance lasts while the page is open and is not stored.
 * The brief is the command's: the form keeps nothing of its own. The start is the forms' kit's (`boot`).
 */
boot<BriefData, FormState>({
  ready: "fullmarkBrief",
  state: createFormState,
  look: () =>
    createFormLook({
      theme: "auto",
      look: "free",
      font: "system",
      fonts: ["system", "sans", "serif", "readable"],
    }),
  view: (_data, state, store) => <Form state={state} look={store.look} />,
  keys: (state, store) => installKeys(state, store.look),
  started(data, state) {
    // the minutes left, counted from when the page loaded (G113), updated each minute
    if (data.timeout > 0) {
      const loaded = Date.now();
      setInterval(() => {
        state.minutesLeft.value = minutesIn(data.timeout * 1000 - (Date.now() - loaded));
      }, 60_000);
    }
  },
});
