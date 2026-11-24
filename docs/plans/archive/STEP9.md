# Step 9: several quizzes in one file (1.4)

> **Archived (2026-11-24).** Step 9 is closed. Its Goal holds: `examples/course/` builds and plays to the end in both browsers in each mode (`free`, `level`, `exam`); each exported file, the exam's sitting file included, grades with `quiz grade` to the score the page showed; `quiz bundle check` refuses each `bundle.*` case with its rule; a single-quiz page is byte-identical to 1.3.0's apart from the runtime, its hash and the version (and about 12 KB smaller). **Shipped as `1.4.0` (2026-11-24):** `main` fast-forwarded to `3690a900`, tag `v1.4.0` (annotated), packed after a fresh `npm run build` to `~/fullmark-dist/fullmark-1.4.0.tgz` (1.03 MB, 147 files) and installed with `npm install -g --prefix ~/.local`. Smoke test: `quiz --version` gives `fullmark 1.4.0`; `quiz bundle check examples/course/exam.yaml --strict` is clean and `quiz bundle build` writes the page; `examples/rapid` builds; `quiz guide` has "11. Bundles"; `quiz rules` lists the nine `bundle.*` rules. Decided gaps: [STEP9-GAPS.md](STEP9-GAPS.md), G1 to G43.
>
> **After step 9:** step 10 (1.5), the refactor, the bug sweep and three small features, in [../STEP10.md](../STEP10.md). The owner pushes `main` and the tags `v1.1.0` to `v1.4.0` to GitHub.

## Handoff (2026-11-24): start here

A new session picks up from this section alone; it needs no earlier chat.

### How the work runs

As in step 8 ([archive/STEP8.md](STEP8.md), Handoff): the planner writes a slice's full brief here, commits it, and hands it to **one implementing agent** once the owner approves it. Which model builds each slice is G16. The agent implements and commits (never pushes) and reports. The planner reviews and brings every gap to the owner with a recommendation; the owner decides, and the decisions go into `docs/design/` as plain statements. Commit after every round. Gaps are numbered from **G1**; decided ones move to `STEP9-GAPS.md`.

**Where the work is:** the Linux server, `/home/ibmelab/fullmark`, cloned from the bundle file of 2026-11-23 (`origin` is that file; there is no GitHub remote and no credentials). Work happens on a branch built on `main` and is fast-forwarded into `main` after the review. `npm run check` runs here in about 7 minutes with Chromium and Firefox both installed. 1.3.0 is installed from `~/fullmark-dist/` into `~/.local`.

### Where it stands

| Slice | State | Commits |
|---|---|---|
| plan | rewritten (2026-11-23) after the owner's direction: **a bundle must do what separate files cannot** (unlocking, one shared clock, one sitting), and everything ships as **1.4.0**. **G1 to G21 decided** (2026-11-23) and written into the design | this file, [STEP9-GAPS.md](STEP9-GAPS.md) |
| G8 boards | drawn (2026-11-23) on the Design canvas, from the row "Bundle: moving between papers" down; **G8 decided: Home 1, and A + the hybrid map with segmented rings**; edge cases (a large course) drawn for G20 | `docs/mockup/boards/Bundle*.dc.html` |
| 9a | built (the first agent cut off; a second finished from its WIP) and **reviewed (2026-11-24)**: `npm run check` passes; rebased onto `main` and fast-forwarded into it (2026-11-24) | `6517a80b`, `a6bdf2f8`, `9bb7431c` (rebased from `3bc96f0b`, `aaebface`, `f64de4d3`) and the review |
| 9b | built by one Opus agent and **reviewed (2026-11-24)**: `npm run check` passes; brought into `main` (2026-11-24); G29 to G34 decided as recommended | `bd7aa38b`, `d0aaf8d1`, `ff25af07`, `2a85e7bd` (rebased from `67353681`, `2119d61b`, `784f1f0e`, `4b79096e`) and the review |
| 9c | built by one Opus agent and **reviewed (2026-11-24)**: `npm run check` passes; brought into `main` (2026-11-24); G37 to G40 decided as recommended | `2c051e73`, `020ac114`, `5217c846`, `c86f2fa5`, `9a6b55cd` (rebased from `0d6e990c` … `221f8dd1`) and the review |
| 9d | briefed (2026-11-24): the bundle runtime, the card and retake fixes (G37 to G39) first, then the sitting file, `quiz grade` reading it, the guide, the skill, screenshots and `1.4.0`; built by one Sonnet agent and **reviewed (2026-11-24)**: `npm run check` passes; on its branch, not yet in `main`; G41 to G43 wait for the owner | `8876e047`, `817ec61b`, `b24694d5`, `379aada7`, `8910ea73` and the review |

### Next

1. **Waiting on the owner:** G41 to G43 (the Gaps section), and their yes to ship 1.4.0: 9d's branch rebased onto `main` and fast-forwarded, then the brief's last section (tag, pack, install, smoke test), then step 9 archived.
3. **Still waiting on the owner (from step 8):** pushing `main` and the tags `v1.1.0` to `v1.3.0` to GitHub; then the planner reads the CI run for fish's completion and Playwright on Linux.

## Goal

"Just send me an HTML quiz of the whole course." A teacher writes a `BUNDLE.yaml` naming several quizzes, and `quiz bundle build` writes **one offline HTML file** holding them all. The file must earn its place by doing what separate files cannot, since those cannot see each other:

