# Step 9: several quizzes in one file (1.4)

## Handoff (2026-11-23): start here

A new session picks up from this section alone; it needs no earlier chat.

### How the work runs

As in step 8 ([archive/STEP8.md](archive/STEP8.md), Handoff): the planner writes a slice's full brief here, commits it, and hands it to **one implementing agent** (on Sonnet) once the owner approves it. The agent implements and commits (never pushes) and reports. The planner reviews and brings every gap to the owner with a recommendation; the owner decides, and the decisions go into `docs/design/` as plain statements. Commit after every round. Gaps are numbered from **G1**; decided ones move to `STEP9-GAPS.md`.

**Where the work is:** the Linux server, `/home/ibmelab/fullmark`, cloned from the bundle file of 2026-11-23 (`origin` is that file; there is no GitHub remote and no credentials). Work happens on a branch built on `main` and is fast-forwarded into `main` after the review. `npm run check` runs here in about 7 minutes with Chromium and Firefox both installed. 1.3.0 is installed from `~/fullmark-dist/` into `~/.local`.

### Where it stands

| Slice | State | Commits |
|---|---|---|
| plan | written (2026-11-23): 1.4 is the bundle as a shared file only, chosen by the owner; G1 to G12 open, each with a recommendation; 9a briefed on the recommendations | this file |
| 9a | briefed, waiting on G1 to G7 and G10 to G12, then the owner's approval | |
| 9b | outlined; its brief follows 9a's review and the boards of G8 | |

### Next

1. **Waiting on the owner:** G1 to G12 below. 9a can start once G1 to G7 and G10 to G12 are decided. 9b needs G8 and G9, and the boards G8 asks for.
2. **Then:** the decisions go into the design: a new section in COMMANDS.md (`quiz bundle build` and `quiz bundle check`), the `bundle.*` rules in TECHNICAL_DESIGN.md, section 5, `BUNDLE.yaml` in QUIZ_SYNTAX.md, the page in section 8, and the proposal marked "accepted for 1.4, file only". 9a's brief is revised to match and handed over.
3. **Still waiting on the owner (from step 8):** pushing `main` and the tags `v1.1.0` to `v1.3.0` to GitHub; then the planner reads the CI run for fish's completion and Playwright on Linux.

## Goal

"Just send me an HTML quiz of the whole course." A teacher writes a `BUNDLE.yaml` naming several quizzes, and `quiz bundle build` writes **one offline HTML file** that holds them all. A learner opens it, sees the course's quizzes with their progress and scores, takes any of them (or in order, under `mode: level`), and exports each quiz's results as today. The design: [proposals/multi-quiz-bundle.md](../design/proposals/multi-quiz-bundle.md), as decided below; the seams are in TECHNICAL_DESIGN.md, section 7, "Seams for later features".

**Not in 1.4** (the owner's choice, "file only"): `bundle serve`, `grade`, `inspect`, `replay` and `stats`; `mode: exam` and its overall result; the library side (sessions, registered bundles, `library take A B C`); printing a bundle.

**Done when** a bundle example of three quizzes builds and plays in both browsers under `mode: quiz` and `mode: level`. Each quiz's exported results grade with the plain `quiz grade` to the score the page showed. `bundle check` refuses each `bundle.*` case with its rule. A single-quiz page is byte-identical to 1.3.0's apart from the version. And `1.4.0` is installed.

## Rules for every slice

Step 8's rules hold ([archive/STEP8.md](archive/STEP8.md), "Rules for every slice", extending step 7's and earlier). In particular:

- **`build/` and `serve/` stay bundle-agnostic** (TECHNICAL_DESIGN.md, section 7). They take a list of quizzes. Only `cli/` and `page/bundle/` import `core/bundle/`.
- **A command loads only what it uses.** `bundle check` never loads the page builder; `test/cli-graph.test.ts` grows to say so.
- **A single-quiz page does not change.** Each slice builds every example and compares it with 1.3.0's output, apart from the version.
- The check runs on this Linux server now; Windows is no longer the reference machine. A failure is environmental only when its cause is shown.

