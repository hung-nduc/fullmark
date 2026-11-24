import { en, vi } from "../core/i18n";
import { boot } from "../form-kit/boot";
import { createFormLook } from "../form-kit/look";
import { focusScrollingCode } from "../page/scrollfocus";
import type { GradeData } from "./data";
import { Form } from "./Form";
import { installKeys } from "./keys";
import { createGradeState, type GradeState } from "./state";

/**
 * The grading form's entry (bundled by `scripts/build-page.mjs` into `dist/grade.js`, an IIFE of its own beside
 * `dist/review.js`). It reads the data block and draws the form into the empty root. The saved grades are the server's:
 * the form keeps nothing of its own. The start is the forms' kit's (`boot`).
 */
boot<GradeData, GradeState>({
  ready: "fullmarkGrade",
  state: createGradeState,
  look: (data) => createFormLook(data.page),
  view: (data, state, store) => <Form state={state} store={store} data={data} />,
  keys: installKeys,
  rendered(data, root) {
    focusScrollingCode(root, (data.uiLang === "vi" ? vi : en).page.codeBlock);
  },
});