- **`mode: free`**: any paper, in any order, with the course's progress on one screen.
- **`mode: level`**: papers in turn, the next one unlocking on a submit or on a score.
- **`mode: exam`**: a sitting. **One clock** for all the papers, moving freely between them, **one Submit** that ends the sitting, an **overall score**, and **one file** to send back.

The design: [proposals/multi-quiz-bundle.md](../../design/proposals/multi-quiz-bundle.md), as decided below; the seams are in TECHNICAL_DESIGN.md, section 7, "Seams for later features".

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

Step 8's rules hold ([archive/STEP8.md](STEP8.md), "Rules for every slice", extending step 7's and earlier). In particular:

- **`build/` and `serve/` stay bundle-agnostic** (TECHNICAL_DESIGN.md, section 7). They take a list of quizzes. Only `cli/`, `page/bundle/` and the sitting reader in `quiz grade` import `core/bundle/`.
- **A command loads only what it uses.** `bundle check` never loads the page builder, and `grade` on a plain results file loads nothing new; `test/cli-graph.test.ts` grows to say so.
- **A single-quiz page does not change.** Every slice builds every example and compares it with 1.3.0's output, apart from the version.
- The check runs on this Linux server now; Windows is no longer the reference machine. A failure is environmental only when its cause is shown.

## Gaps

