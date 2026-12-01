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
