# Step 8: rapid response (1.3)

## Handoff (2026-11-23): start here

A new session picks up from this section alone; it needs no earlier chat.

### How the work runs

As in step 7 ([archive/STEP7.md](archive/STEP7.md), Handoff): the planner writes a slice's full brief here, commits it, and hands it to **one implementing agent** (on Sonnet) once the owner approves it; the agent implements and commits (never pushes) and reports; the planner reviews and brings every gap to the owner with a recommendation; the owner decides; decisions go into `docs/design/` as plain statements. Commit after every round. Gaps are numbered from **G1**; decided ones move to `STEP8-GAPS.md` (created with the first decided gap; G1 to G3 are recorded below until then).

**Branches:** work happens on a worktree's branch and is fast-forwarded into `main`. This machine has no GitHub credentials; the owner pushes `main` and the tags.

### Where it stands

| Slice | State | Commits |
|---|---|---|
| plan | written (2026-11-23); G1 to G3 decided as recommended and written into the design; G4 to G10 wait for the owner | this file |
| 8a | briefed (below), on G4 to G10 as recommended; waits for the owner's yes | |

### Next

1. **Now:** the owner decides G4 to G10 and approves 8a's brief; then 8a goes to one implementing agent.
2. **Waiting on the owner:** pushing `main` and the tags `v1.1.0` to `v1.2.2` (`git -C D:/coding-projects/fullmark push origin main v1.1.0 v1.1.1 v1.2.0 v1.2.1 v1.2.2`); then the planner reads the CI run for fish's completion and Playwright on Linux (step 7, 7b's review).
3. **Then:** 8a reviewed, `1.3.0` shipped (`main` fast-forwarded, tagged, packed from the worktree, installed).

## Goal

A quiz written with `view: rapid` plays one question at a time, from the keyboard or by pointer, and ends on the normal results page; `check` refuses the long types in it. The design: QUIZ_SYNTAX.md (section 2, `view`; section 8a, `view.type`), TECHNICAL_DESIGN.md (section 8, "Rapid view" and "Focus mode"); the idea: [proposals/rapid-response.md](../design/proposals/rapid-response.md). **Done when** a `view: rapid` example builds and plays to the end in both browsers with `feedback: end` and `instant`, from the keyboard alone and by pointer, its export grades to the same score with `quiz grade`, a normal page is byte-identical to 1.2.2's apart from the version, and `1.3.0` is installed.

## Rules for every slice

Step 7's rules hold ([archive/STEP7.md](archive/STEP7.md), "Rules for every slice", extending step 6's and earlier). Windows counts; never run a second Vitest beside a running one. Pack from the worktree, never from the main checkout, which has no `dist/` (a 25 kB tarball with no `quiz` came of it on 2026-11-23).

## Gaps

**Decided on 2026-11-23, as recommended,** and written into the design the same day:

- **G1. How a quiz asks for it:** a front matter key, `view: rapid`, so `check` can refuse the long types (fixed rule `view.type`). `rapid` is its only value; leaving the key out gives the normal page.
- **G2. Time:** only the quiz's `time_limit`; no limit per question.
- **G3. Focus mode:** not in the rapid view (no button, no checkbox, no `F`; `--focus` ignored).

**Open**, each with a recommendation; 8a's brief assumes them as recommended:

- **G4. Sections.** A rapid quiz may have `#` sections with intros, a `passage`, a `time` suggestion and `pick`. **Recommendation:** all of them work as on the normal page: the start screen's part picker stays; a section's intro and passage show above each of its questions (a reading passage is needed for every question on it), the passage scrolling inside its box when long; the status line names the part as now.
- **G5. What the page keeps around the question.** With no going back, the question map and flags have nothing to do. **Recommendation:** the top bar keeps the title, A− / A+, the look and Submit; the status line keeps the time, "Question 4 of 20" and progress; no question map and no flag toggle; the sidebar holds only materials, when the quiz has them (and is absent otherwise). Hints work as on the normal page.
- **G6. Skipping.** A learner who cannot answer a `numeric` question is stuck without a way on. **Recommendation:** a plain **Skip** button beside Next (no key, so it is never pressed by accident); the question is recorded unanswered. Enter on an empty answer does nothing.
- **G7. The end.** The Submit dialog's purpose is a last look before answers are final; after the last question there is nothing left to change. **Recommendation:** committing (or skipping) the last question submits at once, with no dialog; Submit in the top bar, for leaving early, keeps the dialog as everywhere. TECHNICAL_DESIGN.md's "Submit asks first" row gains this one exception.
- **G8. Surveys.** A survey's main type, `scale`, is not played in the rapid view. **Recommendation:** `view: rapid` is not allowed in a survey: `survey.forbidden` gains it, as for `feedback: instant`.
- **G9. Resume, Retry missed and replay.** **Recommendation:** Continue opens the first question not yet committed or skipped (committed ones stay final); Retry missed plays in the rapid view too, untimed as now; replay and the printed paper are unchanged (replay opens on the results page; the paper prints every question as for any quiz).
- **G10. No board.** `docs/mockup/` has no board for this view. **Recommendation:** no new board: the agent builds it from the existing card, top bar and status line, the card centred in the question column's width and vertically near the top third; screenshots in both a light and a dark theme, at 1280 × 800 and 390 × 844, committed in `docs/screens/8a/` for the owner to look at in the review. The owner may still draw a board later; any change then is a follow-up.

