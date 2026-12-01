# Step 12: decided gaps

Each gap as it was put to the owner, with the decision under it. The plan is [STEP12.md](STEP12.md).

**G1. Taking zod out of the page.** zod reaches the page only through `readAnswer` (`src/core/attempt/answers.ts`), which checks an answer's shape for its question type with `zod/mini` and returns it with unknown keys dropped. The CLI's grader uses the same function. **Recommendation:**
- Write `readAnswer` by hand, in core, with no schema library, and use it for both the CLI and the page.
- It accepts, refuses and returns exactly what the `zod/mini` shapes do: unknown keys dropped; `null` and a missing key as each shape says; whole numbers from 0 for indices; the `{input}` record of strings.
- The `zod/mini` shapes move into a test as the oracle. Both readers run over every answer in the test fixtures and goldens, and over a generated set of good and malformed answers per type, and must agree on each.
- The CLI keeps `zod` for everything else (`results-v2`, the IR, the config): it is not in the page, and its size does not matter there.
- Nothing else uses `ANSWER_SHAPES` (the JSON Schemas in `src/core/json-schemas.ts` come from the `results-v2` schema, not from it).

**Decided by the owner on 2026-12-01, as recommended.**

**G2. The bundle texts (step 11, G20).** The page's catalog carries every `bundle` text (about 1.5 KB gzipped), though only a bundle page uses them. **Recommendation:**
- Move them into a catalog of their own (`bundleCatalog`, en and vi), imported only by the bundle runtime and by the CLI (which renders pages in both languages).
- The bundle runtime hands its texts to the page runtime through the seam (`BundleParts`, `src/page/seam.ts`). The page runtime's few uses (`status.ts`: the sitting's time left and "Part N of M"; `App.tsx`: Course, Submit all, "Paper N of M") read them from there.
- A single-quiz page has none of them, and its interface is unchanged.
- The vi scan (`e2e/vi-scan`'s catalog rules) reads the new catalog too.
- Written into TECHNICAL_DESIGN.md, section 9 ("Only the chosen catalog is bundled") and section 7 ("Bundles, as built in 1.4").

**Decided by the owner on 2026-12-01, as recommended.**

**G3. The old agent worktrees.** `.claude/worktrees/` holds 14 worktrees from steps 10 and 11, each on a `worktree-agent-*` branch that is already in `main`. **Recommendation:** the planner removes each worktree whose branch is in `main` and whose tree is clean, and deletes its branch. A worktree with uncommitted changes, or a branch not in `main`, is named to the owner and left alone. Nothing in the repository changes.

**Decided by the owner on 2026-12-01, as recommended.**

**G4. What 12a leaves for later.** The bundle's store (`src/page/bundle/store.ts`, 3.9 KB minified) and 11c's practice code are in the page runtime too, and 10a named further refactors (`page/store.ts`'s look and clock as modules, one look factory, one `KeyLike`, the forms cut by part). **Recommendation:** none of them in 12a. G1 and G2 win back about 8 KB, enough for 12b and the next page features. Moving the bundle's store is a larger change to the seam, worth doing only when the room is needed again. The 10a refactors change no size and stay in "Not in 1.7".

**Decided by the owner on 2026-12-01, as recommended.**

### Raised in 12a's review

**G5. A page's Licences list loses Zod.** The Rules say a refactor changes a page only in its runtime scripts, their CSP hashes and the sizes and commit hashes that follow. With zod out of both runtimes, `THIRD_PARTY_NOTICES.md` (`npm run notices`) lists zod as in the CLI only, so every page's Licences popup no longer names it: 40 pages lose that one entry, and two tests that said a page's notices name Zod (`test/build/licences.test.ts`, `e2e/licences.spec.ts`) now say it does not. **Recommendation:** accept it: a page's notices must list exactly what it carries (TECHNICAL_DESIGN.md, section 3, "Licences"), so this follows from the runtime change as the sizes do; written into this step's Rules beside the sizes and commit hashes.

**Decided by the owner on 2026-12-01, as recommended.**

### `quiz bundle serve` and `quiz bundle replay`

Open, each with a recommendation. The proposal ([proposals/multi-quiz-bundle.md](../design/proposals/multi-quiz-bundle.md), "`bundle serve`") was written before 1.4 changed the modes (`free`, `level`, `exam`; one Submit all under `exam`; no Finish button), so these settle what it leaves open or got wrong.

**G6. What the bundle server takes, and when it ends.** **Recommendation:** one server for the whole course, on `serve/`'s module with a finish predicate (TECHNICAL_DESIGN.md, section 7, seam 6):
- under `exam`, it takes **one** submit, Submit all (or the deadline), and writes the sitting file, as Download results names it;
- under `free` and `level`, it takes each paper's whole submit as it comes and writes that paper's `results-v2`, and ends when every paper has a whole submit (the finished course);
- a one-part attempt, a Retry missed or the practice across the course is never sent (practice, as on a served single page);
- `--timeout` or Ctrl+C ends it early, keeping what was written.

**Decided by the owner on 2026-12-01, as recommended.**

**G7. Where the files go: `--out DIR`.** **Recommendation:** a folder, made when missing, default the bundle file's own folder. Each file is named as the page's Download results names it (`<quiz id>-results-<stamp>.json`, or `<bundle id>-sitting-<stamp>.json`). An `--out` naming an existing file exits `2` before serving.

**Decided by the owner on 2026-12-01, as recommended.**

**G8. Its `--json` lines and exit codes.** **Recommendation:**
- first the `listening` line, as every one-shot server;
- under `free` and `level`, one `{"status": "received", "quiz", "results"}` line per paper as it is written;
- last, `{"status": "submitted", "results": [...], "overall"}`, `overall` being `quiz bundle grade`'s (`earned`, `possible`, `pending`, `percent`), or `{"status": "timeout" | "interrupted", "results": [...]}` with the files written so far.
- Exit `0` when finished; `2` on timeout, Ctrl+C or a usage error; `1` when the bundle's check fails, before serving.

**Decided by the owner on 2026-12-01, as recommended.**

**G9. Its options.** **Recommendation:**
- `--open` / `--no-open`, `--port`, `--focus`, `--profile`, `--config`, `--fonts`, `--json` as `serve` has them;
- `--background` as on every one-shot server (step 11, G5), its `"results"` being the `--out` folder;
- `--timeout` defaults to 1800 s as `serve`'s, and under `exam` a timeout shorter than the bundle's `time_limit` plus five minutes exits `2` before serving, saying why;
- **not** `--autosave` in 1.7 (a sitting's saved state is the sitting id, the deadline and every paper's attempt; the browser's own storage already resumes it in the same browser), and not `--section`.

**Decided by the owner on 2026-12-01, as recommended.**

**G10. What the served course page shows.** **Recommendation:** as a served single page does (TECHNICAL_DESIGN.md, foundation 9):
- the Submit and Submit all dialogs add "Your answers will be sent to fullmark.";
- a paper's card (`free`, `level`) or the overall card (`exam`) shows **Sent** in place of Download results, or says it could not save and to use Download results;
- once the server has ended, the page works as a built one, and nothing more is sent.
- A built bundle page stays byte-identical with and without the server features.

**Decided by the owner on 2026-12-01, as recommended.**

**G11. `quiz bundle replay`.** **Recommendation:** `quiz bundle replay BUNDLE.yaml RESULTS... [--grades GRADES...] [-o OUT] [--open | --no-open] [--fonts …] [--built-at ISO] [--ui-lang en|vi] [--json]`:
- one bundle page opened on the finished course, from a sitting file or one `free` or `level` sitting's `results-v2` files, each paper in its replay state;
- grades are matched to their paper by `quizHash`;
- a paper with no file shows as not taken (as `bundle grade` counts it, step 10, G7);
- Retry missed and the practice across the course work as practice, under a replay key, never touching the replayed attempts;
- refused as `bundle grade` refuses (exit `2`: different sittings, another bundle, not a bundle's file), and exit `1` for a paper taken on another version, naming it, as `replay` does;
- `quiz replay`'s refusal of a sitting file then points to `bundle replay`.

**Decided by the owner on 2026-12-01, as recommended.**

**G12. The slices.** **Recommendation:** 12b is `bundle serve` (G6 to G10), Sonnet; 12c is `bundle replay` (G11), Sonnet, built after 12b (both touch the bundle page's served and replay states); then 12d, the guide, AGENTS.md, the skill and `1.7.0`.

**Decided by the owner on 2026-12-01, as recommended.**
