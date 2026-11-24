# Step 10: tidy, fix, and three small features (1.5)

## Handoff (2026-11-24): start here

A new session picks up from this section alone; it needs no earlier chat.

### How the work runs

As in step 9 ([archive/STEP9.md](archive/STEP9.md), Handoff): the planner writes a slice's full brief here, commits it, and hands it to **one implementing agent** once the owner approves it. The agent implements and commits (never pushes) and reports. The planner reviews and brings every gap to the owner with a recommendation; the owner decides, and the decisions go into `docs/design/` as plain statements. Commit after every round. Gaps are numbered from **G1**; decided ones move to `STEP10-GAPS.md`.

**Where the work is:** the Linux server, `/home/ibmelab/fullmark`, as in step 9. Work happens on a branch built on `main` and is fast-forwarded into `main` after the review.

### Where it stands

| Slice | State | Commits |
|---|---|---|
| plan | **drafted (2026-11-24)** while step 9's last slice was being built, from the owner's direction: 1.5.0 is a refactor, bug fixes and the first three small features; the next three are 1.6.0. **G1 to G7 decided as recommended (2026-11-24)** | this file |
| 10a | briefed (2026-11-24) from G1; built by one Opus agent and **reviewed (2026-11-24)**: `npm run check` passes; on its branch, not yet in `main`; G9 waits for the owner | `53ed0262` to `c53bf27c` and the review | |
| 10b to 10e | outlined; each briefed in turn | |

### Next

1. **Step 9 is done:** 1.4.0 shipped and step 9 archived on 2026-11-24 ([archive/STEP9.md](archive/STEP9.md)). Carried into 10b from its last review: `quiz grade --help` says `--quiz` may be repeated (step 9, G42); the budget test holds the bundle runtime to 32 KB gzipped per language (step 9, G43); the finished course's overall card leaves no band under its title on a wide screen. Still with the owner: pushing `main` and the tags `v1.1.0` to `v1.4.0`. `docs/README.md`'s doubled sentence and step 9's modes were fixed while archiving step 9, so 10b's docs item is `docs/design/TODO.md` alone.
2. **Waiting on the owner:** any bugs they have met using 1.x (they go into 10b).
3. **Waiting on the owner:** G9 (the Gaps section), and bringing 10a's branch into `main` (rebased, fast-forwarded). Then 10b is briefed; 10c and 10d can be briefed beside it.

## Goal

1.5.0 adds no new file format and changes no page a learner sees, except where a bug is fixed. It leaves the code easier to change, fixes what is known, and finishes three things the design already describes:

- **`quiz bundle grade`:** the overall score of a sitting, which `quiz grade` leaves out.
- **The styled `quiz guide`:** the terminal rendering and pager COMMANDS.md already specifies ("First form" says it comes later; step 7, G4).
- **Filters on `quiz library list`:** the grammar in [proposals/library-query.md](../design/proposals/library-query.md), whose field names v1 already fixed.

**Not in 1.5** (1.6.0, the owner's order): Retry missed across a course; `--log FILE` ([proposals/build-log.md](../design/proposals/build-log.md)); `--background` for the one-shot server ([proposals/background-serve.md](../design/proposals/background-serve.md)). Later still: printing a bundle, the IELTS-style exam, bundles in the library, `bundle serve` and `bundle replay`, Markdown export, Vietnamese typo rules, self-hosting.

**Done when:**
- Every golden that the refactor touches is byte-identical; any golden that changes is a fixed bug or a new feature, listed and explained.
- `npm run check` passes on this server in both browsers, and takes no longer than at the end of step 9.
- `quiz bundle grade` gives the score the finished course's overall card showed; `quiz guide` is styled in a terminal and byte for byte the Markdown when piped; `quiz library list` filters as the proposal says.
- `1.5.0` is installed.

## Rules for every slice

Step 9's rules hold ([archive/STEP9.md](archive/STEP9.md), "Rules for every slice", extending step 8's and earlier). In addition, for the refactor:

- **A refactor changes no output** (G8). The CLI's output, every golden that is not a page, and every page outside its inline scripts stay byte-identical; a page may change only in an inline script and its CSP hash, checked with those set aside; each runtime's gzipped size may grow by at most 256 bytes. No test is removed or loosened to make a move pass; a test that moves with its code says where it went.
- **One move per commit**, each passing the typecheck and its unit tests, so a review can follow it and a revert takes one move back.

## Gaps

