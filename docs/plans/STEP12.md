# Step 12: room in the page runtime, then the bundle's server (1.7)

## Handoff (2026-12-01): start here

A new session picks up from this section alone; it needs no earlier chat.

> **Drafted on 2026-12-01**, after 1.6.0 shipped ([archive/STEP11.md](archive/STEP11.md)), on the owner's word: plan and build 12a first. 12a wins back room in the page runtime, which had 2.2 KB left under its 64 KB gzipped budget after step 11 (step 11, G20). **G1 to G4 are with the owner**, and so is 12a's brief.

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
| plan | **drafted (2026-12-01)**; G1 to G4 with the owner | this file |
| 12a | **briefed (2026-12-01)**, waiting for G1 to G4 and the owner's approval | |
| 12b | outlined: `bundle serve` and `bundle replay`; its gaps are written once 12a is in `main` | |

### Next

1. **The owner:** decide G1 to G4, and approve 12a's brief. Still with the owner: pushing `main` and the tags `v1.1.0` to `v1.6.0`, after which CI's `windows-latest` job runs for the first time.
2. **Then:** write G1 and G2 into TECHNICAL_DESIGN.md, hand 12a to one agent (Opus), and review it. Do G3's clean-up as soon as it is decided.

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
- **One reader of answers.** The CLI's grader and the page's read an answer with the same code, as now, so the two can never disagree.

## Gaps

Each with a recommendation; the owner decides.

**G1. Taking zod out of the page.** zod reaches the page only through `readAnswer` (`src/core/attempt/answers.ts`), which checks an answer's shape for its question type with `zod/mini` and returns it with unknown keys dropped. The CLI's grader uses the same function. **Recommendation:**
- Write `readAnswer` by hand, in core, with no schema library, and use it for both the CLI and the page.
- It accepts, refuses and returns exactly what the `zod/mini` shapes do: unknown keys dropped; `null` and a missing key as each shape says; whole numbers from 0 for indices; the `{input}` record of strings.
- The `zod/mini` shapes move into a test as the oracle. Both readers run over every answer in the test fixtures and goldens, and over a generated set of good and malformed answers per type, and must agree on each.
- The CLI keeps `zod` for everything else (`results-v2`, the IR, the config): it is not in the page, and its size does not matter there.
- Nothing else uses `ANSWER_SHAPES` (the JSON Schemas in `src/core/json-schemas.ts` come from the `results-v2` schema, not from it).

**G2. The bundle texts (step 11, G20).** The page's catalog carries every `bundle` text (about 1.5 KB gzipped), though only a bundle page uses them. **Recommendation:**
- Move them into a catalog of their own (`bundleCatalog`, en and vi), imported only by the bundle runtime and by the CLI (which renders pages in both languages).
- The bundle runtime hands its texts to the page runtime through the seam (`BundleParts`, `src/page/seam.ts`). The page runtime's few uses (`status.ts`: the sitting's time left and "Part N of M"; `App.tsx`: Course, Submit all, "Paper N of M") read them from there.
- A single-quiz page has none of them, and its interface is unchanged.
- The vi scan (`e2e/vi-scan`'s catalog rules) reads the new catalog too.
- Written into TECHNICAL_DESIGN.md, section 9 ("Only the chosen catalog is bundled") and section 7 ("Bundles, as built in 1.4").

**G3. The old agent worktrees.** `.claude/worktrees/` holds 14 worktrees from steps 10 and 11, each on a `worktree-agent-*` branch that is already in `main`. **Recommendation:** the planner removes each worktree whose branch is in `main` and whose tree is clean, and deletes its branch. A worktree with uncommitted changes, or a branch not in `main`, is named to the owner and left alone. Nothing in the repository changes.

**G4. What 12a leaves for later.** The bundle's store (`src/page/bundle/store.ts`, 3.9 KB minified) and 11c's practice code are in the page runtime too, and 10a named further refactors (`page/store.ts`'s look and clock as modules, one look factory, one `KeyLike`, the forms cut by part). **Recommendation:** none of them in 12a. G1 and G2 win back about 8 KB, enough for 12b and the next page features. Moving the bundle's store is a larger change to the seam, worth doing only when the room is needed again. The 10a refactors change no size and stay in "Not in 1.7".

## Slices (outline)

| Slice | Content | Model | Needs |
|---|---|---|---|
| **12a** | Room in the page runtime: `readAnswer` without zod (G1), the bundle texts in their own catalog (G2) | Opus | G1, G2 decided and written into the design |
| **12b** | `quiz bundle serve` and `quiz bundle replay` (proposals/multi-quiz-bundle.md); its gaps once 12a is in `main` | to say | 12a reviewed |

**Not in 1.7** (later, in no order yet): the paper record and `quiz verify`; printing a bundle; the IELTS-style exam; bundles in the library; Markdown export; Vietnamese typo rules; self-hosting; the bundle's store out of the page runtime; the refactors 10a named.

## Slice 12a: room in the page runtime

**Briefed on 2026-12-01**, from G1 and G2 (as recommended, until the owner decides them). Built on **Opus**, alone, in its own worktree on a branch built on `main`. Not shipped on its own.

### Read first

- This plan: Goal (the measurements), Rules, G1, G2, G4. CLAUDE.md.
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
