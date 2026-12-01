# Step 12: room in the page runtime, then the bundle's server (1.7)

## Handoff (2026-12-01): start here

A new session picks up from this section alone; it needs no earlier chat.

> **Drafted on 2026-12-01**, after 1.6.0 shipped ([archive/STEP11.md](archive/STEP11.md)), on the owner's word: plan and build 12a first. 12a wins back room in the page runtime, which had 2.2 KB left under its 64 KB gzipped budget after step 11 (step 11, G20). The owner decided G1 to G4 as recommended and approved 12a's brief the same day; **12a is built, reviewed and in `main`** (the page runtime 7.2 KB smaller); its review raised G5, decided the same day as recommended.

### How the work runs

As in step 11 ([archive/STEP11.md](archive/STEP11.md), Handoff):
- The planner writes a slice's full brief here and commits it. Once the owner approves it, it goes to **one implementing agent**.
- The agent implements and commits (never pushes) and reports.
- The planner reviews: it runs the check, tries the work by hand, and runs it on Windows with `fullmark-win`. It brings every gap to the owner with a recommendation.
- The owner decides, and the decisions go into `docs/design/` as plain statements. Commit after every round.

Gaps are numbered from **G1**; decided ones move to `STEP12-GAPS.md`.

**The lock:** every Vitest run (single files too), every `npm run check` and every `fullmark-win` run goes through `flock ~/.cache/fullmark-check.lock …`, the agents' and the planner's alike, so two never run at once (step 11, 11a's review).

### Where it stands

| Slice | State | Commits |
|---|---|---|
| plan | drafted (2026-12-01); **G1 to G4 decided** | this file, STEP12-GAPS.md |
| 12a | **reviewed and in `main` (2026-12-01)**; G5 decided | `d914b15e`..`467014e7` |
| 12b | **briefed (2026-12-01)**, waiting for the owner's approval | |
| 12c, 12d | outlined; G11 written into COMMANDS.md | |

### Next

1. **The owner:** approve 12b's brief (below). Still with the owner: pushing `main` and the tags `v1.1.0` to `v1.6.0`, after which CI's `windows-latest` job runs for the first time.
2. **Then:** hand 12b to one agent (Sonnet), review it; then brief 12c (`bundle replay`), then 12d (the docs and `1.7.0`).

## Goal

12a changes nothing a learner, a teacher or a script sees. It makes the page runtime smaller, so the next page features fit under its budget.

**Measured before the step** (2026-12-01, `main` at `41578f04`), from esbuild's metafile of `dist/page.en.js` (187,350 B minified, 62,402 B gzipped):

| Piece | Minified | Share |
|---|---|---|
| `zod` (through `src/core/attempt/answers.ts`, `readAnswer`) | 20,871 B | 11.1% |
| Preact | 17,591 B | 9.4% |
| `src/page/store.ts` | 14,360 B | 7.7% |
| `src/page/App.tsx` | 13,312 B | 7.1% |
| `src/core/i18n/en.ts` (the page's catalog; its `bundle` texts are about 4.0 KB of it, 1.5 KB gzipped) | 13,022 B | 7.0% |
| `src/page/bundle/store.ts` | 3,902 B | 2.1% |

Building the same runtime with `readAnswer` stubbed out gives **55,501 B** gzipped in `en` (from 62,402) and **56,396 B** in `vi` (from 63,248): zod costs about 6.9 KB gzipped, and it is in the page for `readAnswer` alone.

**Done when:**
- The page runtime is at least 6 KB gzipped smaller in each language, reported before and after.
- The bundle runtime stays under its 32 KB budget.
- Every golden is byte-identical, except a page's runtime scripts, their CSP hashes and the byte counts that follow from them (step 10, G8 and G9), checked by script.
- `npm run check` passes in both browsers, with nothing skipped. `fullmark-win` passes.

## Rules for every slice

Step 11's rules hold ([archive/STEP11.md](archive/STEP11.md), "Rules for every slice", extending step 10's and earlier). In addition, for 12a:

- **A refactor changes no output** (step 10, G8 and G9). The CLI's output, every golden that is not a page, and every page outside its inline scripts stay byte-identical. A page may change only in its runtime scripts and their CSP hash, and a reported size or commit hash may change only by that, all checked by script. Unlike step 10, a runtime must shrink, not grow.
- **What follows from a runtime change** (G5): besides its scripts, CSP hashes and the sizes and commit hashes that follow, a page's Licences list changes when a package leaves or joins its runtime, as `THIRD_PARTY_NOTICES.md` (`npm run notices`) then says; each such change listed.
- **One reader of answers.** The CLI's grader and the page's read an answer with the same code, as now, so the two can never disagree.

## Gaps

G1 to G4 are decided ([STEP12-GAPS.md](STEP12-GAPS.md)): G1 and G2 written into TECHNICAL_DESIGN.md (section 4, "One reader of answers"; section 7, "Bundles, as built in 1.4"; section 9), G3 done by the planner the same day (14 worktrees and their merged branches removed, 8.6 GB freed, nothing uncommitted in any), G4 in "Not in 1.7". G5 is decided too (12a's review), and written into the Rules. 
G6 to G12 are decided too, and written into COMMANDS.md (`quiz bundle serve`, `quiz bundle replay`, Common options) and TECHNICAL_DESIGN.md (section 7, foundation 9). None open.

## Slices (outline)

| Slice | Content | Model | Needs |
|---|---|---|---|
| **12a** | Room in the page runtime: `readAnswer` without zod (G1), the bundle texts in their own catalog (G2) | Opus | G1, G2 decided and written into the design |
| **12b** | `quiz bundle serve` (G6 to G10) | Sonnet | G6 to G10 decided and written into COMMANDS.md and TECHNICAL_DESIGN.md |
| **12c** | `quiz bundle replay` (G11) | Sonnet | 12b reviewed; G11 written into COMMANDS.md |
| **12d** | The guide, AGENTS.md and the skill for both; `1.7.0`; ship | Sonnet | 12b, 12c reviewed |

**Not in 1.7** (later, in no order yet): the paper record and `quiz verify`; printing a bundle; the IELTS-style exam; bundles in the library; Markdown export; Vietnamese typo rules; self-hosting; the bundle's store out of the page runtime; the refactors 10a named.

## Slice 12a: room in the page runtime

**Briefed on 2026-12-01** and approved by the owner the same day, from G1 and G2 as decided. Built on **Opus**, alone, in its own worktree on a branch built on `main`. Not shipped on its own.

### Read first

- This plan: Goal (the measurements), Rules; [STEP12-GAPS.md](STEP12-GAPS.md), G1, G2, G4. CLAUDE.md.
- **The design, which wins:**
  - TECHNICAL_DESIGN.md, section 4 ("`results-v2`", the answers' table), section 7 ("Bundles, as built in 1.4", foundation 9) and section 9 ("Only the chosen catalog is bundled").
  - [archive/STEP10.md](archive/STEP10.md), Rules (G8, G9: how a refactor's goldens are checked).
- **Code:**
  - `src/core/attempt/answers.ts`, and its callers (`src/core/grade/`, `src/page/questions/*.tsx`).
  - `src/core/i18n/en.ts` and `vi.ts` (`enPage.bundle`), `src/page/catalog*.ts`, `src/page/seam.ts`, `src/page/bundle/register.ts`, `src/page/status.ts`, `src/page/App.tsx`.
  - `scripts/bundles.mjs` and `scripts/build-page.mjs`.
  - `test/build/page.test.ts` (the gzipped budgets), `e2e/vi-scan*.spec.ts`, `test/cli-graph.test.ts`.

### Tasks

1. **Measure first:** the page runtime's and the bundle runtime's gzipped sizes in both languages, before any change, kept for the report.
2. **`readAnswer` by hand (G1):**
   - First, the oracle test: the current `zod/mini` shapes, moved into the test. They run over every answer in the fixtures and goldens, and over a generated set per question type: good answers, each key missing or `null`, wrong types, negative or fractional indices, extra keys, non-objects. Every result is recorded, and the test passes against the current reader.
   - Then the hand-written reader in `src/core/attempt/answers.ts`, with no schema library, and the same test passing against it.
   - `zod` no longer appears in the page runtime's metafile (a test says so, as `cli-graph.test.ts` does for commands).
3. **The bundle texts (G2):**
   - `bundleCatalog` (en, vi) of its own, out of `enPage` and `viPage`.
   - The bundle runtime registers its texts with its parts. The page runtime reads them from the seam where it uses them.
   - The CLI's render at build time registers them as it registers the parts.
   - The vi scan covers the new catalog.
   - A single-quiz page carries none of them (a test greps the runtime).
4. **Tests:** the existing suites pass unchanged; no test is removed or loosened.
5. **Goldens:** run `npm run golden:update`, then compare every changed golden with `main` by script, setting aside runtime scripts, CSP hashes, byte counts and commit hashes. Each must be identical; list them.
6. **Windows (G15 of step 11):** `fullmark-win`, the whole `npm test`.

### Done when

- `npm run build`, then `npm run check` through the lock, passes in both browsers; counts, times and budgets reported.
- Each runtime's gzipped size before and after, in both languages; the page runtime at least 6 KB smaller in each.
- `fullmark-win` passes, with the baseline's skips.
- A few commits, one per task 2 and 3 at least, with explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task; the oracle test's counts (answers checked per type); the sizes; the goldens and how they were checked; the counts and times here and on Windows; anything done differently and why; any new gap from G5 with a recommendation.

### Review (2026-12-01)

**Commits:** `d914b15e` (the oracle first), `7a31bb12`, `1d9c9dd6` (G1), `993ccd70` (G2), `05eba703` (goldens), `a0aafdbf`, `b288ff47`, `467014e7` (the notices, G5); built on `main` at `f8396abb` (the agent reset its worktree first).

**Sizes (gzipped, zlib defaults):**

| Runtime | Before | After | Change |
|---|---|---|---|
| `page.en.js` | 62,402 | 55,233 | −7,169 |
| `page.vi.js` | 63,248 | 55,985 | −7,263 |
| `bundle.en.js` | 24,979 | 18,470 | −6,509 |
| `bundle.vi.js` | 25,898 | 19,294 | −6,604 |

The page runtime now has about 10.3 KB of room under 64 KB (it had 2.2 KB). The bundle runtime also carried zod through `answers.ts`, so it shrinks by as much. G1 alone gave about 6.4 KB of the page runtime's 7.2 KB.

**The oracle** (`test/attempt/answers-oracle.test.ts`): the `zod/mini` shapes unchanged, committed and passing against the zod reader before the reader was replaced, then passing unchanged against the hand-written one; 770 answers from every JSON file under `test/` and `e2e/`, each read as all 12 types, and about 7,200 generated answers (good ones, every key missing, `null` or `undefined`, 44 hostile values at each key and nested); results compared with `toStrictEqual`, and `answerProblem`'s messages word for word. A deliberately broken reader failed 10 of its tests.

**Goldens, checked by the planner's own script** against `main`: 54 changed, all modified, none added or removed. 14 are identical once scripts, CSP hashes, sizes and a commit hash are set aside; the other 40 differ besides only by the removed Zod entry in the page's notices (G5). No other difference.

**The check** (the planner's, through the lock, nothing else running): Vitest 4514 passed, 3 skipped; budgets 6 passed (300 questions 621 ms in Firefox, the slowest); Playwright 1009 passed in both browsers, none skipped; **7 min 58 s**; the sizes above measured again from its `dist/`, the same to the byte. **Windows** (`fullmark-win`, the whole `npm test`): 4510 passed, 7 skipped (the baseline's), 0 failed, 462 s.

**Done differently,** accepted: the "bundle runtime missing" line stays in the page's catalog (`bundleMissing`), since it shows exactly when the bundle runtime is not there; `answerProblem` is hand-written too, keeping zod's English messages word for word for the CLI (the page carries short codes only); the Sitting dialog takes its language from the first paper; the no-zod test builds the runtimes with esbuild's metafile in the test rather than writing one into `dist/`.

## Slice 12b: `quiz bundle serve`

**Briefed on 2026-12-01**, from G6 to G10 as decided ([STEP12-GAPS.md](STEP12-GAPS.md)), written into COMMANDS.md (`quiz bundle serve`, Common options) and TECHNICAL_DESIGN.md (section 7, foundation 9, "A served course"). Built on **Sonnet**, alone, in its own worktree on a branch built on `main` (12a is in it). Not shipped on its own.

### Read first

- This plan: Goal, Rules; [STEP12-GAPS.md](STEP12-GAPS.md), G6 to G10, G12. CLAUDE.md.
- **The design, which wins:** COMMANDS.md, `quiz bundle serve`, `quiz serve` (its `--json`, "One submit, and only a valid one", "In the background"), `quiz bundle grade` (the overall), Common options; TECHNICAL_DESIGN.md, section 7 (foundation 9 and "A served course", seam 6 of "Seams for later features", "Bundles, as built in 1.4"), section 4 ("A bundle's files": the sitting file, `bundle` in `results-v2`), section 8 ("Bundle home", "The exam sitting", "Results (after Submit)").
- Code: `src/cli/serve.ts` (`serveLoaded`, the `predicate` of accepted submits), `src/serve/` (`server.ts`, `module.ts`), `src/cli/commands/bundle.ts`, `src/cli/commands/background-flag.ts`, `src/cli/background.ts`, `src/cli/background-copy.ts`, `src/cli/bundle-build.ts`, `src/cli/bundle-grade.ts` (the overall), `src/page/bundle/` (where the course's Submit and Submit all happen, `sittingFor`), `src/page/ResultsCard.tsx` and the overall card (`Finished.tsx`), `test/serve/`, `e2e/serve.spec.ts`, `test/cli-graph.test.ts`.

### Tasks

1. **The command** `quiz bundle serve BUNDLE.yaml …` with the options of COMMANDS.md, registered in `src/cli/commands/bundle.ts`, its module loaded by its action alone; `check` and `bundle check` never load `src/serve/` (`cli-graph.test.ts`). Help and Tab completion.
2. **The server (G6):** `serve`'s module with a predicate per mode: under `exam`, the sitting's Submit all, written as the sitting file; under `free` and `level`, each paper's whole submit written as its `results-v2`, ending when every paper has one. A one-part attempt, a Retry missed and the practice are never sent (the page does not send them, and the server refuses one with HTTP 400 if it comes). Each submit is checked as `serve` checks one (the quiz's id and version, a valid attempt; for the sitting file, every paper's).
3. **The files (G7):** `--out DIR` as COMMANDS.md says, the names as Download results gives them, written atomically.
4. **The JSON lines and exit codes (G8),** the overall as `quiz bundle grade` computes it (call its code, no second computation).
5. **The options (G9):** `--timeout`'s check under `exam`; `--background` through 11b's flag helper, its `"results"` the `--out` folder.
6. **The page (G10):** the dialogs' line, **Sent** per paper or on the overall card, the failure message; nothing sent after the server ended. A built bundle page byte-identical with and without the server features (a test, as for single pages).
7. **Tests:** unit tests of the predicate per mode, the refusals, the file names; a real test on 127.0.0.1 port 0 per mode (`free`: two papers submitted, the course finishes, the server exits `0`; `exam`: Submit all writes the sitting file; a timeout keeps what was written); Playwright in both browsers over `examples/course/` served (`free` and `exam`), checking **Sent** and the files; goldens for `--help`, the refusals (`--out` a file, a short `--timeout` under `exam`, a bundle failing its check) and the `--json` lines with the clock pinned.
8. **Windows (step 11, G15):** `fullmark-win`, the whole `npm test`.

### Done when

- `npm run build`, then `npm run check` through the lock, passes in both browsers; counts, times and budgets reported; the page and bundle runtimes' gzipped sizes before and after.
- `fullmark-win` passes, with the baseline's skips.
- Goldens: only new ones, and the help and completion goldens by their new lines; bundle pages from `bundle build` unchanged but for their runtimes and hashes if the runtimes change (checked by script).
- A few commits, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task; the goldens; the sizes; the counts and times here and on Windows; anything done differently and why; any new gap from G13 with a recommendation.
