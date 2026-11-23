# Step 9: several quizzes in one file (1.4)

## Handoff (2026-11-23): start here

A new session picks up from this section alone; it needs no earlier chat.

### How the work runs

As in step 8 ([archive/STEP8.md](archive/STEP8.md), Handoff): the planner writes a slice's full brief here, commits it, and hands it to **one implementing agent** once the owner approves it. Which model builds each slice is G16. The agent implements and commits (never pushes) and reports. The planner reviews and brings every gap to the owner with a recommendation; the owner decides, and the decisions go into `docs/design/` as plain statements. Commit after every round. Gaps are numbered from **G1**; decided ones move to `STEP9-GAPS.md`.

**Where the work is:** the Linux server, `/home/ibmelab/fullmark`, cloned from the bundle file of 2026-11-23 (`origin` is that file; there is no GitHub remote and no credentials). Work happens on a branch built on `main` and is fast-forwarded into `main` after the review. `npm run check` runs here in about 7 minutes with Chromium and Firefox both installed. 1.3.0 is installed from `~/fullmark-dist/` into `~/.local`.

### Where it stands

| Slice | State | Commits |
|---|---|---|
| plan | rewritten (2026-11-23) after the owner's direction: **a bundle must do what separate files cannot** (unlocking, one shared clock, one sitting), and everything ships as **1.4.0**. **G1 to G21 decided** (2026-11-23) and written into the design | this file, [STEP9-GAPS.md](STEP9-GAPS.md) |
| G8 boards | drawn (2026-11-23) on the Design canvas, from the row "Bundle: moving between papers" down; **G8 decided: Home 1, and A + the hybrid map with segmented rings**; edge cases (a large course) drawn for G20 | `docs/mockup/boards/Bundle*.dc.html` |
| 9a | built (the first agent cut off; a second finished from its WIP) and **reviewed (2026-11-24)**: `npm run check` passes; on its branch, not yet in `main` | `3bc96f0b`, `aaebface`, `f64de4d3` and the review |
| 9b, 9c, 9d | outlined; briefed in turn after each review | |

### Next

1. **Waiting on the owner:** G22, G23 and G25 to G28 (G24 is decided). Then G22 to G28 move to STEP9-GAPS.md and into the design, and 9b is briefed for Opus from G4, G8, G9, G19 to G21, G22, G24 to G26, G28, the BundleHomeSplit and BundleHybrid boards, and 9a's nits.
2. **9a's branch** stays apart until the owner says to bring it into `main` (it is rebased onto `main`'s docs-only commits first, then fast-forwarded); nothing ships until 9d.
3. **Still waiting on the owner (from step 8):** pushing `main` and the tags `v1.1.0` to `v1.3.0` to GitHub; then the planner reads the CI run for fish's completion and Playwright on Linux.

## Goal

"Just send me an HTML quiz of the whole course." A teacher writes a `BUNDLE.yaml` naming several quizzes, and `quiz bundle build` writes **one offline HTML file** holding them all. The file must earn its place by doing what separate files cannot, since those cannot see each other:

- **`mode: free`**: any paper, in any order, with the course's progress on one screen.
- **`mode: level`**: papers in turn, the next one unlocking on a submit or on a score.
- **`mode: exam`**: a sitting. **One clock** for all the papers, moving freely between them, **one Submit** that ends the sitting, an **overall score**, and **one file** to send back.

The design: [proposals/multi-quiz-bundle.md](../design/proposals/multi-quiz-bundle.md), as decided below; the seams are in TECHNICAL_DESIGN.md, section 7, "Seams for later features".

**Not in 1.4:**
- the commands `bundle serve`, `grade`, `inspect`, `replay` and `stats`;
- the IELTS-style exam (a time for each paper, in turn, no going back) and the banded or IELTS overall score;
- the library side (sessions, registered bundles);
- printing a bundle;
- Retry missed across the course: the first candidate for 1.5, since it needs an attempt that spans quizzes.