G1 to G7 are decided ([STEP10-GAPS.md](STEP10-GAPS.md)), all as recommended; G4 to G6 are written into COMMANDS.md (`quiz bundle grade`, `quiz guide`, `quiz library list`) and the library-query proposal says it is adopted. G8 (from 10a's brief) is decided too.

**Open, from 10a's review (2026-11-24), for the owner:**

- **G9. Non-page goldens that report a page.** G8 lets a page's inline script change, but the CLI then prints the page's new size (`bytes` in `build --json`, the KB in `library share`) and a shelf commit holding the page gets a new hash, so "every non-page golden byte-identical" cannot hold for a move inside the page runtime. 10a changed six such goldens: three `bytes` (+482, the page runtime's growth), two KB values (254 → 255) and one commit hash. *Recommendation:* allow exactly these: a reported size may change by the page's own size change, and a commit hash may change when its commit holds pages changed as G8 allows; each checked by script, as 10a did. Written into this step's Rules.

New gaps are added here from G10.


## Slices (outline)

| Slice | Content | Model | Needs |
|---|---|---|---|
| **10a** | The refactor (G1): the four moves, one per commit, every golden byte-identical | Opus | step 9 closed, G1 |
| **10b** | The bug sweep (G3) and the check's time (G2) | Sonnet | 10a reviewed, G2, G3, the owner's bugs |
| **10c** | `quiz bundle grade` (G4), with goldens | Sonnet | 10a reviewed, G4 |
| **10d** | The styled `quiz guide` and `agent-guide` (G5) | Sonnet | 10a reviewed, G5 |
| **10e** | Filters on `quiz library list` (G6); then the guide, the skill and `1.5.0`; ship | Sonnet | 10b to 10d reviewed, G6 |

10c and 10d touch different files and can be built side by side once 10a is in `main`.

## Slice 10a: the refactor

**Briefed on 2026-11-24**, from G1 as decided ([STEP10-GAPS.md](STEP10-GAPS.md)) and G8. Built on **Opus**, in its own worktree on a branch built on `main` (1.4.0). Not shipped on its own.

### Gap decided before the slice

G8 (what "byte-identical" means for code that moves inside a runtime) was decided by the owner on 2026-11-24, as recommended; it is in [STEP10-GAPS.md](STEP10-GAPS.md) and in this step's Rules.

### Read first

- This plan: Goal, Rules (a refactor changes no output; one move per commit), G1. CLAUDE.md.
- **The design, which wins:** TECHNICAL_DESIGN.md, section 7 (the architecture, the foundations, "Bundles, as built in 1.4", the budgets) and section 11 (testing). The code comments cite the design and the plans; a moved comment keeps its citation.
- The guards that must keep passing: `test/cli-graph.test.ts` (a command loads only what it uses), `test/startup.test.ts` and its budget, `e2e/budget.spec.ts`, the goldens.
- Code: `src/page/store.ts`; `src/page/bundle/` and `src/page/seam.ts` (the bundle runtime, 9d); `src/brief-form/`, `src/review/`, `src/grade-form/` (each `main.tsx`, `state.ts`, `keys.ts`, `logic.ts`, and `review/look.ts`, which the others already share); `src/grade-form/Form.tsx`; `src/cli/main.ts`; `scripts/build-page.mjs`, `scripts/bundles.mjs`.

### Tasks

Measure first: before any move, record each runtime's gzipped size (`dist/page.en.js`, `page.vi.js`, `bundle.en.js`, `bundle.vi.js`, and the three forms' scripts) and the check's time, for the report.

1. **The bundle's state out of `src/page/store.ts`** (1,286 lines, about 120 of them the bundle's: the sitting and its lifecycle, `submitted`, `reached` and unlocking, the record, the paper on show, `go`, `startSitting`, `newSitting`, `again`, `sittingFor`). Into a module of its own, for example `src/page/store-bundle.ts`, which `createStore` calls with what it needs (the quizzes, the saver, the clock, the seed) and which returns the bundle's part of `Store`. It stays in the page runtime: the store needs it before the bundle runtime runs, and moving it into the bundle runtime would be a new seam, not a move. The `Store` type and every caller stay as they are. Its tests move with it, unchanged.
2. **One kit for the three browser forms.** `brief-form`, `review` and `grade-form` each boot the same way (read `#fm-data`, find `#fm-root`, the look, the phone's media query closing the sidebar, render, keys, the `ready` flag on `window`) and keep the same state for the same jobs (`phone`, `sidebar`, `dialog`, `sending`, `problem`, `current`). Put the shared part in `src/form-kit/` (`boot.tsx`, `state.ts`, `keys.ts`, and `look.ts` moved from `review/`), each form keeping only what is its own. A difference between the forms (the review form's scroll on save, the grade form's code focus) stays the form's, passed in, never merged away. Each form's served page behaves as before: its e2e specs pass unchanged.
3. **`src/grade-form/Form.tsx` cut by part** (1,665 lines): the icons (`icons.tsx`), the grading box and its controls (`Box.tsx`: `Control`, `VerdictGroup`, `NoteField`, `GivenChip`, `Box`), the answer and sample (`Answer.tsx`), the cards (`Card.tsx`), the top bar (`Bar.tsx`), the sidebar (`Side.tsx`), the dialog (`Dialog.tsx`), and the foot and saved card (`Foot.tsx`); `Form.tsx` keeps `Form` alone. Pure moves: no component's markup, props or classes change.
4. **`src/cli/main.ts` registering each command from the command's own file** (1,084 lines, 41 `.command(...)` calls). Each command's registration (its arguments, options, help and the action that lazily imports its module) moves to `src/cli/commands/<name>.ts`, exporting one `register(program, run)`; `main.ts` keeps the program, the shared options, `terminalIo`, the outcome and the order of registration. A registration file imports only `commander`, `choices` and types: the command's own module is still loaded only by its action (`await import(...)`), so `cli-graph.test.ts` and the startup budget hold, and `quiz --help` and each `quiz <command> --help` are byte-identical (their goldens).
5. **The check.** `npm run build && npm run check` passes after each task's commits; the report gives the final run.

### Done when

- `npm run build`, then `npm run check` as one command, nothing else running, passes; each part's counts and times, the budgets and the startup time reported, before and after.
- Goldens as G8 decides: list every changed golden and show it differs only in an inline script and its CSP hash; each runtime's gzipped size before and after.
- One move per commit, each passing the typecheck and its unit tests; explicit paths; the model's `Co-Authored-By` line; no push, no tag.
- No test removed or loosened; every moved test says where it went.

### Report

What moved, per task, with the commits; the sizes and times before and after; the changed goldens; anything done differently and why; any new gap from G9 with a recommendation; and, from what the moves showed, any further refactor worth doing (named, not done).

### Review (2026-11-24)

Built by one Opus agent in its own worktree (branch `worktree-agent-a490c8656e595dd41`), from `main` at `6f669a4a`, in seven commits: `53ed0262` (the bundle's state into `src/page/bundle/store.ts`), `62c48fc1`, `c507c6af`, `7a17aba1`, `b064e46a` (the form kit: look, state, keys, boot), `c1e43acb` (`grade-form/Form.tsx` cut by part), `c53bf27c` (one file per command in `src/cli/commands/`).

**The check.** My run, `npm run build && npm run check` with nothing else running, passes in 7 min 36 s (7 min 38 s before the slice): typecheck, Biome and knip clean; startup tests 4 of 4; Vitest 4248 passed, 3 skipped, in 178 files, the same counts as before; Playwright 987 passed and 671 skipped by design. Budgets, Chromium / Firefox: 300 questions 360 / 621 ms; ten-paper bundle 242 / 420 ms; large course 251 / 404 ms (limit 1000 ms). Startup shares unchanged (the agent's: `--version` 37 ms, `check` 129 ms).

**Sizes** (the agent's, gzipped, before and after): `page.en.js` 61,253 → 61,500 (+247), `page.vi.js` 62,053 → 62,297 (+244), the bundle runtimes +5 and +6, `review.js` +97, `grade.js` −105, `brief.js` +148: all within G8's 256 bytes, the page runtime close to it (the bundle part's hooks).

**Goldens.** Only task 1 changed any. I compared the 28 changed pages with `6f669a4a` with every inline script and `sha256-` hash set aside: all 28 are identical. Six non-page goldens report those pages: three `bytes` (+482), two KB values (254 → 255) and the shelf commit's hash (G9). `--help` and every other golden are byte-identical; no test was removed (`library-contract.test.ts` now reads `commands/library.ts`, with the same expectations).

**Read.** The moves are as the brief describes. Two changes the report names hold: the brief form's dropped line (`state.sidebar.value = !state.phone.value`) was a no-op, since the sidebar starts open and the phone's query closes it before; the grade form's `error`, renamed `problem`, holds and shows the same thing.

**Done differently** (accepted): the module is `src/page/bundle/store.ts` (G1's folder), importing `localStamp` from `../store` in a safe cycle; a `shared.ts` in `grade-form/` for helpers several parts use; one file per top-level command (`library.ts`, 390 lines, keeps its subcommands); the dropped line; the rename.

**Further refactors the agent names** (not done; candidates for later): `page/store.ts`'s look and clock as modules; one look factory for the page and the forms; one `KeyLike`; one form-kit helper for posting to the server; `brief-form/Form.tsx` and `review/` cut by part; `commands/library.ts` per subcommand. The page runtime's +247 bytes leaves little room for the first two under G8's allowance.

**Verdict:** 10a does what its brief asks and passes the check. G9 waits for the owner; then 10a comes into `main`.

## After 1.5: 1.6.0 (the owner's order)

- **Retry missed across a course:** one practice run of the missed questions from every paper of a finished course, on Home 3's grid (step 9, G18). Needs an attempt that spans quizzes.
- **`--log FILE`:** the `--json` lines appended to a file, `--watch` included ([proposals/build-log.md](../design/proposals/build-log.md)).
- **`--background` for the one-shot server** ([proposals/background-serve.md](../design/proposals/background-serve.md)).