New gaps are added here from G11.

## Slices

| Slice | Content | Needs |
|---|---|---|
| **8a** | `view: rapid`: the key, `view.type`, the view and its keyboard, the guide; `1.3.0` | G1 to G10 |

## Slice 8a: the rapid view (1.3.0)

**Briefed on 2026-11-23**, from G1 to G3 (decided) and G4 to G10 (as recommended, pending the owner). A new front matter key, so the version is `1.3.0`.

### Read first

- This plan: Goal, Rules, Gaps. [proposals/rapid-response.md](../design/proposals/rapid-response.md).
- QUIZ_SYNTAX.md, section 2 (`view`, `feedback`, `time_limit`) and 8a (`view.type`, `survey.forbidden`); TECHNICAL_DESIGN.md, section 8: "Rapid view", "Focus mode", "Instant feedback", "Submit asks first", "Start screen and part picker", "Retry missed", "Top bar and status line", "Sidebar".
- `src/core/parse/front-matter.ts` (how `feedback` is read and refused in a survey), `src/core/ir.ts`, `src/core/rules/fixed.ts` (each fixed rule's registry entry and example); `src/page/App.tsx`, `src/page/reducer.ts`, `src/page/keys.ts`, `src/page/questions/Card.tsx` (the Check button and `checked`), `src/page/SubmitDialog.tsx`, `src/page/start.ts`, `src/page/status.ts`; `guide/GUIDE.md` and `test/guide-examples.test.ts`; `skill/SKILL.md`.

### Tasks

1. **Design first.** Write G4 to G9 into the design as plain statements, as decided: TECHNICAL_DESIGN.md's "Rapid view" row (sections, what the page keeps, Skip, the end, resume and Retry missed), the one exception in "Submit asks first", and `view: rapid` in QUIZ_SYNTAX.md's `survey.forbidden` row.
2. **The key and the rules.** `view: rapid` in the front matter (any other value is `syntax.value`), in the IR and in the page data; the fixed rule `view.type`, one finding per question of another type, at the question's line, registered with its example as the other fixed rules; `survey.forbidden` for `view` in a survey (G8). Unit tests for each; `quiz rules` lists `view.type`. A quiz without `view` parses to exactly what it did, so a normal page is byte-identical apart from the version (test it on every example).
3. **The view.** One question on screen, built from the existing question components and reducer (no second reducer, no change to `Attempt` or `results-v2`): Next and Skip under the answer; committing moves on; no going back; with `feedback: instant`, committing checks (records `checked`), shows the result and explanation, and Next or a second Enter moves on; with `end`, nothing right or wrong shows until the results. The last question submits at once (G7); Submit in the top bar keeps its dialog. Sections, intros and passages as G4; the chrome as G5; no Focus mode (G3); resume and Retry missed as G9. The time limit and the timed-out submit behave as on the normal page.
4. **The keyboard.** As TECHNICAL_DESIGN.md's row says: `1` to `9` by place on screen, each choice showing its number (choices past the ninth have none); `multi` ticks and unticks; `truefalse` `1` True, `2` False in both languages; Enter commits (never a number alone); in a text field only Enter acts. The focus goes to the new question's first control (the answer field, or the first choice) when it appears, and screen readers hear the new question (a live region or the focus on its heading: say which and why).
5. **The guide, the skill and an example.** A short "Rapid view" part in `guide/GUIDE.md` (its examples pass `check`, as `test/guide-examples.test.ts` holds them), a line in `skill/SKILL.md` on when an agent offers it (quick drills on short questions), and a new example under `examples/` with `view: rapid`, two sections, every allowed type and a hint, used by the tests below.
6. **Tests.** Unit tests for the parsing and rules; Playwright, in both browsers: the example played to the end from the keyboard alone and by pointer, with `feedback: end` and `instant`; Skip; the last question submitting without the dialog and Submit in the top bar asking; resume after a reload lands on the first open question; Retry missed in the view; a timed rapid quiz times out to the results; no Focus mode control; axe passes on a question and on the results. `quiz grade` on the exported results gives the page's score. The screenshots of G10 in `docs/screens/8a/`.
7. **The version** `1.3.0` in every place 1.2.2 has it (`package.json`, `package-lock.json`, `src/cli/main.ts`, `src/cli/brief.ts`, `README.md`, `test/cli.test.ts`), then `npm run golden:update`: list every changed golden and show each differs only in the version and what follows from it, or explain it (the new example and rule).

### Done when

- On Windows, nothing else running: `npm run build`, then `npm run check` passes. Report each part's counts and times and the budgets (the 300-question budget is unchanged: a normal page). A failure is environmental only when its cause is shown; a timeout under load is rerun once alone, and both results reported.
- No golden changes except those listed and explained; a few commits, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task, anything done differently and why (task 4's choice for screen readers), the changed goldens, the counts and times, the screenshots' paths, and any new gap (from G11) with a recommendation.