## Gaps

Open. Each one has a recommendation; the owner decides. New gaps are added from G13.

- **G1. Scope and modes.** The proposal has three modes, `quiz`, `level` and `exam`, and says to "ship the small form first". **Recommendation:** 1.4 has `mode: quiz` (the default) and `mode: level`. `mode: exam` is refused by the fixed rule `bundle.mode` ("`exam` is not available yet"), so a file written for a later version fails loudly, never silently plays as `quiz`.
- **G2. `BUNDLE.yaml` in 1.4.** **Recommendation:** these keys and no others (an unknown key is `syntax.unknown-key`, as in front matter):
  - `title` (required): the page's title.
  - `id` (optional): defaults to the file's name without `.yaml`, under the quiz id's rules. It keys the page's own storage (the unlock state, the sitting) and names the default output, `<id>.html` next to the file.
  - `mode`: `quiz` or `level`.
  - `unlock`: under `level` only, `done` (the default) or a percentage, `80%`.
  - `papers` (required): a list of quiz files relative to the YAML, at least two. The list form only; the `- file:` and `time:` form belongs to `exam`.

  No `intro` in 1.4.
- **G3. The restrictions.** The proposal's four rules plus two it left open. **Recommendation:** all of these are fixed rules (errors, under every profile), listed by `quiz rules`, each naming the files and the values that differ:
  - `bundle.mixed-kind`
  - `bundle.mixed-look`
  - `bundle.mixed-theme` (theme and font, compared as effective values)
  - `bundle.mixed-lang` (`ui_lang` only)
  - `bundle.duplicate-id`: two papers with the same quiz id would share autosave keys and element ids.
  - `bundle.survey`: a bundle of surveys is not in 1.4, since there is no score for the course's list to show.
  - `bundle.mode`, from G1.

  Each paper is first checked under its own profile, as `check` does, and the bundle is refused if any paper has errors.
- **G4. Timers.** A timed quiz the learner leaves mid-attempt: pause its clock or keep it running? **Recommendation:** it keeps running, as in an exam, and the course's list shows its time left. A paper that runs out while away is submitted as now, and is shown as submitted when the learner comes back.
- **G5. Export and the `bundle` field.** **Recommendation:** one results file per quiz, as now (no "Export all" in 1.4). Each file carries the reserved `"bundle": {"hash", "sitting"}`:
  - `hash`: from the papers' hashes, their order and the mode.
  - `sitting`: a random id minted when the learner first starts any quiz of the bundle, kept in the page's storage.

  The plain `quiz grade`, `replay` and `library` ignore the field, as the schema already allows; a test shows it. Writing it now costs little and lets a later `bundle grade` group a sitting's files.
- **G6. Size: seam 4 was never built.** TECHNICAL_DESIGN.md, section 7, seam 4 says assets are stored once per page by hash. They are not: `src/build/render.ts` inlines a `data:` URI at every use, so an image shared by three quizzes (or used twice in one) is carried each time. **Recommendation:**
  - 1.4 does not build seam 4. The pre-rendered HTML needs the URI in place (printing, no-JS reading), and replacing it would mean `img-src blob:` in the CSP.
  - `build.size` applies to the bundle page as a whole, and over `warn-mb` its message names the three heaviest papers.
  - Section 7 is corrected to say seam 4 is open, and the proposal's size question is closed this way. Revisit if a real course passes the warning.
- **G7. The 300-question budget: seam 5 was never built either.** The page pre-renders every quiz (`App` maps over all of them). A course of ten quizzes of 30 questions is 300 questions, the budget's size. **Recommendation:**
  - 1.4 pre-renders every paper, as the page does now.
  - The budget test gains a 300-question bundle (ten papers of 30), held to the same 1000 ms.
  - Rendering only the open quiz (seam 5) is built only if that test fails.
