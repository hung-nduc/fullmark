import { effect } from "@preact/signals";
import { boot } from "../form-kit/boot";
import { createFormLook } from "../form-kit/look";
import type { ReviewData } from "./data";
import { Form } from "./Form";
import { installKeys } from "./keys";
import { createFormState, type FormState } from "./state";

/**
 * The review form's entry (bundled by `scripts/build-page.mjs` into `dist/review.js`, an IIFE of its own beside
 * `dist/serve.js`). It reads the data block, draws the form into the empty root and keeps the document's `lang` and
 * title as the page has them. The saved review is the server's: the form keeps nothing of its own. The start is the
 * forms' kit's (`boot`).
 */
boot<ReviewData, FormState>({
  ready: "fullmarkReview",
  state: (data) => createFormState(data),
  look: (data) => createFormLook(data.page),
  view: (data, state, store) => <Form state={state} store={store} data={data} />,
  keys: installKeys,
  started(_data, state) {
    // the saved card replaces the questions: the page goes back to the top so the card is seen
    effect(() => {
      if (state.saved.value !== null) window.scrollTo(0, 0);
    });
  },
});