**Done when:**
- A course example builds and plays to the end in both browsers in each mode.
- Each exported file, the sitting file included, grades with the plain `quiz grade` to the score the page showed.
- `bundle check` refuses each `bundle.*` case with its rule.
- A single-quiz page is byte-identical to 1.3.0's apart from the version.
- `1.4.0` is installed.

## Rules for every slice

Step 8's rules hold ([archive/STEP8.md](archive/STEP8.md), "Rules for every slice", extending step 7's and earlier). In particular:

- **`build/` and `serve/` stay bundle-agnostic** (TECHNICAL_DESIGN.md, section 7). They take a list of quizzes. Only `cli/`, `page/bundle/` and the sitting reader in `quiz grade` import `core/bundle/`.
- **A command loads only what it uses.** `bundle check` never loads the page builder, and `grade` on a plain results file loads nothing new; `test/cli-graph.test.ts` grows to say so.
- **A single-quiz page does not change.** Every slice builds every example and compares it with 1.3.0's output, apart from the version.
- The check runs on this Linux server now; Windows is no longer the reference machine. A failure is environmental only when its cause is shown.

## Gaps

G1 to G21 are decided ([STEP9-GAPS.md](STEP9-GAPS.md)), all as recommended, and written into the design: QUIZ_SYNTAX.md (section 11, `BUNDLE.yaml`; section 8a, the `bundle.*` rules), COMMANDS.md (`quiz bundle build`, `quiz bundle check`; `quiz grade` reading a sitting file; `replay` and the library refusing it), TECHNICAL_DESIGN.md (section 4, a bundle's files and the sitting file; section 7, seams 4 and 5, bundles as built and the bundle budget; section 8, the rows "Bundle home" to "Bundle materials"), USER_DESIGN.md and [proposals/multi-quiz-bundle.md](../design/proposals/multi-quiz-bundle.md). The boards are the Bundle rows on the Design canvas, copied in [docs/mockup/boards/](../mockup/README.md). Step 7's G4 (the styled guide output) stays open until that output is built. New gaps are added here from G29.

**From 9a's review and the owner's design rounds (2026-11-24).** 9a's agent raised none. G24 is decided; the others wait on the owner, each with a recommendation.

- **G22. When a sitting begins and ends under `free` and `level`.** 9a mints the sitting when a paper first starts and keeps it in the page's storage for good, so files sent weeks apart claim one sitting, and a later `bundle grade` would treat them as one. **Recommendation:** under `exam` a sitting is one run, from Start to Submit all. Under `free` and `level`, a new sitting begins when every paper has been submitted and the learner starts one again; retaking a single paper keeps the current sitting. (9b, 9c)
- **G23. Retakes after an exam sitting.** **Recommendation:** after Submit all, Retry missed on a paper is untimed practice, as on a single quiz, and never changes the sitting or its overall score; taking the sitting again starts a new sitting, from the home only. (9c)
- **G24. No start screen per paper; the home carries each paper.** **Decided by the owner (2026-11-24):** inside a bundle no paper shows its own start screen (it made the bundle feel like an index page). The home is **split**: the papers on the left; on the right the chosen paper with only what it alone has (three tiles: parts, time, pass mark; What to take, the whole paper or one part; two rules: its feedback, and its clock or view; Start, Continue or Review); how papers relate stays in the course's rules. On a phone, split falls back to expand: the chosen row opens in place as a mini start page. Boards: BundleHomeSplit, BundleHomeSplitOpen, BundleHomeSplitExam, BundleHomeSplitLevel, BundleHomeExpandPhone. Moves to STEP9-GAPS.md and into the design with the others. (9b)
- **G25. Back and a URL fragment per paper.** The page is one file, so the browser's Back from a paper leaves it. **Recommendation:** each paper has its own fragment (`#<quiz id>`), so Back returns to the home and a link can open a paper; the seam already scopes ids and fragments by quiz. (9b)
- **G26. Unlocking a paper with nothing graded automatically.** `unlock: 80%` of zero points. **Recommendation:** a paper with no automatically graded points unlocks the next on submit, and the home says so. (9b)
- **G27. An overall pass mark?** **Recommendation:** not in 1.4. The overall card shows the percentage; each paper keeps its own `pass_mark`. A bundle-level pass mark can come with the banded overall score. (9c)
- **G28. Wording and a key.** **Recommendation:** the planner writes the new interface text in English and Vietnamese into 9b's brief for the owner to check, and `P` opens the paper list, beside `Q` and `M`. (9b)

## Slices

| Slice | Content | Model (G16) | Needs |
|---|---|---|---|
| **9a** | The core and the commands: `BUNDLE.yaml`, the `bundle.*` rules (all three modes, G19's included), `quiz bundle check`, `quiz bundle build` writing the papers into one page (one after another, as the seam renders them), the `bundle` field, the storage keys, the size and the budget; the sample course, `examples/course/`, with a bundle per mode | Sonnet | G1 to G3, G10 (the field), G11 to G16, G19 |
| **9b** | The page: moving between papers as G8 decides, the course's list, `free` and `level` with its unlocking, the clocks of G4 | Opus | 9a reviewed, G4, G8, G9, the boards |
| **9c** | `exam`: the sitting's clock, one Submit, the overall score, resume after a reload; the finished course's map (G18) | Opus | 9b reviewed, G5 to G7, G18 |
| **9d** | The sitting file and `quiz grade` reading it; the guide, the skill, `examples/course/`; screenshots; version `1.4.0`; ship | Sonnet | 9c reviewed, G10 |

## Slice 9a: the core and the commands

**Briefed on 2026-11-23, from G1 to G21 as decided** ([STEP9-GAPS.md](STEP9-GAPS.md)), all written into the design. Not shipped on its own: 9d ships 1.4.0. Built on Sonnet (G16).

### Read first

- This plan: Goal, Rules, Gaps; [STEP9-GAPS.md](STEP9-GAPS.md) for why each decision was made.
- **The design, which wins:** QUIZ_SYNTAX.md, section 11 (`BUNDLE.yaml`) and section 8a (the `bundle.*` rules); COMMANDS.md, `quiz bundle build` and `quiz bundle check`; TECHNICAL_DESIGN.md, section 4 ("A bundle's files"), section 7 (seams 4 and 5, "Bundles, as built in 1.4", the bundle budget).
- TECHNICAL_DESIGN.md: section 5 (the rule catalogue and how fixed rules are registered), section 7 ("Seams for later features" and foundation 9), section 8 (the page; the budget). COMMANDS.md: `quiz build` (options, size, `--json`, exit codes) and `quiz check`. QUIZ_SYNTAX.md, section 2 (front matter, profiles and kinds, `time_limit`).
- `src/build/page.ts` (`buildPage` takes a list; the look comes from the first quiz), `src/page/store.ts` (state keyed by quiz; `attemptKey`), `src/page/App.tsx`, `src/page/saved.ts`, `src/core/attempt/serialise.ts` and `results.ts` (the `bundle` key), `src/core/rules/fixed.ts`, `src/core/parse/front-matter.ts` (how a key and its line are read), `src/cli/build.ts`, `src/cli/check.ts`, `src/cli/main.ts`, `src/cli/complete.ts`; `test/build/page.test.ts` ("two quizzes on one page", the seam test), `test/cli-graph.test.ts`, `e2e/budget.spec.ts`.

### Tasks

1. **`core/bundle/`, pure.** The `BUNDLE.yaml` schema (G2), with a line number on every finding as front matter has. The rules (G3), each registered as a fixed rule with its example, as the other fixed rules are. The bundle hash (G10). Unit tests for every key, every rule (one passing case and one failing case each) and the hash's stability. The rules are the nine of QUIZ_SYNTAX.md, section 8a, `bundle.mixed-materials` included. No `node:*` import.
2. **`quiz bundle check BUNDLE.yaml`.** Each paper is checked under its profile, then the rules are applied; the output is `check`'s, per file and then for the bundle. `--json` gives `check`'s shape plus a `bundle` object, and the exit codes are `check`'s. It never loads the page builder: extend `test/cli-graph.test.ts`. Goldens for a clean bundle of each mode and for each rule.
3. **`quiz bundle build BUNDLE.yaml`.**
   - It checks as in task 2, then calls `buildPage` with the papers in order.
   - The page data gains an optional `bundle: {id, title, mode, unlock?, timeLimit?, hash}`.
   - Under it the store prefixes its storage keys with the id (G15), mints the sitting when any paper first starts, and writes the `bundle` field into every export (G10).
   - Options and refusals as in G14. Size as in G11, the message naming the three heaviest papers.
   - The output defaults to `<id>.html` next to the YAML; its `--json` line matches `build`'s.
   - A single-quiz page carries no `bundle` key and builds byte-identically: test it on every example.
   - In 9a the papers show one after another, as the seam test renders them, whatever the mode; moving between them is 9b's, the sitting 9c's.
4. **Tests.**
   - Unit: the schema, the rules and the hash; the storage prefix; the `bundle` field in an export, ignored by `quiz grade` (the same score with and without it), `replay` and `library import`.
   - Playwright, both browsers: a three-paper `free` bundle (two normal papers and one `view: rapid`, G13) built and opened. Each paper is taken and exported, and `quiz grade` on each file gives the page's score. The same quiz built alone and inside the bundle keeps two saved attempts apart. axe passes.
   - The budget (G12, G20): a bundle of ten 30-question papers, and the large course of the canvas (nine papers, 219 questions, one paper of 72 questions in 9 parts, papers with and without parts), are each held to the 300-question budget's 1000 ms, generated as the 300-question fixture is, run alone and before the rest, as the budget runs now.
5. **The sample course,** written first, since every later slice tests on it.
   - `examples/course/`: three short papers on one subject, 6 to 8 questions each, of kind `exam` and with no `time_limit` of their own, so that the same papers pass in every mode. Between them they hold a passage, maths, an image, parts in two of them and none in the third, and one `view: rapid` paper (G13). Every paper lists the same one `materials` sheet (G19).
   - Three bundles over them: `free.yaml`, `level.yaml` (`unlock: 80%`) and `exam.yaml` (`time_limit: 30m`).
   - `npm run samples` builds the three pages beside the other samples, for the owner to try by hand.
   - `test/fixtures/bundle/invalid/`: one bundle per `bundle.*` rule and per refused key, used by task 2's goldens.
6. **Goldens.** `npm run golden:update`; list every changed golden and explain it. Expected: new `bundle` goldens, `rules` (the new rows) and `top` (the new command group); no `build` golden changes.

### Done when

- `npm run build`, then `npm run check` as one command, nothing else running, passes. Report each part's counts and times and the budgets (the single-quiz 300 questions, and the bundle's).
- No golden changes except those listed and explained; a few commits, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task, anything done differently and why, the changed goldens, the counts and times, the budgets, the commits, and any new gap (from G22) with a recommendation.

### Review (2026-11-24)

The first agent was cut off when the session ended, before it committed, ran the check or reported; its work was saved as a WIP commit and a second agent (Sonnet, on the owner's word) finished from it. Three commits on `worktree-agent-a89af465c184f09b2`, nothing pushed: `3bc96f0b` (the WIP, kept), `aaebface` (goldens, lint, the section 8a fixture test), `f64de4d3` (library hashes; the build-file example test skips `examples/course`, which holds bundles).

- **Done as briefed:** `src/core/bundle/` (schema, the nine fixed rules, the hash over the mode and the papers' hashes in order), `quiz bundle check` and `quiz bundle build` (`src/cli/bundle-check.ts`, `bundle-build.ts`), the page data's optional `bundle`, storage keys under the bundle's id, the sitting and the `bundle` field in every export; `examples/course/` (three exam-kind papers with one shared sheet, an image, a passage, parts in two, a rapid paper; `free.yaml`, `level.yaml`, `exam.yaml`) and `npm run samples` building them; 26 invalid fixtures; tests in `test/bundle/` and `e2e/bundle.spec.ts`; the budget for the ten-paper bundle and the large course.
- **The check, run by the planner** (`npm run build && npm run check`, nothing else running; 7 min 15 s): typecheck, Biome and knip clean; startup tests 4 of 4; Vitest 4174 passed, 3 skipped (175 files, 82.9 s); the budgets in Chromium and Firefox: 300 questions 349 and 610 ms, the ten-paper bundle 227 and 404 ms, the large course 221 and 420 ms (limit 1000); Playwright 961 passed, 567 skipped by design. The agent's run matched. The page runtime is 62,241 bytes gzipped (61,959 before), under 64 KB.
- **Goldens:** 82 changed in `test/golden` and 5 in `test/fixtures/library-history`, 253 new under `test/golden/bundle/`. **The brief was wrong** that no `build` golden would change: the bundle code is in the shared page runtime, so every page's runtime script and its CSP hash change (as the rapid view's did in 1.3.0). The planner compared all 25 changed single-quiz pages with their `bc30b34f` versions with the runtime script and the `script-src` hash set aside: all 25 are identical, data, markup and style. The rest follow: byte sizes (4), commit hashes (11), `check.json` listing the nine new fixed rules in every version's rule set, as `view.type` did in step 8 (28), `rules` (17), `top` (2).
- **By hand:** `bundle check` on the three course bundles, 0 errors each; `bundle build --json` one line, as `build`'s; `--watch` exits 2 ("--watch is not for bundles"); an unknown key is `syntax.unknown-key` at its line, naming the keys; the `- file: … time:` form is refused ("not in this version"); `quiz rules` lists the nine rules; the built exam page opens with no error, its data carrying the bundle (mode, a 1800 s clock, the hash) and the three papers, its title the bundle's. As briefed for 9a, the papers show one after another, each with its own start screen, which G24 replaces in 9b.
- **Done differently, not reported by the agent, accepted:** with several papers on one page, each paper's rules box, sidebar and passage take an accessible name with the paper's title, so no two landmarks share a name (axe). `golden:update` does not rewrite `test/fixtures/library-history/lib`; the agent regenerated it by hand. A later slice that adds fixed rules must do the same.
- **Nits, for 9b's first tasks:** the sample course's section titles begin with "Part 1:", so the page shows "Part 1 · Part 1: Periods and frequencies"; its sections should be titled without the number. `bundle check` names a bundle whose file fails to parse as "bundle" with no id.

No gap from the agent. G22 to G28 above come from the planner's reading and the owner's design rounds.

## Slices 9b to 9d (outline)

Each is briefed after the review of the one before it.

- **9b, the page (Opus).**
  - Moving between papers as G8 decides, built to the boards drawn from the chosen mockup.
  - The course's home (Home 1): each paper's progress, time left and score.
  - One Materials panel for the bundle, on every paper and on the home (G19).
  - `level` and its unlocking (G9), with locked papers greyed and what unlocks them.
  - The clocks of G4.
  - Playwright in both browsers for every path, from the keyboard and by pointer; axe.
- **9c, the `exam` sitting (Opus).**
  - The sitting's clock (G5): Start on the list, the top bar's clock, the timed-out submit of every paper, resume after a reload, Focus mode.
  - One Submit and its dialog (G6).
  - The overall card (G7), and under it the finished course's map from Home 3's cards (G18), for every mode.
  - A rapid paper inside a sitting (G13).
- **9d, the sitting file and the release (Sonnet).**
  - The sitting export, and `quiz grade` reading it (G10), with goldens; `replay` and `library` refusing it.
  - A "Bundles" part in `guide/GUIDE.md`, with examples that pass `bundle check`, pointing at `examples/course/`.
  - A line in `skill/SKILL.md` on when an agent offers a bundle: a course sent as one file, a mock exam from several papers.
  - Screenshots in `docs/screens/9/` matching the boards.
  - Version `1.4.0` in every place 1.3.0 has it; then ship on the owner's yes (`main` fast-forwarded, tag `v1.4.0`, packed and installed).