- **G8. The page's layout: a list, not a left bar.** The proposal draws a permanent left bar listing the quizzes. The page already has a docked top bar and a right-hand sidebar (the map and the materials), so a third column crowds 1280 px and has no place on a phone. **Recommendation:** the bundle page opens on a **course list** (each paper's title, question count, progress, time left, score once submitted; locked papers greyed under `level`, with what unlocks them). Choosing a paper opens its normal start screen. A **Course** button at the left of the top bar goes back to the list, and the attempt keeps its state. The same model on a phone. Draw the boards **Bundle**, **BundleLevel** and **BundlePhone** on the Design canvas before 9b is briefed, as for step 8's G10.
- **G9. `level` and its unlocking.** **Recommendation:**
  - `unlock: done` unlocks the next paper when this one is submitted.
  - `unlock: 80%` unlocks it when a submit scores at least 80% of the automatically graded points. Points waiting for a grade (essays, code) are left out of both sides, and the list says so.
  - A later retake that scores lower never relocks.
  - "Take again" and Retry missed work on a paper as they do on a single quiz.
  - The unlock state lives in the page's storage, so clearing it relocks. This is a learning aid on the learner's own device, never a control.
- **G10. Papers in the rapid view.** **Recommendation:** each paper keeps its own `view`, like its `feedback`, so a course may mix drill papers and normal ones. `view` is not a `bundle.*` restriction.
- **G11. `quiz bundle build`'s options.** **Recommendation:**
  - It takes: `-o OUT`, `--json` (one line, as `build`'s), `--fonts quiz|all|none` (`quiz` meaning the papers' shared font), `--built-at`, `--strict`, `--ui-lang` (applied to every paper, after the restrictions), `--profile` and `--config` as `check` takes them.
  - It does not take `--watch`, `--print`, `--serve` or `--seed`: each exits 2 with a line saying the option is not for bundles.
  - `bundle check` takes `--json`, `--strict`, `--profile` and `--config`.
  - Shell completion knows both.
- **G12. The page's storage keys.** Today a quiz's autosave key is per quiz (`attemptKey`). The same quiz opened on its own and inside a bundle would then share one saved attempt. **Recommendation:** inside a bundle the key is prefixed with the bundle's `id`, so the two never resume each other's attempt. A single-quiz page's keys do not change.

## Slices

| Slice | Content | Needs |
|---|---|---|
| **9a** | The core and the commands: `BUNDLE.yaml`, the `bundle.*` rules, `quiz bundle check`, `quiz bundle build` writing a page of the papers under `mode: quiz`, laid out as the seam already renders them (one after another), the `bundle` field, storage keys, the size and budget tests | G1 to G7, G10 to G12 |
| **9b** | The course list and `mode: level` as the boards draw them; the guide, the skill, an example under `examples/`; screenshots; version `1.4.0`; ship | 9a reviewed, G8, G9, the boards |

## Slice 9a: the core and the commands

**Briefed on 2026-11-23, on the recommendations of G1 to G7 and G10 to G12.** It is revised to match once the owner decides, and handed over only then. Not shipped on its own: 9b ships 1.4.0.

### Read first

- This plan: Goal, Rules, Gaps. [proposals/multi-quiz-bundle.md](../design/proposals/multi-quiz-bundle.md); [proposals/interactions.md](../design/proposals/interactions.md), "Bundles ×".
- TECHNICAL_DESIGN.md: section 5 (the rule catalogue and how fixed rules are registered), section 7 ("Seams for later features" and foundation 9), section 8 (the page; the budget). COMMANDS.md: `quiz build` (options, size, `--json`, exit codes) and `quiz check`. QUIZ_SYNTAX.md, section 2 (front matter, profiles and kinds).
- `src/build/page.ts` (`buildPage` takes a list; the look comes from the first quiz), `src/page/store.ts` (state keyed by quiz; `attemptKey`), `src/page/App.tsx`, `src/page/saved.ts`, `src/core/attempt/` (the results schema and its `bundle` key), `src/core/rules/fixed.ts`, `src/cli/build.ts`, `src/cli/check.ts`, `src/cli/main.ts`, `src/cli/complete.ts`; `test/build/page.test.ts` ("two quizzes on one page", the seam test), `test/cli-graph.test.ts`, the budget spec under `e2e/`.

