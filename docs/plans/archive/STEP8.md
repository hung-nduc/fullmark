# Step 8: rapid response (1.3)

> **Archived (2026-11-23).** Step 8 is closed. Its Goal holds: `view: rapid` plays one question at a time in both browsers, from the keyboard alone and by pointer, under `feedback: end` and `instant`; its export grades to the page's score with `quiz grade`; a normal page differs from 1.2.2's only as the fix round says (the version, the runtime and style, a section's passage now shown, maths-only choices named); and `1.3.0` is installed (the Handoff, item 1). Beyond the Goal the fix round fixed two bugs from 1.0.0 on normal pages: a section's `::: passage` never rendered (G12), and a choice or matching row that is only maths had no accessible name (G14). Step 7's G4 (the styled guide output) stays open until that output is built; it is carried into the next step's plan.
>
> **After step 8:** step 9, several quizzes in one file (1.4), in [../STEP9.md](../STEP9.md). The owner pushes `main` and the tags `v1.1.0` to `v1.3.0` to GitHub; the next CI run reads fish's completion and Playwright on Linux.

## Handoff (2026-11-23): start here

A new session picks up from this section alone; it needs no earlier chat.

### How the work runs

As in step 7 ([archive/STEP7.md](STEP7.md), Handoff): the planner writes a slice's full brief here, commits it, and hands it to **one implementing agent** (on Sonnet) once the owner approves it; the agent implements and commits (never pushes) and reports; the planner reviews and brings every gap to the owner with a recommendation; the owner decides; decisions go into `docs/design/` as plain statements. Commit after every round. Gaps are numbered from **G1**; decided ones move to [STEP8-GAPS.md](STEP8-GAPS.md).

**Branches:** work happens on a worktree's branch and is fast-forwarded into `main`. This machine has no GitHub credentials; the owner pushes `main` and the tags.

### Where it stands

| Slice | State | Commits |
|---|---|---|
| plan | written (2026-11-23); G1 to G10 decided (G3 reversed, G10 otherwise) and written into the design; the boards Rapid, RapidInstant and RapidPhone drawn on the Design canvas | this file |
| 8a | built, fix round built, checked on Linux and reviewed; **shipped as `1.3.0` (2026-11-23)**: `main` fast-forwarded, tag `v1.3.0`, installed | `604e4132` to `6dfa9909` and the reviews |

### Next

1. **Done (2026-11-23): `1.3.0` shipped** on the owner's yes, on the Linux server (`/home/ibmelab/fullmark`, cloned from the bundle, `origin` the bundle file). Local `main` was made from `origin/main` (`703dda2d`, 1.2.2) and fast-forwarded to the reviewed branch; tag `v1.3.0` (annotated, as the earlier ones) on `66986c1d`. Packed after a fresh `npm run build` to `~/fullmark-dist/fullmark-1.3.0.tgz` (896 kB, 135 files) and installed with `npm install -g --prefix ~/.local` (the global prefix `/usr/local` needs root; `~/.local/bin` is on the PATH). Smoke test: `quiz --version` gives `fullmark 1.3.0`; `examples/rapid` checks clean and builds; `quiz rules` lists `view.type`; `quiz guide` has "The rapid view".
2. **Waiting on the owner:** pushing `main` and the tags `v1.1.0` to `v1.3.0` to GitHub (this server has no GitHub remote or credentials; `origin` is the bundle); then the planner reads the CI run for fish's completion and Playwright on Linux (step 7, 7b's review).
3. **Then:** step 8's Goal is met; the planner closes step 8 (archives this plan) or briefs its next slice, as the owner says.

## Goal

A quiz written with `view: rapid` plays one question at a time, from the keyboard or by pointer, and ends on the normal results page; `check` refuses the long types in it. The design: QUIZ_SYNTAX.md (section 2, `view`; section 8a, `view.type`), TECHNICAL_DESIGN.md (section 8, "Rapid view" and "Focus mode"); the idea: [proposals/rapid-response.md](../../design/proposals/rapid-response.md). **Done when** a `view: rapid` example builds and plays to the end in both browsers with `feedback: end` and `instant`, from the keyboard alone and by pointer, its export grades to the same score with `quiz grade`, a normal page is byte-identical to 1.2.2's apart from the version, and `1.3.0` is installed.

