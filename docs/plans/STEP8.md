# Step 8: rapid response (1.3)

## Handoff (2026-11-23): start here

A new session picks up from this section alone; it needs no earlier chat.

### How the work runs

As in step 7 ([archive/STEP7.md](archive/STEP7.md), Handoff): the planner writes a slice's full brief here, commits it, and hands it to **one implementing agent** (on Sonnet) once the owner approves it; the agent implements and commits (never pushes) and reports; the planner reviews and brings every gap to the owner with a recommendation; the owner decides; decisions go into `docs/design/` as plain statements. Commit after every round. Gaps are numbered from **G1**; decided ones move to [STEP8-GAPS.md](STEP8-GAPS.md).

**Branches:** work happens on a worktree's branch and is fast-forwarded into `main`. This machine has no GitHub credentials; the owner pushes `main` and the tags.

### Where it stands

| Slice | State | Commits |
|---|---|---|
| plan | written (2026-11-23); G1 to G10 decided (G3 reversed, G10 otherwise) and written into the design; the boards Rapid, RapidInstant and RapidPhone drawn on the Design canvas | this file |
| 8a | briefed (below); waits for the owner's yes to delegate | |

### Next

1. **Now:** the owner looks at the boards and approves 8a's brief; then 8a goes to one implementing agent.
2. **Waiting on the owner:** pushing `main` and the tags `v1.1.0` to `v1.2.2` (`git -C D:/coding-projects/fullmark push origin main v1.1.0 v1.1.1 v1.2.0 v1.2.1 v1.2.2`); then the planner reads the CI run for fish's completion and Playwright on Linux (step 7, 7b's review).
3. **Then:** 8a reviewed, `1.3.0` shipped (`main` fast-forwarded, tagged, packed from the worktree, installed).

## Goal

A quiz written with `view: rapid` plays one question at a time, from the keyboard or by pointer, and ends on the normal results page; `check` refuses the long types in it. The design: QUIZ_SYNTAX.md (section 2, `view`; section 8a, `view.type`), TECHNICAL_DESIGN.md (section 8, "Rapid view" and "Focus mode"); the idea: [proposals/rapid-response.md](../design/proposals/rapid-response.md). **Done when** a `view: rapid` example builds and plays to the end in both browsers with `feedback: end` and `instant`, from the keyboard alone and by pointer, its export grades to the same score with `quiz grade`, a normal page is byte-identical to 1.2.2's apart from the version, and `1.3.0` is installed.

## Rules for every slice

Step 7's rules hold ([archive/STEP7.md](archive/STEP7.md), "Rules for every slice", extending step 6's and earlier). Windows counts; never run a second Vitest beside a running one. Pack from the worktree, never from the main checkout, which has no `dist/` (a 25 kB tarball with no `quiz` came of it on 2026-11-23).

## Gaps

G1 to G10 are decided ([STEP8-GAPS.md](STEP8-GAPS.md)) and written into the design. G3 was reversed on 2026-11-23: Focus mode works in the rapid view. G10 was decided otherwise: the boards **Rapid**, **RapidInstant** and **RapidPhone** on the Design canvas. Step 7's G4 (the styled guide output) stays open until that output is built. New gaps are added here from G11.

## Slices

| Slice | Content | Needs |
|---|---|---|
| **8a** | `view: rapid`: the key, `view.type`, the view and its keyboard, the guide; `1.3.0` | G1 to G10 |

## Slice 8a: the rapid view (1.3.0)

**Briefed on 2026-11-23**, from G1 to G10 ([STEP8-GAPS.md](STEP8-GAPS.md)), all written into the design. A new front matter key, so the version is `1.3.0`.

### Read first

- This plan: Goal, Rules, Gaps. [proposals/rapid-response.md](../design/proposals/rapid-response.md).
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