### Tasks

1. **`core/bundle/`, pure.** The `BUNDLE.yaml` schema (G2) with line numbers for every finding, as front matter has. The restriction rules (G3), each registered as a fixed rule with its example, as the other fixed rules are. The bundle hash (G5). Unit tests for every key, every rule (one passing and one failing case each) and the hash's stability. No `node:*` import.
2. **`quiz bundle check BUNDLE.yaml`.** Each paper is checked under its profile, then the restrictions are applied; the output is `check`'s, per file and then for the bundle. `--json` gives `check`'s shape plus a `bundle` object, and the exit codes are `check`'s. It never loads the page builder: extend `test/cli-graph.test.ts`. Goldens for a clean bundle and for each rule.
3. **`quiz bundle build BUNDLE.yaml`.** It checks as in task 2, then calls `buildPage` with the papers in order. The page data gains an optional `bundle: {id, title, mode, unlock?, hash}`; under it the store prefixes its storage keys with the id (G12), mints the sitting when any paper first starts and writes the `bundle` field into every export (G5). Options and refusals as in G11. Size as in G6, the message naming the three heaviest papers. The output defaults to `<id>.html` next to the YAML, and its `--json` line matches `build`'s. A single-quiz page carries no `bundle` key and builds byte-identically: test it on every example. In 9a the papers show one after another, as the seam test renders them; the course list is 9b's.
4. **Timers (G4).** Two timed papers on one page: starting the second leaves the first's clock running, and a paper whose time runs out while another is open is submitted. A unit test with an injected clock, and a Playwright test.
5. **Tests.**
   - Unit: the schema, the rules and the hash; the storage prefix; the `bundle` field in an export, ignored by `quiz grade` (same score with and without it), `replay` and `library import`.
   - Playwright, both browsers: a three-paper bundle (two normal papers, one `view: rapid`, G10) built and opened. Each paper is taken and exported, and `quiz grade` on each file gives the page's score. The same quiz built alone and inside the bundle keeps two separate saved attempts. axe passes.
   - The budget (G7): a bundle of ten 30-question papers is held to the 300-question budget's 1000 ms, alone and before the rest, as the budget runs now.
6. **The design, as decided.** COMMANDS.md gains `quiz bundle check` and `quiz bundle build`. TECHNICAL_DESIGN.md, section 5, gains the `bundle.*` rules, and section 7 says seams 4 and 5 are open (G6, G7). QUIZ_SYNTAX.md gains `BUNDLE.yaml`. The proposal's status becomes "accepted for 1.4, file only", and its open questions on size, timers and export are closed as decided.
7. **Goldens.** `npm run golden:update`; list every changed golden and explain it. Expected: new `bundle` goldens, `rules` (the new rows) and `top` (the new command group); no `build` golden changes.

### Done when

- `npm run build`, then `npm run check` as one command, nothing else running, passes. Report each part's counts and times and the budgets (the single-quiz 300 questions, and the bundle's).
- No golden changes except those listed and explained; a few commits, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task, anything done differently and why, the changed goldens, the counts and times, the budgets, the commits, and any new gap (from G13) with a recommendation.

## Slice 9b: the course list and `level` (outline)

Briefed after 9a's review, from G8, G9 and the boards. In outline:

- The course list as the boards draw it: opening on it, the Course button, each paper's progress, time left and score.
- `mode: level` and its unlocking, with locked papers shown greyed.
- A "Bundles" part in `guide/GUIDE.md`, with examples that pass `bundle check`, and a line in `skill/SKILL.md` on when an agent offers a bundle (several quizzes for one course, sent as one file).
- `examples/course/`: three papers and a `BUNDLE.yaml`.
- Screenshots in `docs/screens/9b/` matching the boards.
- Version `1.4.0` in every place 1.3.0 has it.
- Ship on the owner's yes: `main` fast-forwarded, tag `v1.4.0`, packed and installed.