## Rules for every slice

Step 7's rules hold ([archive/STEP7.md](STEP7.md), "Rules for every slice", extending step 6's and earlier). Windows counts; never run a second Vitest beside a running one. Pack from the worktree, never from the main checkout, which has no `dist/` (a 25 kB tarball with no `quiz` came of it on 2026-11-23).

## Gaps

G1 to G10 are decided ([STEP8-GAPS.md](STEP8-GAPS.md)) and written into the design. G3 was reversed on 2026-11-23: Focus mode works in the rapid view. G10 was decided otherwise: the boards **Rapid**, **RapidInstant** and **RapidPhone** on the Design canvas. Step 7's G4 (the styled guide output) stays open until that output is built. G11 to G14 (8a's review) were decided on 2026-11-24 as recommended and written into the design. New gaps are added here from G15.

## Slices

| Slice | Content | Needs |
|---|---|---|
| **8a** | `view: rapid`: the key, `view.type`, the view and its keyboard, the guide; `1.3.0` | G1 to G10 |

## Slice 8a: the rapid view (1.3.0)

**Briefed on 2026-11-23**, from G1 to G10 ([STEP8-GAPS.md](STEP8-GAPS.md)), all written into the design. A new front matter key, so the version is `1.3.0`.

### Read first

- This plan: Goal, Rules, Gaps. [proposals/rapid-response.md](../../design/proposals/rapid-response.md).
- QUIZ_SYNTAX.md, section 2 (`view`, `feedback`, `time_limit`) and 8a (`view.type`, `survey.forbidden`); TECHNICAL_DESIGN.md, section 8: "Rapid view", "Focus mode", "Instant feedback", "Submit asks first", "Start screen and part picker", "Retry missed", "Top bar and status line", "Sidebar".
- The boards **Rapid** (interactive: play it, and try its Tweaks), **RapidInstant** and **RapidPhone** on the Design canvas (<https://claude.ai/artifact/HPX2k7wM7ENHVQLc3zzjL5>, row "Rapid view"; read it back before relying on it), and **Quiz**, **Focus** and **MaterialsPhone** beside them for the tokens and the bar. The boards are drawn with four questions and a stub where the results page opens; the build uses the real results page. Copy the three boards' sources into `docs/mockup/boards/` and list them in `docs/mockup/README.md`, as the other boards are.
- `src/core/parse/front-matter.ts` (how `feedback` is read and refused in a survey), `src/core/ir.ts`, `src/core/rules/fixed.ts` (each fixed rule's registry entry and example); `src/page/App.tsx`, `src/page/reducer.ts`, `src/page/keys.ts`, `src/page/questions/Card.tsx` (the Check button and `checked`), `src/page/SubmitDialog.tsx`, `src/page/start.ts`, `src/page/status.ts`; `guide/GUIDE.md` and `test/guide-examples.test.ts`; `skill/SKILL.md`.

### Tasks

1. **The key and the rules.** `view: rapid` in the front matter (any other value is `syntax.value`), in the IR and in the page data; the fixed rule `view.type`, one finding per question of another type, at the question's line, registered with its example as the other fixed rules; `survey.forbidden` for `view` in a survey (G8). Unit tests for each; `quiz rules` lists `view.type`. A quiz without `view` parses to exactly what it did, so a normal page is byte-identical apart from the version (test it on every example).
2. **The view.** One question on screen, built from the existing question components and reducer (no second reducer, no change to `Attempt` or `results-v2`): Next and Skip under the answer; committing moves on; no going back; with `feedback: instant`, committing checks (records `checked`), shows the result and explanation, and Next or a second Enter moves on; with `end`, nothing right or wrong shows until the results. The last question submits at once (G7); Submit in the top bar keeps its dialog. Sections, intros and passages as G4; the chrome as G5; Focus mode as on the normal page (G3); resume and Retry missed as G9. The time limit and the timed-out submit behave as on the normal page.
3. **The keyboard.** As TECHNICAL_DESIGN.md's row says: `1` to `9` by place on screen, each choice showing its number (choices past the ninth have none); `multi` ticks and unticks; `truefalse` `1` True, `2` False in both languages; Enter commits (never a number alone); in a text field only Enter acts. The focus goes to the new question's first control (the answer field, or the first choice) when it appears, and screen readers hear the new question (a live region or the focus on its heading: say which and why).
4. **The guide, the skill and an example.** A short "Rapid view" part in `guide/GUIDE.md` (its examples pass `check`, as `test/guide-examples.test.ts` holds them), a line in `skill/SKILL.md` on when an agent offers it (quick drills on short questions), and a new example under `examples/` with `view: rapid`, two sections, every allowed type and a hint, used by the tests below.
5. **Tests.** Unit tests for the parsing and rules; Playwright, in both browsers: the example played to the end from the keyboard alone and by pointer, with `feedback: end` and `instant`; Skip; the last question submitting without the dialog and Submit in the top bar asking; resume after a reload lands on the first open question; Retry missed in the view; a timed rapid quiz times out to the results; Focus mode enters full screen with the materials closed; axe passes on a question and on the results. `quiz grade` on the exported results gives the page's score. Screenshots in `docs/screens/8a/` matching the three boards (light and dark, 1280 × 800 and 390 × 844, a question while answering and one checked under `instant`), for the owner to compare.
6. **The version** `1.3.0` in every place 1.2.2 has it (`package.json`, `package-lock.json`, `src/cli/main.ts`, `src/cli/brief.ts`, `README.md`, `test/cli.test.ts`), then `npm run golden:update`: list every changed golden and show each differs only in the version and what follows from it, or explain it (the new example and rule).

### Done when

- On Windows, nothing else running: `npm run build`, then `npm run check` passes. Report each part's counts and times and the budgets (the 300-question budget is unchanged: a normal page). A failure is environmental only when its cause is shown; a timeout under load is rerun once alone, and both results reported.
- No golden changes except those listed and explained; a few commits, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task, anything done differently and why (task 3's choice for screen readers; where the build differs from the boards, and why), the changed goldens, the counts and times, the screenshots' paths, and any new gap (from G11) with a recommendation.

### Review (2026-11-24)

The agent's report and the planner's review. The machine shut down mid-slice; the agent was resumed with its context, found its work intact and uncommitted, and committed it. Six commits, nothing pushed: `604e4132` (the key and the rules), `dcb98fcd` (the view), `95bc1cbe` (example, guide, skill, boards, screenshots), `e04d9f04` (version), `7bd64480` and `c8226949` (goldens).

- **Done as briefed:** `view: rapid` and `view.type` (with an invalid fixture and 8 parse tests), `survey.forbidden` for `view`; the view in `src/page/RapidView.tsx` and `src/page/rapid.ts` on the existing reducer (`state.current` is the open question; `Attempt` and `results-v2` unchanged); the keyboard; Focus mode; the materials-only sidebar (`M`); `examples/rapid/` (7 questions, two sections, a passage); the guide's "The rapid view" and a line in the skill; the three boards copied into `docs/mockup/boards/`; 19 Playwright tests per browser, 18 unit tests; screenshots in `docs/screens/8a/`; version `1.3.0`.
- **Checks (the agent's, run in parts):** typecheck, Biome and knip pass; the startup tests pass alone; Vitest 4039 passed, 8 failed: 7 golden hashes fixed in `c8226949` (then `test/golden` and `test/library-history.test.ts` 800 of 800), and the budget (G13); Playwright 922 passed in both browsers, 16.3 min. The 300-question budget passes. **`npm run check` does not pass as a whole: it stops at the budget.**
- **Goldens, 84 files, each explained:** 13 `build` pages and `replay/good` (version, runtime, style, CSP hashes); 39 `library` (the new rule in registered versions' `check.json`, the pages, share's size 252 to 262 KB, commit hashes that follow from `check.json`); 17 `rules` (the new row, `survey.forbidden`'s summary); `check/broken-every-fixture-json` (one more fixture, `view` among the valid keys); 5 `guide`; `top/version`. Five `check.json` files of `test/fixtures/library-history/lib` were refreshed the same way.
- **Planner, by hand and on the screenshots:** they match the boards (number badges, Skip and Next with the Enter chip in the card's foot, the part and intro above the card, Check then the result and the explanation under `instant`). The budget figure is confirmed: 62,125 bytes gzipped against 61,440. **G12 is confirmed on the installed 1.2.2**: a section's `::: passage` is dropped from a normal page, though QUIZ_SYNTAX.md, section 3, says it renders above the section's questions; no example had a passage, so no test saw it.
- **Done differently, accepted unless the owner says otherwise:** the component is `RapidView.tsx` (`Rapid.tsx` and `rapid.ts` collide on Windows); the focus goes to the new question's first control and the question is announced in the dock's polite live region; the main button reads Check, Next, Next question or Finish by state, and Skip hides once a question is checked; a start-screen rule cell for the rapid view (not briefed); the keys line is not shown on a phone; the passage reaches the page data for rapid quizzes only, so normal pages stay as they were (see G12).
- **Missed from the brief:** no test that `quiz grade` on the exported results gives the page's score (the Goal's "Done when"). A task in the fix round.
- **Nits seen on the screenshots:** on a phone the status line wraps inside a segment ("Question 1" / "of 7"); while a pick is not yet committed, the status line already counts it as answered ("1 of 7 answered" on question 1). Both go with G11.

**Gaps, decided on 2026-11-24 as recommended ([STEP8-GAPS.md](STEP8-GAPS.md)):**

- **G11. Skip and the committed questions are not saved.** With nothing added to the saved attempt, a skipped question cannot be told from one not yet reached, so Continue after a reload brings it round again; and a pick not yet committed counts as answered (in the status line, and Continue passes over it). This falls short of the design (Continue opens the first question "not yet committed or skipped"). **Recommendation:** keep the rapid view's position (the committed and skipped questions) in the page's saved state beside the attempt, never in `results-v2`; the status line counts committed questions only; a pick never committed is still the learner's answer at Submit, as on the normal page. In the fix round.
- **G12. `::: passage` never renders on a normal page** (from 1.0.0 on; a bug against QUIZ_SYNTAX.md, section 3). **Recommendation:** fix it in 1.3.0, since the rapid view already renders it: the passage above the section's questions on a normal page, styled as in the rapid view; a passage in an existing example so a golden covers it. Normal pages with a passage change; others change only as the runtime does.
- **G13. The page runtime is over its budget**: 62,125 bytes gzipped against 60 KB (59,209 before 8a; the view costs 2.9 KB, and G11 and G12 add a little). Cutting 0.7 KB means dropping parts of the view that the boards show. **Recommendation:** raise the budget to 64 KB in TECHNICAL_DESIGN.md, section 7, and `test/build/page.test.ts`, with this reason; the 300-question budget, which a learner feels, is unchanged.
- **G14. axe flags a choice whose text is only maths** (no accessible name from KaTeX's visual copy); the agent reworded the example's choices and suspects a normal page has it too. **Recommendation:** in the fix round, build a normal page with a maths-only choice and run axe; if it fails, the choice takes its name from KaTeX's MathML text, on both views.

New gaps are added here from G15.

### Fix round (briefed 2026-11-24)

From G11 to G14 as decided ([STEP8-GAPS.md](STEP8-GAPS.md)), now in the design, and the review's two other items. Same rules and version (`1.3.0`).

1. **G11.** The rapid view's committed and skipped questions are kept in the page's saved state beside the attempt (the autosaved envelope; never `results-v2`, never the export). Continue opens the first question neither committed nor skipped; the status line counts committed questions only. Tests: a skip survives a reload; a pick not committed is not counted in the status line, and is still scored at Submit.
2. **G12.** A section's `::: passage` renders on a normal page, above the section's questions, styled as in the rapid view (one style for both); the rapid-only `passageHtml` becomes the section's, for every page. Add a passage to an existing example (not only `examples/rapid`) so a `build` golden shows it; a Playwright test on a normal page.
3. **G13.** The runtime budget becomes 64 KB in `test/build/page.test.ts` (the design says so already).
4. **G14.** Build a normal page with a choice whose text is only maths and run axe on it. Whatever the result, every view gives such a choice (and an ordering item, a matching item, a scale label) an accessible name from KaTeX's MathML text. Report whether a normal page failed before the fix; add an axe test on both views.
5. **The grade test** the Goal asks for: the rapid example played to the end, its exported results given to `quiz grade`, the score equal to the page's, under `end` and `instant`.
6. **The phone status line** never breaks inside a segment ("Question 1 of 7" stays whole; segments wrap between each other).
7. `npm run golden:update` (twice if a library golden reads a fixture), list every changed golden and explain it; then `npm run build` and **`npm run check` as one command**, nothing else running, passing. New screenshots in `docs/screens/8a/` only where the page changed.

Report as before: per task, done differently, goldens, counts and times, budgets, commits, new gaps from G15.

### Fix round review (2026-11-23)

The fix round was halted before its report, so the planner reviewed it from its commits (`095149b2` to `6dfa9909`, nothing pushed) and ran the check on the Linux server.

- **The check, as one command** (`npm ci && npm run build && npm run check`, nothing else running; Linux x64, Node 22.22.1; 7 min 7 s in all): typecheck, Biome and knip pass; the startup tests 4 of 4 (8.3 s); Vitest 4053 passed, 3 skipped (168 files, 80.7 s); the budget alone, 300 questions in 359 ms (Chromium 156) and 639 ms (Firefox 157), limit 1000 ms; Playwright 955 passed and 567 skipped in both browsers (5.3 min). Every skip is by design: the screenshot specs (run only with `FULLMARK_SCREENS`) and the Chromium-only touch and PDF tests in Firefox. The page runtime is 62,091 bytes gzipped, under the new 64 KB.
- **G11, done as briefed:** `moved` (the committed and skipped questions) is kept in the autosaved envelope beside the attempt (`src/page/saved.ts`), never in the attempt, `results-v2` or the export; Continue opens the first question not moved on (`firstOpen`); the status line, the phone line and the Submit dialog count committed questions only; Retry missed clears it. Tested: a skip survives a reload; an uncommitted pick is not counted, and is still scored at Submit.
- **G12, done as briefed:** one `Passage` component and one style (`.fm-passage-box`) for both views; `passageHtml` reaches every page; a passage added to `examples/exam` (so the exam template too) and to the `build/all-types` golden's input. A Playwright test on a normal page (its place after the intro, its name, axe).
- **G13:** the budget is 64 KB in `test/build/page.test.ts`.
- **G14:** a choice or a matching row whose text is only maths takes an `aria-label` from its source's TeX (`mathsOnly` in `src/build/page.ts`); ordering items and matching options were already labelled from the source; a scale step is named by its number. **A normal page failed before the fix**, which the agent left unreported: the planner ran the new `e2e/maths-names.spec.ts` against a build of `c8226949`, and axe flagged `label` on the maths-only radios and `select-name` on the maths-only matching rows, in both browsers. That has been true since 1.0.0.
- **The grade test:** a mixed play (right, wrong, skip, an uncommitted pick at Submit) under `end` and `instant`, its export graded by `quiz grade` to the page's score.
- **The phone line:** each segment is an inline block (`.fm-phone-seg`); the screenshots show "Question 1 of 7" whole.
- **Goldens, 34 files, each following from the fix round:** 14 `build` (the runtime and style, their CSP hashes, the byte sizes in `json-built` and `json-two-files`, the passage in `all-types`); 16 `library` pages (the same) with `share`'s size 262 to 263 KB and the commit hashes that follow; `replay/good`; `inspect/example-exam` and `json-exam` (the exam example's quiz hash, c31a to 7348, because of its new passage); `new/template-exam`. One golden *input* changed (`build/all-types/input/quiz.md` gained a passage), so that a golden shows a passage on a page with no other changes. The planner accepts this.
- **Screenshots:** the eight in `docs/screens/8a/` were refreshed (the status line counts committed questions; the phone line wraps between segments).
- **Noted, not a gap:** the exam example's new quiz hash means an attempt autosaved on it under 1.2.2 is not offered to resume under 1.3.0, as with any change to a quiz's content. A rapid save with no `moved` (only possible from an unreleased 1.3.0 build) treats every answered question as committed.

No new gaps. **Recommendation:** ship `1.3.0`.