G1 to G21 are decided ([STEP9-GAPS.md](STEP9-GAPS.md)), all as recommended, and written into the design: QUIZ_SYNTAX.md (section 11, `BUNDLE.yaml`; section 8a, the `bundle.*` rules), COMMANDS.md (`quiz bundle build`, `quiz bundle check`; `quiz grade` reading a sitting file; `replay` and the library refusing it), TECHNICAL_DESIGN.md (section 4, a bundle's files and the sitting file; section 7, seams 4 and 5, bundles as built and the bundle budget; section 8, the rows "Bundle home" to "Bundle materials"), USER_DESIGN.md and [proposals/multi-quiz-bundle.md](../../design/proposals/multi-quiz-bundle.md). The boards are the Bundle rows on the Design canvas, copied in [docs/mockup/boards/](../../mockup/README.md). Step 7's G4 (the styled guide output) stays open until that output is built. G35 and G36 are decided too.

G37 to G40 (from 9c's review) are decided as recommended and written into the design; G37 to G39 are 9d's first tasks. New gaps are added here from G44.

G41 to G43 (from 9d's review) are decided as recommended and written into the design; G42's `--help` line and G43's budget test go to step 10's 10b. New gaps are added here from G44.

**Open, from 9d's review (2026-11-24), for the owner:**

- **G41. A sitting file inside a library's `results/` is skipped, not refused.** A library command handed a stored sitting file refuses it (exit `2`), but `library grade --attempt` and the list commands build their attempt lists from files that parse as `results-v2`, so a sitting file there is silently absent. Nothing files one today. *Recommendation:* accept; refuse it properly when the library side of bundles is built.
- **G42. `--quiz` on `quiz grade` is now repeatable.** 9d needed it to grade a sitting file's papers (matched by `quizHash`), as COMMANDS.md's "A sitting file" already implies ("the `--quiz` files given"), but COMMANDS.md's conventions still say "`--quiz` is one quiz for all the results of `grade`", and `--help` is unchanged. *Recommendation:* accept; COMMANDS.md says `--quiz` may be given once per quiz, each results file graded against the one whose hash it carries; `--help` says so in 10b (one golden).
- **G43. The bundle runtime's budget.** The design's budget row has no limit of its own for the bundle runtime; 9d tested it against 64 KB. It is 23,067 (en) and 23,898 (vi) bytes gzipped, a bundle page's two runtimes 84,389 and 86,033. *Recommendation:* its own limit, **32 KB gzipped per language**, in the budget table and the budget test; the page runtime keeps its 64 KB.


G22 to G28 (from 9a's review and the owner's design rounds of 2026-11-24) are decided too, G24 by the owner's own choice and the others as recommended, and written into the design.

G29 to G34 (from 9b's review) are decided as recommended and written into the design; G30, G32, G33 and the two fixes from 9b's review are 9c's first tasks. New gaps are added here from G35.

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

## Slice 9b: the page, `free` and `level`

**Briefed on 2026-11-24, from G1 to G28 as decided** ([STEP9-GAPS.md](STEP9-GAPS.md)), all in the design. Built on **Opus** (G16), in its own worktree on a branch built on `main` after 9a is brought in. Not shipped on its own.

### Read first

- This plan: Goal, Rules, Gaps, 9a's section and its review. [STEP9-GAPS.md](STEP9-GAPS.md) for why.
- **The design, which wins:** TECHNICAL_DESIGN.md, section 8, the rows "Bundle home", "Moving between papers", "Bundle clocks", "Unlocking (`level`)" and "Bundle materials", and beside them "Start screen and part picker", "Top bar and status line", "Sidebar", "Focus mode"; section 4, "A bundle's files"; section 7, "Bundles, as built in 1.4". QUIZ_SYNTAX.md, section 11.
- **The boards** (Design canvas <https://claude.ai/artifact/HPX2k7wM7ENHVQLc3zzjL5>; sources in `docs/mockup/boards/`, listed in `docs/mockup/README.md`): the home, **BundleHomeSplit**, **BundleHomeSplitOpen**, **BundleHomeSplitLevel** and, for the phone, **BundleHomeExpandPhone**; moving between papers, **BundleHybrid**, **BundleHybridList**, **BundleHybridListRing**, **BundleHybridLarge**, **BundleHybridLargeListRing**, **BundleHybridPhone**; edge cases, **BundleLargeHome**, **BundleLargeLevel**. All come from one board, **Bundle**, whose Tweaks for 9b are `switch: hybrid`, `ringParts: yes`, `home: 1`, `homeDetail: split`. Where a board and the design differ, the design wins and the difference is reported. The boards' content (the Diagnostic Technology course) is made up; the build uses the real papers.
- Code: 9a's (`src/core/bundle/`, `src/cli/bundle-*.ts`, the page data's `bundle`, `store.ts`'s storage prefix and sitting); `src/page/App.tsx`, `src/page/store.ts`, `src/page/Sidebar.tsx`, `src/page/map.ts`, `src/page/start.ts`, `src/page/status.ts`, `src/page/keys.ts`, `src/page/saved.ts`, `src/page/dock.ts`, `src/core/i18n/en.ts` and `vi.ts`; `e2e/bundle.spec.ts`, `e2e/budget.spec.ts`.

### Tasks

0. **9a's nits.** The sample course's section titles lose their "Part 1:" (the page numbers parts itself). `bundle check` names a bundle whose file does not parse by the file's name, not "bundle".
1. **The home** ("Bundle home", G24). No paper shows a start screen of its own inside a bundle. The home in the start screen's language, with Papers as **split**: the rows on the left (a row chosen as a radio is; the open paper, else the first not started, chosen at first; a locked paper choosable), the chosen paper on the right with only what it alone has (title, description, three tiles, What to take, two rule cells, the actions), the course's rules holding how papers relate. Start (or Start part N) goes straight into the questions; Continue, Start over, Review and Take again do what they do on a single quiz, for that paper. On a phone, the chosen row opens in place as a mini start page (BundleHomeExpandPhone). The finished course's map (G18) and anything of `exam`'s sitting are 9c's; under `exam`, 9b shows the home and the papers as under `free`, with What to take as information.
2. **Moving between papers** ("Moving between papers", G8, G20, G21, G25, G28). The Course button at the left of the top bar. In a paper, the sidebar's map is the hybrid: the paper list button and its drop-down (each paper's segmented ring or lock, state and parts; the course's home at its foot), and under it the chosen paper's map exactly as a single quiz's; choosing a paper changes only the map; a square opens its question in that paper. Segmented rings in the list, on its button and in the home's rows. The map is the sidebar, under the full-width bar; on a phone it takes the screen below the bar, with Back. A URL fragment per paper (`#<quiz id>`; the home none), so Back returns to the home and a link opens a paper. `P` opens the paper list (never while a text field has the focus). The status line names the paper and its part. Long names are cut with an ellipsis, the whole name in the accessible name and a tooltip; the status line wraps between segments.
3. **One set of materials** ("Bundle materials", G19): one panel, the same on every paper and on the home, each sheet once.
4. **Clocks under `free` and `level`** ("Bundle clocks", G4): a timed paper keeps running while the learner is elsewhere; the home shows its time left; a paper whose time runs out while another is open is submitted, and shows as submitted. The clock is injected in unit tests.
5. **Unlocking** ("Unlocking (`level`)", G9, G26): `done`, or the share of the automatically graded points; pending points left out of both sides, and the home says so; a paper with none unlocks the next on submit; a lower retake never relocks; the state in the page's storage under the bundle's id.
6. **The sitting under `free` and `level`** (section 4, G22): a new sitting begins when every paper has been submitted and the learner starts one again; retaking one paper keeps it. 9a's minting changes to this.
7. **The words** (G28). The new text, in both catalogs, as below; reuse an existing string where the meaning is the same (`recommended`, `orOnePart`, `startOver`, `backToQuestion`, `questionOf`, `answeredOf`, `ruleSaved`). The owner checks this table before the slice starts; any change they make replaces it.

   | English | Vietnamese |
   |---|---|
   | Course (the top bar's button) | Khóa học |
   | Papers | Các đề |
   | Paper 2 of 4 | Đề 2 trên 4 |
   | Paper 2 · X-ray and CT | Đề 2 · X-ray and CT |
   | The whole paper | Toàn bộ đề |
   | Start part 2 | Làm phần 2 |
   | Take again | Làm lại |
   | Not started | Chưa làm |
   | Submitted · 85% | Đã nộp · 85% |
   | 1 of 4 submitted | Đã nộp 1 trên 4 |
   | Locked | Đã khóa |
   | Opens at 80% on X-ray and CT | Mở khi đạt 80% ở X-ray and CT |
   | Opens when X-ray and CT is submitted | Mở khi đã nộp X-ray and CT |
   | you are here | bạn đang ở đây |
   | Rules for this course | Quy tắc của khóa học |
   | Rules for this paper | Quy tắc của đề này |
   | Any order: take the papers in the order you like. | Thứ tự tùy ý: làm các đề theo thứ tự bạn muốn. |
   | In turn: a paper opens when you score 80% on the one before it. | Lần lượt: một đề mở khi bạn đạt 80% ở đề trước. |
   | Each on its own clock: a timed paper keeps running while you are in another. | Mỗi đề một đồng hồ: đề có giờ vẫn tính giờ khi bạn sang đề khác. |
   | Parts · Time · Pass mark (the tiles) | Số phần · Thời gian · Điểm đạt |
   | The course's home (the paper list's foot) | Trang khóa học |
   | P: the paper list (the keys line) | P: danh sách đề |
8. **Tests.**
   - Unit, with an injected clock and storage: unlocking (`done`, 80%, pending points, a paper with none, a lower retake), the sitting's lifecycle, a paper timing out while another is open, the fragment for each view.
   - Playwright, both browsers, on `examples/course/` and the large course, from the keyboard and by pointer: the home (choose a paper, Start, Start part N, Continue, Start over, Review, Take again, a locked paper's reason); moving between papers by the Course button, the paper list, a square, `P`, a fragment and Back; the materials on a paper and on the home; a timed paper running while away; `level` unlocking to the last paper; a phone at 390 × 844 (expand, the map below the bar with Back); the large course's columns scrolling and names cut; axe on the home, the open list and the map, light and dark.
   - Screenshots in `docs/screens/9b/` matching the boards named above (light and dark; 1280 × 940 and 390 × 844), for the owner to compare.
9. **Goldens.** `npm run golden:update`; every changed golden listed and explained. Single-quiz pages may change only in the runtime script, the style and their CSP hashes (compare them with the runtime and the hashes set aside, as 9a's review did); `bundle` goldens change with the page.

### Done when

- `npm run build`, then `npm run check` as one command, nothing else running, passes; each part's counts and times and the budgets reported (the page runtime under 64 KB gzipped).
- No golden changes except those listed and explained; a few commits, explicit paths, committed as each task ends; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task; anything done differently and why (where the build differs from the boards, and why); the changed goldens; the counts and times and the budgets; the screenshots' paths; the commits; any new gap from G29 with a recommendation.

### Review (2026-11-24)

Built by one Opus agent in its own worktree (branch `worktree-agent-ac4e23c5d55c29087`), from `main` at `42160b21`, in four commits: `67353681` (9a's nits), `2119d61b` (the page), `784f1f0e` (browser tests and screenshots), `4b79096e` (goldens).

**The check.** My run, `npm run build && npm run check` with nothing else running, passes in 7 min 25 s: typecheck, Biome and knip clean; startup tests 4 of 4; Vitest 4191 passed, 3 skipped, in 176 files; Playwright 977 passed and 607 skipped by design. Budgets, Chromium / Firefox: 300 questions 353 / 608 ms; ten-paper bundle 238 / 421 ms; large course 251 / 422 ms (limit 1000 ms). The page runtime is 64,784 bytes gzipped (the agent's count; limit 65,536): see G32.

**Goldens.** 34 changed in the page commit, 15 in the nits commit. I compared the 25 single-quiz pages with `main` with the runtime script and the `script-src` hash set aside: all 25 are identical, so the bundle's styles (a separate `dist/bundle.css`, added by `bundle build` only) leave single-quiz pages alone. The four byte-size goldens move with the runtime; the library's git hash with its fixture; the bundle goldens with the page and with the course's titles losing "Paper N:" and "Part N:".

**By hand.** `examples/course/level.yaml` built and opened in Chromium: a link to a locked paper (`#spectra`) opens the course's home and replaces the fragment; Start goes straight into the first paper (`#waves`); `P` opens the paper list; Back returns to the home. The 32 screenshots in `docs/screens/9b/` match the split and hybrid boards in layout and language.

**Done differently** (from the report, all accepted unless a gap says otherwise): the page imports only the page catalogs; the licences text moved to `info`; the font names to `core/font-families.ts`; bundle styles in `dist/bundle.css`; "Paper N:" dropped from the course's titles; course rules shown title over body; the paper list in place (G34); no Focus mode checkbox on the home; a link to a paper not started or locked opens the home on it; New attempt on a paper's results leads to the home; the phone's top bar wraps to two rows; the home's rings use the accent disc for a finished paper (G21); the fourth tile (G30).

**Found in review, to fix in 9c:**
- On the large course, the open list's last row ("Paper 9 … you are here") wraps to a third line and is cut by the list's height (`wide-light-large-list.png`); the row should keep its two lines, cutting the details with an ellipsis like the title.
- `bundle-build.ts` reads `dist/bundle.css` with the real `readFileSync`, not through the injected `io` as the runtime is read; it should go through `runtimeReaders`.

**Verdict:** 9b does what its brief asks and passes the check. The owner decided G29 to G34 as recommended, and 9b came into `main`.

## Slice 9c: `exam`, and the finished course

**Briefed on 2026-11-24**, from G5 to G7, G13, G18, G22, G23, G27 and G29 to G34 as decided ([STEP9-GAPS.md](STEP9-GAPS.md)), all in the design, and G35 and G36. Built on **Opus** (G16), in its own worktree on a branch built on `main` (9b is in it). Not shipped on its own.

### Read first

- This plan: Goal, Rules, Gaps, 9a's and 9b's sections and their reviews. [STEP9-GAPS.md](STEP9-GAPS.md) for why.
- **The design, which wins:** TECHNICAL_DESIGN.md, section 8, the rows "Bundle home" (the finished course, the tiles, the score's colour), "Bundle clocks" (the `exam` half), "The exam sitting", "Moving between papers"; beside them "Results", "Submit dialog", "Focus mode" and the rapid view's rows; section 4, "A bundle's files" (the sitting's lifecycle under `exam`); section 9, "The interface language is locked at build" ("Only the chosen catalog is bundled").
- **The boards** (Design canvas <https://claude.ai/artifact/HPX2k7wM7ENHVQLc3zzjL5>; sources in `docs/mockup/boards/`): **BundleHomeSplitExam**; **BundleExam** and **BundlePhone** under `mode: exam`; **BundleHome3** for the finished course. All come from **Bundle** (Tweaks `switch: hybrid`, `ringParts: yes`, `home: 1`, `homeDetail: split`, and `mode: exam` with `moment: mid` or `end`). The board's own text for these moments (its `banner`, `card` and `RULES` in the script) is where task 7's words come from. Where a board and the design differ, the design wins and the difference is reported.
- Code: 9b's `src/page/bundle/` (`Home.tsx`, `PaperList.tsx`, `logic.ts`, `info.ts`), `src/page/store.ts` (the runs, `submit`, the sitting, `go`), `src/page/App.tsx`, the Submit dialog, the results page, `src/page/status.ts`, `src/core/i18n/`, the page's build (`scripts/build-page.mjs` and `src/build/page.ts`), `e2e/bundle.spec.ts`, `e2e/screens-9b.spec.ts`, `e2e/budget.spec.ts`.

### Gaps decided before the slice

G35 (what the finished course's overall card offers) and G36 (taking a paper again from the finished course) were decided by the owner on 2026-11-24, as recommended; they are in [STEP9-GAPS.md](STEP9-GAPS.md) and in TECHNICAL_DESIGN.md's "Bundle home" row, and tasks 5 and 6 build them.

### Tasks

0. **From 9b's review and G29 to G34.**
   - **One catalog per page (G32), first,** so the rest fits: the page runtime carries only its page's language. The build makes one runtime per language (for example `dist/page.en.js` and `dist/page.vi.js`, each with its catalog alone), and `build`, `share`, `publish`, `serve` and `bundle build` choose the page's. Every page's runtime and CSP hash change once more; nothing else in a single-quiz page may. The budget test measures each runtime against the 64 KB limit, and the report gives both sizes.
   - **The home's fourth tile (G30):** under `free` "Time in all" (the papers' limits added, a dash when none is timed); under `level` "To unlock" with "80%" or "Submit"; under `exam` "Time limit", the bundle's.
   - **The score's colour (G33):** the pass colour only when the score reaches the paper's `pass_mark` or, under `level`, the share that opens the next paper; else the text colour.
   - **The large list's last row:** a row keeps to two lines, its details cut with an ellipsis like its name (9b's `wide-light-large-list.png`).
   - **`dist/bundle.css`** read through the injected `io`, as the runtime is (`runtimeReaders`), not with the real `readFileSync`.
1. **The sitting's clock (G5, "Bundle clocks").** Under `exam`, What to take stays information; **Start** on the home starts every paper at once, with the bundle's `time_limit` as one absolute deadline, and opens the first paper. The top bar and the status line show the sitting's clock ("Sitting 42:10 left") whichever paper is open; the home shows it in the running banner and the paper rows say "on the sitting's clock". A reload resumes the sitting with the time used. When the time runs out, every paper is submitted as of the deadline with the timed-out note. Focus mode covers the whole sitting: moving between papers does not leave it. The clock is injected in unit tests.
2. **One Submit (G6, "The exam sitting").** The papers have no Submit of their own; the top bar's **Submit all** (on every paper, and on the home's running banner) opens the Submit dialog listing each paper with its answered and flagged counts, and the time left, with the single quiz's "Go to the first" (no squares, G18). Until Submit all, every answer can change, on any paper.
3. **A rapid paper inside a sitting (G13).** It keeps no going back inside itself; the learner may leave it, and returning opens its current question.
4. **The overall score (G7, G27).** After Submit all, or a timeout, the home shows the overall card: "Overall", the percentage, Points earned over possible, Time used over the limit; pending points as on a single quiz's results card; no overall pass mark. Each paper opens its own results page and review, as on a single quiz.
5. **The finished course (G18, G35, G36), in every mode.** When every paper of the current sitting is submitted (`free`, `level`) or the sitting has ended (`exam`), the home shows the overall card (G35) above Home 3's cards: one per paper, with its ring, its score and every question as a square of its map, ✓ and ✗ marked, pending marked as on the map; a square opens that paper's review at that question; each card's head carries its actions (G36).
6. **The sitting's lifecycle under `exam`** (section 4, G22, G23): a sitting is one run, from Start to Submit all or the deadline; after it, Retry missed on a paper is untimed practice and never changes the sitting or the overall card; **Take the sitting again** starts a new sitting from the home, with every paper new. Each paper's export carries its sitting, as in 9b (the sitting file is 9d's).
7. **The words.** The new text, in both catalogs, as below; reuse an existing string where the meaning is the same (`timeUsedCell`, `timedOutNote`, `flaggedCount`, `answeredOf`, the results card's pending words, `takeAgain`, `review`). The owner checks this table before the slice starts; any change they make replaces it.

   | English | Vietnamese |
   |---|---|
   | Submit all | Nộp toàn bộ |
   | Submit every paper? (the dialog's title) | Nộp toàn bộ các đề? |
   | The sitting is running | Lượt thi đang diễn ra |
   | 42:10 left of 1:30:00 · 17 of 40 answered across 4 papers | Còn 42:10 trên 1:30:00 · đã trả lời 17 trên 40 câu ở 4 đề |
   | Sitting 42:10 left (the status line) | Lượt thi còn 42:10 |
   | on the sitting's clock (a paper's row) | theo đồng hồ lượt thi |
   | The sitting is over | Lượt thi đã kết thúc |
   | Every paper is submitted | Đã nộp tất cả các đề |
   | 45 of 64 points, 70% overall | 45 trên 64 điểm, tổng 70% |
   | Overall (the card's label) | Tổng điểm |
   | Course (the card's label under `free` and `level`) | Khóa học |
   | Take the sitting again | Thi lại |
   | Time in all (the tile) | Tổng thời gian |
   | To unlock (the tile) | Để mở khóa |
   | One clock: 90 minutes for all 4 papers. Spend them as you like. | Một đồng hồ: 90 phút cho cả 4 đề, dùng tùy bạn. |
   | One Submit: Submit all ends the sitting. Until then every answer can change. | Nộp một lần: Nộp toàn bộ sẽ kết thúc lượt thi. Trước đó, mọi câu trả lời đều sửa được. |
   | When time runs out: every paper is submitted as it is. | Khi hết giờ: mọi đề được nộp như hiện có. |
   | Feedback after the sitting: answers and explanations appear once the sitting is submitted. (the paper's rule cell) | Phản hồi sau lượt thi: đáp án và lời giải hiện ra khi lượt thi đã được nộp. |
   | One clock: the sitting's clock runs for every paper. (the paper's rule cell) | Một đồng hồ: đồng hồ lượt thi tính cho mọi đề. |

8. **Tests.**
   - Unit, with an injected clock and storage: the sitting's deadline across a reload; the timeout submitting every paper as of the deadline; Submit all; the overall score with pending points; Retry missed after the sitting leaving it unchanged; Take the sitting again minting a new sitting; the finished course under each mode; G30's tile and G33's colour.
   - Playwright, both browsers, on `examples/course/exam.yaml` and the large course, from the keyboard and by pointer: Start, moving between papers on the one clock, a rapid paper left and returned to, the Submit all dialog and Go to the first, a reload mid-sitting, a timeout, the overall card and Home 3's cards with a square opening a review, Take the sitting again; `free` and `level` played to the finished course; a phone at 390 × 844; axe on the running home, the dialog and the finished course, light and dark.
   - Screenshots in `docs/screens/9c/` matching the boards named above (light and dark; 1280 × 940 and 390 × 844), for the owner to compare.
9. **Goldens.** `npm run golden:update`; every changed golden listed and explained. Single-quiz pages change only in the runtime script and its CSP hash (task 0's catalog split); compare them with the runtime and the hash set aside, as 9a's and 9b's reviews did. `bundle` goldens change with the page.

### Done when

- `npm run build`, then `npm run check` as one command, nothing else running, passes; each part's counts and times and the budgets reported (each language's runtime under 64 KB gzipped).
- No golden changes except those listed and explained; a few commits, explicit paths, committed as each task ends; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task; anything done differently and why (where the build differs from the boards, and why); the changed goldens; the counts and times and the budgets; the screenshots' paths; the commits; any new gap from G37 with a recommendation.

### Review (2026-11-24)

Built by one Opus agent in its own worktree (branch `worktree-agent-a679dc701c8534fbd`), from `main` at `da0b4438`; it hit the usage limit inside task 0 and the same agent was resumed with its work. Five commits: `0d6e990c` (one catalog per page; `bundle.css` through `runtimeReaders`), `1047bea0` (G30, G33, the list row, the words), `42456809` (the sitting and the finished course, with tests), `8f80bfb8` (screenshots), `221f8dd1` (goldens).

**The check.** My run, `npm run build && npm run check` with nothing else running, passes in 7 min 34 s: typecheck, Biome and knip clean; startup tests 4 of 4; Vitest 4203 passed, 3 skipped, in 177 files; Playwright 987 passed and 639 skipped by design. Budgets, Chromium / Firefox: 300 questions 358 / 622 ms; ten-paper bundle 251 / 420 ms; large course 246 / 406 ms (limit 1000 ms). The runtimes, gzipped: `page.en.js` 63,881 and `page.vi.js` 64,699 bytes (the agent's counts; limit 65,536): see G37. `page.en.js` carries no Vietnamese words and `page.vi.js` no English ones.

**Goldens.** 34 in each of the two golden rounds. I compared the 25 single-quiz pages with `da0b4438` with the runtime script and the `script-src` hash set aside: all 25 are identical. The six byte-size and library-hash goldens move with the runtime; the three bundle pages change with the page (the fourth tile, the exam's rule cells and Time tile).

**By hand.** `examples/course/exam.yaml` built and played in Chromium: Start opens the first paper (`#waves`) with Submit all and no Submit of its own; a reload mid-sitting resumes on that paper with the sitting's clock running ("Sitting 29:58 left"); Submit all and its dialog end the sitting; the home shows "The sitting is over" and Take the sitting again. The 36 screenshots in `docs/screens/9c/` match the exam and Home 3 boards in layout and language; the large list's last row keeps two lines.

**Done differently** (from the report; accepted unless a gap says otherwise): Take the sitting again starts at once (G39); the overall card under the title, above the tiles; the finished course's title and score in the card, not a banner (G38); an untimed `exam` sitting shows One Submit and Saved as you go, without the clock rules; on a phone the exam paper's third rule cell is One Submit; the exam paper's Time tile shows the sitting's time; Home 3's cards without a legend, their actions under the name; the record under every mode (G40); a rapid paper's last question in the sitting keeps its Finish label, disabled once committed.

**Verdict:** 9c does what its brief asks and passes the check; it can come into `main`. The owner decided G37 to G40 as recommended, and 9c came into `main`.

## Slice 9d: the sitting file, the guide, and 1.4.0

**Briefed on 2026-11-24**, from G10, G23 and G37 to G39 as decided ([STEP9-GAPS.md](STEP9-GAPS.md)), all in the design. Built on **Sonnet** (G16), in its own worktree on a branch built on `main` (9a to 9c are in it). The last slice of step 9: after its review, 1.4.0 ships on the owner's yes.

### Read first

- This plan: Goal ("Done when" is this slice's too), Rules, Gaps, and 9a's, 9b's and 9c's sections and reviews. [STEP9-GAPS.md](STEP9-GAPS.md) for why.
- **The design, which wins:** TECHNICAL_DESIGN.md, section 4, "A bundle's files" (the sitting file); section 7, "Bundles, as built in 1.4" (the bundle runtime) and the budget table; section 8, "Bundle home" (the finished course, the overall card) and "The exam sitting" (Download results, Take the sitting again). COMMANDS.md: `quiz bundle build`, `quiz bundle check`, `quiz grade` ("A sitting file"), `quiz replay` and the library commands refusing a sitting file. QUIZ_SYNTAX.md, section 11.
- How 1.3.0 was versioned and shipped: [archive/STEP8.md](STEP8.md), slice 8a's task 6 and the Handoff's first item.
- Code: `scripts/build-page.mjs` and `scripts/bundles.mjs` (the per-language runtimes, 9c), `src/cli/build.ts` (`runtimeReaders`, `readPageRuntimes`), `src/cli/bundle-build.ts`, `src/page/bundle/`, `src/page/main.tsx`, `src/page/App.tsx`, the page's export (`src/core/attempt/serialise.ts` and where the page downloads results), `src/cli/grade.ts`, `src/cli/replay.ts`, the library commands, `guide/GUIDE.md`, `skill/SKILL.md`, `e2e/bundle.spec.ts`, `e2e/budget.spec.ts`, the screenshot specs `e2e/screens-9b.spec.ts` and `e2e/screens-9c.spec.ts`.

### Tasks

0. **G37 to G39, first.**
   - **The bundle runtime (G37):** the bundle-only page code (`src/page/bundle/`: the home, the finished course, the paper list, the Submit all dialog, and what only they use) is built apart, one per language (for example `dist/bundle.en.js`, `dist/bundle.vi.js`), and only `bundle build` adds it to a page, after the page runtime, read through `runtimeReaders`. The page runtime reaches it through a small seam (a registry the bundle runtime fills before the page starts), so a single-quiz page carries no bundle code. Single-quiz pages change in the runtime script and its CSP hash only, and get smaller. The budget test measures the page runtime and the bundle runtime per language; the report gives the four sizes and the sum for a bundle page. Bundle pages stay under the size and time budgets.
   - **The overall card (G38):** drop the line "N of M points, X% overall" under its title; the card keeps its label, title, percentage and facts, its action under them, and no empty band.
   - **Take the sitting again (G39):** it returns the home to a sitting not started, every paper new, where Start begins the clock; G36's Take again on one paper is unchanged.
1. **The sitting file (G10; section 4).** Under `exam`, after the sitting ends, the overall card's **Download results** (the existing `download` words) writes one file, `<bundle id>-sitting-YYYYMMDD-HHMMSS.json`, as `{"format": "fullmark-sitting", "version": 1, "bundle": {hash, sitting}, "results": [results-v2, …]}`: each paper's `results-v2` exactly as its own export would be, in the bundle's order. A paper's own results page under `exam` keeps its Download results for that paper alone. Under `free` and `level` nothing changes (one file per paper). A JSON Schema for the sitting file sits beside the others, generated as they are.
2. **`quiz grade` reads a sitting file** (COMMANDS.md, "A sitting file"): wherever several results files are accepted, each paper inside is graded on its own against the `--quiz` files given, matched by `quizHash`, and `--json` reports them as several files; no overall line. `--web` refuses a sitting file with its message. A malformed sitting file (wrong `format`, a `version` other than 1, a `results` entry that is not `results-v2`) is refused with exit `2` and says why. `quiz grade` on a plain results file loads nothing new (`test/cli-graph.test.ts`).
3. **`replay` and every library command refuse a sitting file** with exit `2` and the design's message.
4. **The guide:** a "Bundles" part in `guide/GUIDE.md` after "Materials" (renumbering what follows, and the guide's own references to those numbers): what a bundle is for (what separate files cannot do), `BUNDLE.yaml` and its keys, the three modes, the rules that make papers agree, one set of materials, `quiz bundle check` and `quiz bundle build`, the sitting file and `quiz grade`; every example passes `quiz bundle check`, and it points at `examples/course/`. The guide's tests (examples checked) cover the new part.
5. **The skill:** in `skill/SKILL.md`, a line on when an agent offers a bundle (a course sent as one file, papers in turn, a mock exam from several papers), that `quiz bundle check` comes before `quiz bundle build`, and that a sitting file is graded with `quiz grade`.
6. **Screenshots** in `docs/screens/9/`: the course's home in each mode, a paper with the paper list open, the exam sitting running, the Submit all dialog, and the finished course (exam and free), light and dark, 1280 × 940 and 390 × 844, from one spec, for the owner to compare with the boards.
7. **Tests.** Unit: the sitting file's shape and schema; `quiz grade` on a sitting file, plain and `--json`, with goldens; each refusal (`--web`, malformed, `replay`, a library command) with goldens. Playwright, both browsers: an exam sitting played to the end, Download results caught, and the file graded with `quiz grade` to the overall card's points; Take the sitting again returning to a sitting not started; axe on the finished course. The startup and command-graph tests updated for anything new.
8. **The version** `1.4.0` in every place 1.3.0 has it (`package.json`, `package-lock.json`, `src/cli/main.ts`, `src/cli/brief.ts`, `README.md`, `test/cli.test.ts`, and any other the search finds), and README's status paragraph saying step 9 (several quizzes in one file, `quiz bundle`) is done in 1.4.0; then `npm run golden:update`, listing every changed golden and showing each differs only in the version (or, for pages, the runtime and its hash too).
9. **Goldens.** Every changed golden listed and explained. Single-quiz pages change only in the runtime script, its CSP hash and the version; compare them with `main` with those set aside, as the earlier reviews did.

### Done when

- `npm run build`, then `npm run check` as one command, nothing else running, passes; each part's counts and times and the budgets reported (each runtime's gzipped size).
- The step's Goal holds: the course builds and plays to the end in both browsers in each mode; each exported file, the sitting file included, grades with `quiz grade` to the score the page showed; `bundle check` refuses each `bundle.*` case; a single-quiz page is byte-identical to 1.3.0's apart from the runtime, its hash and the version.
- No golden changes except those listed and explained; a few commits, explicit paths, committed as each task ends; the model's `Co-Authored-By` line; no push, no tag, no install (shipping is the planner's, on the owner's yes).

### Report

What was done per task; anything done differently and why; the changed goldens; the counts and times and the budgets; the screenshots' paths; the commits; any new gap from G41 with a recommendation.

### After the review: shipping 1.4.0 (the planner, on the owner's yes)

As 1.3.0 was: `main` fast-forwarded to the reviewed branch; an annotated tag `v1.4.0`; a fresh `npm run build`, packed to `~/fullmark-dist/fullmark-1.4.0.tgz` and installed with `npm install -g --prefix ~/.local`; smoke test: `quiz --version` gives `fullmark 1.4.0`, `quiz bundle check examples/course/exam.yaml` is clean, `quiz bundle build` writes the page, `quiz guide` has "Bundles". Then step 9 is closed and archived.

### Review (2026-11-24)

Built by one Sonnet agent in its own worktree (branch `worktree-agent-ad818aed0db1c7695`), from `main` at `6f83ea2b`, in five commits: `8876e047` (tasks 0 to 3), `817ec61b` (the guide and the skill), `b24694d5` (`1.4.0`), `379aada7` (goldens), `8910ea73` (screenshots).

**The check.** My run, `npm run build && npm run check` with nothing else running, passes in 7 min 37 s: typecheck, Biome and knip clean; startup tests 4 of 4; Vitest 4248 passed, 3 skipped, in 178 files; Playwright 987 passed and 671 skipped by design. Budgets, Chromium / Firefox: 300 questions 385 / 622 ms; ten-paper bundle 248 / 421 ms; large course 293 / 439 ms (limit 1000 ms). Runtimes gzipped (the agent's counts): page 61,322 (en) and 62,135 (vi); bundle 23,067 and 23,898 (G43). A single-quiz page is about 12 KB smaller than at 1.3.0.

**Goldens.** 40 changed and 11 added. I compared the 25 single-quiz pages with `6f83ea2b` with the runtime script, its hash and the version set aside: all 25 are identical. The bundle pages gain the bundle runtime's script; the byte sizes, `top/version` and the library hash move with them; the five `guide/*` goldens carry the new Bundles part; the 11 new ones are the sitting file's grading and refusals.

**By hand.** `quiz --version` gives `fullmark 1.4.0`. `examples/course/exam.yaml` built and played in Chromium: Start, Submit all, the overall card ("The sitting is over", the score once, G38); Download results writes `exam-sitting-20261124-102858.json`; `quiz grade` on it with the three papers' `--quiz` grades each paper to its report, matching the card; `quiz replay` refuses it with exit `2`; Take the sitting again returns to a sitting not started, with Start (G39). `quiz guide` has "11. Bundles", whose examples pass `bundle check --strict`.

**Done differently** (from the report; accepted unless a gap says otherwise): the page runtime hands Preact and signals to the bundle runtime on a bundle page only, since two copies cannot render one tree; the page waits for the bundle runtime before hydrating; `--quiz` repeatable (G42); a sitting's papers reported as `sitting.json#N` with `-paper-N-` reports, `-o` a folder, `--grades` refused; the refusal's wording; G41.

**Found in review, for 10b:** the finished course's overall card still leaves a band between its title and its buttons on a wide screen (the facts' height sets it; `docs/screens/9/wide-light-exam-finished.png`).

**Verdict:** 9d does what its brief asks and passes the check, and the step's Goal holds. The owner decided G41 to G43 as recommended and said yes to shipping 1.4.0.
