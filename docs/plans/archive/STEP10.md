# Step 10: tidy, fix, and three small features (1.5)

> **Archived (2026-11-24).** Step 10 is closed and 1.5.0 is shipped (tag `v1.5.0` on `653186e4`, `~/fullmark-dist/fullmark-1.5.0.tgz`, installed in `~/.local`). Its Goal holds: every golden the refactor touched is byte-identical, and every one that changed is a fixed bug or a feature, listed in the reviews; `npm run check` passes in both browsers in 7 min 38 s, nothing skipped (7 min 36 s at step 9's end); `quiz bundle grade` gives the score of the overall card (checked in e2e); `quiz guide` is styled in a terminal and byte for byte the Markdown when piped; `quiz library list` filters as COMMANDS.md says. Smoke test of the installed CLI: `quiz --version` gives `fullmark 1.5.0`; `quiz guide` styled in a terminal, the Markdown when piped; `quiz bundle check examples/course/exam.yaml` clean; `quiz bundle grade` on the sitting golden's file gives "Overall 4 of 21 points, 19%", as its golden; `quiz bundle build` writes the page; `quiz library list -taken:never` and `tags:` (refused, "did you mean `tag:`?") as designed.
>
> **After step 10:** step 11 (1.6.0) is not planned yet. The owner's order ("After 1.5" below): Retry missed across a course; `--log FILE`; `--background` for the one-shot server. The planner drafts `docs/plans/STEP11.md` on the owner's word. The owner pushes `main` and the tags `v1.1.0` to `v1.5.0` to GitHub.

## Handoff (2026-11-24): start here

A new session picks up from this section alone; it needs no earlier chat.

### How the work runs

As in step 9 ([archive/STEP9.md](STEP9.md), Handoff): the planner writes a slice's full brief here, commits it, and hands it to **one implementing agent** once the owner approves it. The agent implements and commits (never pushes) and reports. The planner reviews and brings every gap to the owner with a recommendation; the owner decides, and the decisions go into `docs/design/` as plain statements. Commit after every round. Gaps are numbered from **G1**; decided ones move to `STEP10-GAPS.md`.

**Where the work is:** the Linux server, `/home/ibmelab/fullmark`, as in step 9. Work happens on a branch built on `main` and is fast-forwarded into `main` after the review.

### Where it stands

| Slice | State | Commits |
|---|---|---|
| plan | **drafted (2026-11-24)** while step 9's last slice was being built, from the owner's direction: 1.5.0 is a refactor, bug fixes and the first three small features; the next three are 1.6.0. **G1 to G7 decided as recommended (2026-11-24)** | this file |
| 10a | briefed (2026-11-24) from G1; built by one Opus agent and **reviewed (2026-11-24)**: `npm run check` passes; brought into `main` (2026-11-24); G9 decided as recommended | `f7798a32` to `5fcaead5` (rebased from `53ed0262` … `c53bf27c`) and the review | |
| 10c | built by one Sonnet agent and **reviewed (2026-11-24)**: `npm run check` passes (after `/tmp` was cleared of old test folders); brought into `main` (2026-11-24); G10 to G12 decided as recommended | `bd826378`, `c42d671e` (rebased from `f9646434`, `b7f90c84`) and the review |
| 10d | built by one Sonnet agent and **reviewed (2026-11-24)**: `npm run check` passes; no new gap; brought into `main` (2026-11-24) | `be5e8ca5`, `9744e020`, `b54d6deb` (rebased from `dc6ca11f` … `a7de6ec2`) and the review |
| 10b | built by one Sonnet agent and **reviewed (2026-11-24)**: `npm run check` passes in 7 min 34 s, nothing skipped, nothing left in `/tmp`; G13 to G15 decided as recommended; brought into `main` (2026-11-24) | `42e6395d` to `dd363560` (11 commits, rebased from `508a3ca5` … `ec71e595`) and the review |
| 10e | briefed (2026-11-24) and built by one Sonnet agent; **reviewed (2026-11-24)**: `npm run check` passes in 7 min 38 s; G16 to G18 and G20 decided as recommended (G19 needed none); brought into `main` (2026-11-24) | `240095e2` to `e4d91156` (9 commits, rebased from `9d91b7de` … `7a596e52`) and the review |
| 10f | briefed (2026-11-24) from G16, G18, G20; built by one Sonnet agent and **reviewed (2026-11-24)**: `npm run check` passes; no new gap; brought into `main` (2026-11-24) | `d1205073` to `c3bbbf19` (rebased from `4183e6b6` … `c1d0430e`) and the review |

### Next

1. **Step 9 is done:** 1.4.0 shipped and step 9 archived on 2026-11-24 ([archive/STEP9.md](STEP9.md)). Carried into 10b from its last review: `quiz grade --help` says `--quiz` may be repeated (step 9, G42); the budget test holds the bundle runtime to 32 KB gzipped per language (step 9, G43); the finished course's overall card leaves no band under its title on a wide screen. Still with the owner: pushing `main` and the tags `v1.1.0` to `v1.4.0`. `docs/README.md`'s doubled sentence and step 9's modes were fixed while archiving step 9, so 10b's docs item is `docs/design/TODO.md` alone.
2. **Waiting on the owner:** any bugs they have met using 1.x (they go into 10b).
3. **Done (2026-11-24):** 1.5.0 shipped on the owner's yes (tag, pack, install, smoke test) and step 10 archived; see the note at the top.

## Goal

1.5.0 adds no new file format and changes no page a learner sees, except where a bug is fixed. It leaves the code easier to change, fixes what is known, and finishes three things the design already describes:

- **`quiz bundle grade`:** the overall score of a sitting, which `quiz grade` leaves out.
- **The styled `quiz guide`:** the terminal rendering and pager COMMANDS.md already specifies ("First form" says it comes later; step 7, G4).
- **Filters on `quiz library list`:** the grammar in [proposals/library-query.md](../../design/proposals/library-query.md), whose field names v1 already fixed.

**Not in 1.5** (1.6.0, the owner's order): Retry missed across a course; `--log FILE` ([proposals/build-log.md](../../design/proposals/build-log.md)); `--background` for the one-shot server ([proposals/background-serve.md](../../design/proposals/background-serve.md)). Later still: printing a bundle, the IELTS-style exam, bundles in the library, `bundle serve` and `bundle replay`, Markdown export, Vietnamese typo rules, self-hosting.

**Done when:**
- Every golden that the refactor touches is byte-identical; any golden that changes is a fixed bug or a new feature, listed and explained.
- `npm run check` passes on this server in both browsers, and takes no longer than at the end of step 9.
- `quiz bundle grade` gives the score the finished course's overall card showed; `quiz guide` is styled in a terminal and byte for byte the Markdown when piped; `quiz library list` filters as the proposal says.
- `1.5.0` is installed.

## Rules for every slice

Step 9's rules hold ([archive/STEP9.md](STEP9.md), "Rules for every slice", extending step 8's and earlier). In addition, for the refactor:

- **A refactor changes no output** (G8). The CLI's output, every golden that is not a page, and every page outside its inline scripts stay byte-identical; a page may change only in an inline script and its CSP hash, checked with those set aside; each runtime's gzipped size may grow by at most 256 bytes. A golden that reports a page may change only with it (G9): a printed size by the page's own change, and a commit's hash when the commit holds pages changed as G8 allows; each checked by script. No test is removed or loosened to make a move pass; a test that moves with its code says where it went.
- **One move per commit**, each passing the typecheck and its unit tests, so a review can follow it and a revert takes one move back.

## Gaps

G1 to G7 are decided ([STEP10-GAPS.md](STEP10-GAPS.md)), all as recommended; G4 to G6 are written into COMMANDS.md (`quiz bundle grade`, `quiz guide`, `quiz library list`) and the library-query proposal says it is adopted. G8 (from 10a's brief) is decided too.

G9 (from 10a's review) is decided as recommended and written into the Rules. 
G10 to G12 (from 10c's review) are decided as recommended; G10 is written into COMMANDS.md, G12 into TECHNICAL_DESIGN.md and 10b's tasks. 
G13 to G15 (from 10b's review) are decided as recommended and written into TECHNICAL_DESIGN.md ("The exam sitting", "Bundles, as built in 1.4", "Bundle home"); they are 10e's first tasks. 
G16 to G18 and G20 (from 10e's review) are decided as recommended and written into COMMANDS.md and TECHNICAL_DESIGN.md; G17 was built in 10e, the others are 10f. G19 needed no decision. New gaps are added here from G21.

## Slices (outline)

| Slice | Content | Model | Needs |
|---|---|---|---|
| **10a** | The refactor (G1): the four moves, one per commit, every golden byte-identical | Opus | step 9 closed, G1 |
| **10b** | The bug sweep (G3) and the check's time (G2) | Sonnet | 10a reviewed, G2, G3, the owner's bugs |
| **10c** | `quiz bundle grade` (G4), with goldens | Sonnet | 10a reviewed, G4 |
| **10d** | The styled `quiz guide` and `agent-guide` (G5) | Sonnet | 10a reviewed, G5 |
| **10f** | G16, G18, G20: the filtered header, a part-only paper's row, the `--names` example | Sonnet | 10e reviewed, the gaps decided |
| **10e** | Filters on `quiz library list` (G6); then the guide, the skill and `1.5.0`; ship | Sonnet | 10b to 10d reviewed, G6 |

10c and 10d touch different files and are built side by side once 10a is in `main`; 10b follows them, since its review may touch any file.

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

**Verdict:** 10a does what its brief asks and passes the check. The owner decided G9 as recommended, and 10a came into `main`.

## Slice 10b: the bug sweep and the check's time

**Briefed on 2026-11-24**, from G2 and G3 as decided ([STEP10-GAPS.md](STEP10-GAPS.md)) and step 9's G42 and G43. Built on **Sonnet**, in its own worktree on a branch built on `main` **after 10c and 10d are in it** (its review may touch any file). Not shipped on its own.

### Read first

- This plan: Goal, Rules (G8, G9), G2, G3, and 10a's section and review. CLAUDE.md.
- [archive/STEP9.md](STEP9.md): the four slice reviews ("Found in review", "Done differently") and [archive/STEP9-GAPS.md](STEP9-GAPS.md), G41 to G43.
- **The design, which wins**, for every finding: TECHNICAL_DESIGN.md (sections 4, 7, 8, 11), COMMANDS.md, QUIZ_SYNTAX.md, section 11.
- Code: `playwright.config.ts`, the `e2e/screens-*.spec.ts` specs, `e2e/budget.spec.ts`, `src/cli/commands/grade.ts`, `src/page/styles/bundle.css` (`.fm-overall*`), and for the review step 9's code: `src/core/bundle/`, `src/core/attempt/sitting.ts`, `src/cli/bundle-check.ts`, `src/cli/bundle-build.ts`, the sitting path of `src/cli/grade.ts`, `src/page/bundle/` (the store, the home, the finished course, the paper list, the Submit all dialog, the registry), `src/page/seam.ts`, and the bundle's parts of `src/page/store.ts`, `App.tsx`, `Sidebar.tsx`, `status.ts`.

### Tasks

1. **The docs:** `docs/design/TODO.md` loses its item on `content.names-control` (built in step 4); if nothing is left, it says so in one line. (`docs/README.md` was fixed when step 9 was archived.)
2. **From step 9's last review:**
   - `quiz grade --help` says `--quiz` may be given once per quiz (G42), and COMMANDS.md's synopsis lines for `quiz grade` show it (`--quiz FILE...`); its golden changes by that line.
   - The budget test holds each bundle runtime (`dist/bundle.en.js`, `bundle.vi.js`) to 32 KB gzipped (G43), beside the page runtime's 64 KB.
   - The finished course's overall card leaves no band between its title and its buttons on a wide screen (`docs/screens/9/wide-light-exam-finished.png`): the title block and the facts sit side by side at their own heights, the actions under the title. Screenshots of the card before and after, wide and phone, light and dark, in `docs/screens/10b/`.
3. **The check's time (G2).** Measure first: each part's time, and Playwright's per spec and per project (its JSON or list reporter), before any change, kept for the report. Then:
   - the screenshot specs (`e2e/screens-*.spec.ts`) are scheduled only when `FULLMARK_SCREENS` is set (a `testIgnore` in both browser projects), so the check stops scheduling them only to skip them; `FULLMARK_SCREENS=1 npx playwright test e2e/screens-9d.spec.ts --project=chromium` still writes the screenshots;
   - a test that runs in one browser only by `test.skip(browserName ...)` moves into that browser's project by a tag (`@chromium`, `@firefox`) and the projects' `grep` and `grepInvert`, so the other project does not schedule it;
   - anything else the measurement shows (a slow spec, a serial suite that could run in parallel), changed only where no test is removed or loosened.
   The report gives the times before and after, and the skipped count (which should fall to the few skips that remain for a reason, each named).
4. **A review of step 9's code** (G3), at high effort, for correctness: each place where the code does not do what the design says, or where a state, a reload, a clock or a file breaks it (a sitting across a reload at the deadline, unlocking with pending points, a sitting file with a paper missing, storage that is full or refused, a fragment naming a locked paper, the bundle runtime missing). For each finding: a test that fails first, then the fix, in its own commit, **only** when the design says plainly what the code must do; anything that needs a decision is reported as a gap from G10 with a recommendation and left as it is. The report lists every finding, fixed or not, with its file and line.
5. **Tests that leave their folders in `/tmp`.** One full check leaves about 1,350 folders (`/tmp/fm-e2e-*`, `fm-review-*`, `fm-grade-*`, `fm-serve-unit-*` and others, about 350 MB) behind; over many runs they filled `/tmp` and failed a test with `EDQUOT` (10c's review). Every test that makes a temporary folder removes it when it ends (an `afterAll`/`afterEach`, or a fixture), and a guard test fails the check when a run leaves an `fm-*` folder behind.
6. **A paper's result is its last whole submit (G12):** the page's record (`src/page/bundle/store.ts`, `submitted`) and `quiz bundle grade`'s choice of a paper's file count only a submit of the whole paper or its bank draw, never a one-part attempt or a Retry missed; a test for each, failing first.
7. **From 10d's review:** in the styled guide, inline code in a heading leaves the heading's colour on after it; a wrapped table row whose last cell is empty draws no trailing `│ `. Its renderer goldens change by these, each explained.
8. **The owner's bugs:** any the owner reports before the slice starts are added here as tasks; none yet.

### Done when

- `npm run build`, then `npm run check` as one command, nothing else running, passes; the check's time no longer than before the slice, each part's counts and times before and after.
- Goldens: only those the fixes change, each listed and explained (G8, G9 for pages).
- A few commits, one per fix, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task; the check's times and counts before and after; every review finding, fixed (with its test and commit) or not (with its gap); the changed goldens; anything done differently and why; any new gap from G10 with a recommendation.

## Slice 10c: `quiz bundle grade`

**Briefed on 2026-11-24**, from G4 and G7 as decided, written into COMMANDS.md, `quiz bundle grade`. Built on **Sonnet**, in its own worktree on a branch built on `main` (10a is in it), **beside 10d**, which touches other files. Not shipped on its own.

### Read first

- This plan: Goal, Rules, G4, G7. CLAUDE.md.
- **The design, which wins:** COMMANDS.md, `quiz bundle grade`, `quiz grade` (its output, `--json` for several files, "A sitting file", `--quiz` once per quiz), `quiz bundle check`; TECHNICAL_DESIGN.md, section 4 ("A bundle's files", the sitting file, `results-v2`'s `bundle`), and "The score while grades are pending".
- Code: `src/cli/commands/bundle.ts` (where `bundle build` and `check` register), `src/cli/bundle-check.ts`, `src/cli/grade.ts` (several files, the sitting path, the summary line), `src/core/attempt/sitting.ts`, `src/core/bundle/`, `test/cli-graph.test.ts`, the `test/golden/bundle/` and `test/golden/grade/sitting*` goldens.

### Tasks

1. **The command:** `quiz bundle grade BUNDLE.yaml RESULTS... [--json]`, registered in `src/cli/commands/bundle.ts`, its module `src/cli/bundle-grade.ts` loaded by its action alone. It checks the bundle as `bundle check` does (refusing with exit `2` if the check fails), takes the papers as the `--quiz` files, reads a sitting file or the `results-v2` files of one `free` or `level` sitting, grades each paper with `quiz grade`'s own code (no second grader), and prints one overall line: `Overall 45 of 64 points, 70%`, pending points as `quiz grade` shows them. No overall pass mark.
2. **The refusals,** each exit `2` with its message: files of different sittings or another bundle (naming which), a file that is neither a sitting file nor a `results-v2` with a `bundle`, a bundle that fails its check.
3. **A paper missing (G7):** it counts as not taken, 0 of its points, so the overall is over the whole course; stderr names it; `--json` lists it with `"taken": false`.
4. **`--json`:** the papers as `quiz grade --json` reports several files, and `"overall": {"earned", "possible", "pending", "percent"}` beside them.
5. **The help and the completion:** `quiz bundle --help` lists `grade`; `quiz bundle grade --help`; Tab completion offers it as it offers `build` and `check`.
6. **Tests:** goldens under `test/golden/bundle/grade-*` for a sitting file (plain and `--json`), a `free` sitting's files, a `level` sitting with a paper missing, pending points, and each refusal; `cli-graph.test.ts` says `bundle grade` loads neither the page builder nor `serve/`; one Playwright test plays `examples/course/free.yaml` to the finished course, downloads each paper's file, and checks `quiz bundle grade`'s overall equals the overall card's.

### Done when

- `npm run build`, then `npm run check` as one command, nothing else running (and not beside 10d's check in another worktree: two checks at once slow the budgets), passes; counts, times and budgets reported.
- Only new goldens, and `bundle`'s `--help` and the completion goldens by their new line; each listed.
- A few commits, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task; the goldens; the counts, times and budgets; anything done differently and why; any new gap from G10 with a recommendation.

### Review (2026-11-24)

Built by one Sonnet agent in its own worktree (branch `worktree-agent-adbd9973cd4b315c5`), from `main` at `34b79e3d`, in two commits: `f9646434` (the command) and `b7f90c84` (goldens, the load-graph test, the e2e check).

**The check.** My first run failed one Firefox test (`vi-scan.spec.ts`, "the forms' scan finds English chrome…"): `quiz.html: cannot write the file: Unknown system error -122`, which is `EDQUOT`. The cause, shown: `/tmp` (a 7.5 GB tmpfs) was 77% full with about 20,000 test folders (`/tmp/fm-*`, 5.4 GB) left behind by this step's and step 9's check runs. With no test running, I removed them (`/tmp` back to 7%) and ran again: `npm run build && npm run check` passes in 7 min 37 s: startup tests 4 of 4; Vitest 4302 passed, 3 skipped, in 178 files; Playwright 987 passed and 671 skipped by design. Budgets, Chromium / Firefox: 300 questions 414 / 598 ms; ten-paper bundle 247 / 421 ms; large course 267 / 422 ms. That one run left 1,349 folders (about 350 MB) in `/tmp`: a bug, added to 10b.

**Goldens.** None changed; 19 added (18 under `test/golden/bundle/` for `grade-*` and `help*`, one `complete/bundle-subcommand`). The brief expected `bundle`'s existing `--help` and completion goldens to change by a line; none existed, so they are new.

**Read.** `src/cli/bundle-grade.ts` (241 lines) checks the bundle, reads a sitting file or one sitting's `results-v2` files, grades each paper through `runGrade` (dynamic import; a four-line `onGraded` hook in `GradeOptions`), and adds the overall line; a missing paper counts 0 of its points and is named on stderr (G7). The cli-graph test holds: `bundle grade` loads no page builder, server, library or highlighter. Its choice of a paper's file matches the page's record, one-part attempts included (G12). The e2e free-course test checks `bundle grade --json`'s overall against the card's.

**Done differently** (accepted unless a gap says otherwise): the reports written (G10); `runGrade` and `parseSitting` loaded by dynamic import, to keep the existing load-graph tests; the `--json` last line's shape (`status: "overall"`, `overall`, `papers` with `taken`, `results`, `earned`, `possible`, `pending`); among several files for one paper, the latest `submittedAt`; no overall when a file fails to grade.

**Verdict:** 10c does what its brief asks and passes the check. The owner decided G10 to G12 as recommended, and 10c came into `main`.

## Slice 10d: the styled `quiz guide`

**Briefed on 2026-11-24**, from G5 as decided, written into COMMANDS.md, `quiz guide`. Built on **Sonnet**, in its own worktree on a branch built on `main` (10a is in it), **beside 10c**, which touches other files. Not shipped on its own.

### Read first

- This plan: Goal, Rules, G5. CLAUDE.md.
- **The design, which wins:** COMMANDS.md, `quiz guide, quiz agent-guide` (the styled output, the pager, `--plain`, `--no-pager`, `NO_COLOR`, byte for byte when not a terminal); TECHNICAL_DESIGN.md, section 7 (a command loads only what it uses; the startup budget) and section 9 (`NO_COLOR` and colour in the terminal, if it says so).
- Code: `src/cli/guide.ts`, `src/cli/commands/guide.ts`, `src/cli/package-file.ts`, `src/build/highlight.ts` (the pages' shiki highlighter), the CLI's existing colour helpers (search for `NO_COLOR` and `color` in `src/cli/`), `test/cli-graph.test.ts`, `test/startup.test.ts`, the `test/golden/guide/` goldens, `guide/GUIDE.md` and `AGENTS.md` (the texts it renders).

### Tasks

1. **When it styles:** stdout a terminal, no `--plain`, no `NO_COLOR`. Otherwise the output is the file byte for byte, as today: every `guide` golden stays as it is, and `quiz agent-guide > AGENTS.md` writes the real file.
2. **The renderer,** a small one of fullmark's own over `markdown-it` (already a dependency), in a module loaded only by `guide` and `agent-guide` when they style: headings (bold, the levels told apart), paragraphs and lists wrapped to the terminal's width (`process.stdout.columns`, at most 100), emphasis and inline code, tables drawn to the width (a table too wide keeps its rows, one cell per line), block quotes, links as their text with the URL after, and fenced code (the guide's `quiz-example` and `bundle-example` blocks too) indented and highlighted with the pages' shiki highlighter mapped to the terminal's 16 colours, which loads only when a block's language is one it highlights. The width and the colour level are injected in tests.
3. **The pager:** output taller than the screen goes through `$PAGER`, else `less -R` when found on the `PATH`, else straight out; `--no-pager` prints straight out, styled. The pager's start is injected in tests; a pager that fails to start falls back to printing.
4. **`--lang vi`** unchanged: the English guide, styled, with its line on stderr.
5. **Tests:** the renderer on a fixture covering every element, at two widths, as goldens of its styled text (escape codes kept); the choice of plain, styled and paged for each case (a TTY or not, `--plain`, `--no-pager`, `NO_COLOR`, `$PAGER` set or not); `cli-graph.test.ts` says plain `guide` loads nothing new and styled `guide` loads shiki only with a code block; the startup budget holds for `quiz guide --plain`.

### Done when

- `npm run build`, then `npm run check` as one command, nothing else running (and not beside 10c's check), passes; counts, times and budgets reported, with `quiz guide`'s time to its first screen, styled, on this server.
- The `guide` goldens unchanged; new goldens for the renderer only; each listed.
- A few commits, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task; a sample of the styled output (a heading, a table and a code block) in the report; the goldens; the counts, times and budgets; anything done differently and why; any new gap from G10 with a recommendation.

### Review (2026-11-24)

Built by one Sonnet agent in its own worktree (branch `worktree-agent-a17196466303bede4`), from `main` at `b0993ecf`, in three commits: `dc6ca11f` (the renderer, `src/cli/guide-render.ts`), `9a8c8975` (the wiring: `guide.ts`, `package-file.ts`, the two registrations), `a7de6ec2` (the tests, the fixture, two goldens).

**The check.** My run, `npm run build && npm run check` with nothing else running, passes in 7 min 41 s (7 min 37 s at 10c's review): typecheck, Biome (675 files) and knip clean; startup tests 5 of 5 (one new); Vitest 4320 passed, 3 skipped, in 180 files; Playwright 987 passed and 671 skipped by design. Budgets, Chromium / Firefox: 300 questions 354 / 602 ms; ten-paper bundle 252 / 420 ms; large course 267 / 438 ms. The agent's startup shares: `--version` 37 ms, `check` 131 ms, `guide --plain` 40 ms (new, limit 60 ms).

**Goldens.** None changed: every `test/golden/guide/` golden is byte-identical. Two added, the renderer's: `test/golden-fn/guide-render-60.txt` and `-100.txt`, the fixture `test/fixtures/guide-render.md` at two widths, escape codes written as `\e`.

**Tried by hand** (the built CLI in a pseudo-terminal, 90 columns): the real guide renders in 1,069 lines; no prose, list or table line is wider than 90 columns (the 14 wider lines are all code, which is not wrapped). Piped, `quiz guide` is `guide/GUIDE.md` byte for byte; with `NO_COLOR` in a terminal, `quiz agent-guide` is `AGENTS.md` byte for byte. Taller than the screen, it opens in `less -R`, styled; `q` exits 0; Ctrl+C ends both; a `$PAGER` that cannot start falls back to printing. Time to the first screen, styled: 180 to 190 ms, of which bare Node is 70 ms.

**Read.** As the brief and COMMANDS.md describe. Plain output goes through `printPackageFile` as before and loads nothing new (the cli-graph test checks it: no `markdown-it`, renderer or highlighter in `guide`'s closure); the renderer is its own chunk, reached by a dynamic `import()`, and reaches Shiki only through the highlighter's own dynamic import, for a fence in a language the pages highlight. The English guide has none at the top level, so Shiki never loads for it. Two cosmetic nits, left for 10b's sweep: inline code in a heading ends the heading's colour at its close; a wrapped table row whose last cell is empty keeps a trailing `│ `.

**Done differently** (accepted): `runGuide` and `runAgentGuide` are `async`; `readPackageFile` split out of `printPackageFile`; a table too wide first shrinks its columns and wraps its cells, down to each column's longest word (at least 8), and only then falls back to one cell per line (the brief's form), which keeps the guide's wide tables readable as tables; the goldens write the escape as `\e`; the `NO_COLOR` test registers the two commands on a bare `Command`, since importing `main.ts` runs the CLI. COMMANDS.md's "First form, until 1.5" paragraph is rewritten as history (by the planner).

**Verdict:** 10d does what its brief asks and passes the check. No new gap.

### Review (2026-11-24)

Built by one Sonnet agent in its own worktree (branch `worktree-agent-abf9675eb90276001`), from `main` at `02a35089`, in 11 commits: `508a3ca5` (TODO.md), `d626a529` (what the check schedules), `7b5d4dca` and `d1a1cefa` (10d's two nits, and the format they needed), `f58abbe1` (the run's temporary folders), `eda6a1f3` (G42), `306d1510` (G43), `91d12b75` (the overall card), `243b97dd` and `af21f010` (G12 in `bundle grade` and in the page), `ec71e595` (a sitting file told by its `format`).

**The check.** My run, `npm run build && npm run check` with nothing else running, passes in 7 min 34 s (7 min 41 s at 10d's review): typecheck, Biome and knip clean; startup tests 5 of 5; Vitest 4331 passed, 3 skipped (powershell and fish not installed here, and a check that runs only in CI), in 182 files; Playwright 987 passed and **0 skipped** (671 before): it now schedules 987 tests, not 1,658. Budgets, Chromium / Firefox: 300 questions 355 / 621 ms; ten-paper bundle 251 / 406 ms; large course 257 / 422 ms. `/tmp` held the same entries before and after the run: no `fm-*` folder left (about 1,350 a run before). `FULLMARK_SCREENS=1 npx playwright test e2e/screens-9d.spec.ts --project=chromium --list` still lists its 16 tests; Firefox's list holds no `@chromium` test.

**Goldens: 35 changed**, checked by script against `02a35089`: 25 pages identical with scripts and `sha256-` hashes set aside (the page runtime, G12); 3 bundle pages identical with scripts, styles and hashes set aside (the card's CSS, +340 bytes each); the printed `bytes` of `json-built` and `json-two-files` (+5) and of `bundle/build-exam-json` (+340); the shelf commit hash (G9); `help-grade` (G42, its two wrapped lines); the two renderer goldens, which only gain lines (the fixture's new heading with code and table with an empty last cell). Gzipped, the page runtime grows by 2 bytes.

**Seen.** The overall card's screenshots (`docs/screens/10b/`, before and after): on a wide screen the band under the title is gone, the actions under the title beside the facts; on a phone the title, the facts and the actions follow one another.

**Read.** G12 holds in both places, each with a test that failed first: `bundle grade` takes a paper's file only when its plan is the whole paper or its bank draw, and the page's `submitted` hook records, and counts as submitted, only such a submit, which the design's "every paper submitted" needs. The task-4 finding fixed outside G12, `quiz grade` taking a results file that mentions `fullmark-sitting` in an answer for a sitting file, is a plain bug: `isSittingFile` now reads the `format` field, shared with `bundle grade`. The other probes the agent ran (a reload past the deadline, storage refusing every write, a fragment naming a locked paper, `unlock: 80%` with pending points) found nothing.

**Done differently** (accepted): task 5 scopes `TMPDIR` to one folder per run (`test/helpers/tmp-scope.ts`, from both runners' global setup), which also catches the folders of the commands the tests run, instead of an `afterEach` in some 90 places; the folders go when the run ends, not each test, and the guard removes and fails on any new `fm-*` folder beside the run's own (so two runs at once, already against the rules, would trip it). The `screens-*` specs keep their own skip as a second guard. The time before was the parts' sum (463 s), not one run.

**Verdict:** 10b does what its brief asks and passes the check. Three gaps for the owner, G13 to G15; it comes into `main` once they are decided, and the decisions open 10e.

## Slice 10e: G13 to G15, filters on `quiz library list`, and 1.5.0

**Briefed on 2026-11-24**, from G13 to G15 (10b's review) and G6, as decided ([STEP10-GAPS.md](STEP10-GAPS.md)) and written into the design. Built on **Sonnet**, in its own worktree on a branch built on `main` (10a to 10d are in it). The last slice of step 10: it ends in `1.5.0`, shipped by the planner after the review, on the owner's yes.

### Read first

- This plan: Goal, Rules (G8, G9), and the reviews of 10a to 10d. CLAUDE.md.
- **The design, which wins:** TECHNICAL_DESIGN.md, "The exam sitting" (a sitting partly saved, G13), "Bundles, as built in 1.4" (the bundle runtime missing, G14), "Bundle home" (a paper's row, G15), section 7 (foundation 6, the fixed comparison; a command loads only what it uses); COMMANDS.md, `quiz library list` (the row's fields, **Filters (new in 1.5)**, `--sort`, `--names`, the output, and "What Tab completes" under `quiz shell-init`); [proposals/library-query.md](../../design/proposals/library-query.md), adopted.
- Code: `src/page/store.ts` (`restore()`), `src/page/bundle/` (`store.ts`, `info.ts`, the home's rows), `src/page/main.tsx`, `src/page/seam.ts`, `src/cli/bundle-build.ts`; `src/cli/library-list.ts`, `src/cli/library-row.ts`, `src/cli/commands/library.ts`, `src/cli/complete*.ts`; `test/cli-graph.test.ts`, `test/startup.test.ts`; `guide/GUIDE.md`, `skill/SKILL.md`, `README.md`.

### Tasks

1. **G13, a sitting partly saved.** When the page reloads a running `exam` sitting and one paper's saved attempt is gone while others remain, that paper counts as started at the sitting's start with no answers, so Submit all and the deadline end the sitting whole, and Start never drops the other papers' results. A unit test that fails first (the store, a sitting with one paper's attempt removed from storage), then a Playwright test in both browsers (an exam sitting, one paper's key removed, reload, Submit all, the finished course).
2. **G14, the bundle runtime missing.** A bundle page whose bundle runtime is missing when it loads shows one plain line in the page's language (a new string in both catalogs), that the course's runtime is missing and the page should be built again, never a blank page; a single-quiz page is unchanged (byte-identical apart from its runtime script and CSP hash, G8). `bundle build` refusing for a missing file names that file (the bundle runtime, its CSS, or the page runtime). Tests: a unit test of the seam or the page's start with an empty registry; a golden for each `bundle build` refusal.
3. **G15, a paper's home row.** The row keeps the paper's last whole submit (the whole paper or its bank draw) and its score; when a one-part attempt is newer, that part's score is on a second line ("Part 2 · 60%"; both languages); the pass colour follows the whole result. Tests: unit for the row's text in each case (never taken, whole only, one-part only, whole then a newer part, a part then a newer whole); a Playwright check of the row and its accessible name.
4. **The filters (G6),** exactly as COMMANDS.md gives them: `TERM...` (`field:value`, AND; `-` negates; a comma means any of; `<`, `<=`, `>`, `>=` on numbers and dates; `YYYY-MM-DD` dates; `taken:never`; a bare word on name or title, ignoring case and Vietnamese diacritics), every field listed, `--sort FIELD` (`-` for descending, the fixed comparison; default by name), `--names` (one name per line, nothing else). An unknown field or a malformed value exits `2` with the list of fields and the nearest match (`tags:` → `tag:`). The terms filter the rows `--json` already reports, so `--plain`, `--json` and the table show the same quizzes; the header line's counts are of the quizzes shown (if the design does not say, report it as a gap and keep the counts of the whole library). The parser is pure (`src/core/` or `src/cli/library-query.ts`), tested on its own; `check` and every command but `library list` load none of it (`cli-graph.test.ts`).
5. **Tab completion** for `quiz library list`: if "What Tab completes" says what a term completes to (field names, values), build that; if it is silent, complete the field names with their colon, and report it as a gap with a recommendation.
6. **Tests for 4 and 5:** the parser, each operator and each field, negation, any-of, dates and `taken:never`, a quiz never taken against `score` and `best`, diacritics (`luong` finds "Ước lượng"), each refusal's message; goldens under `test/golden/library/list-*` for a filtered table, `--json`, `--names`, `--sort -score`, an empty result, and each refusal; `quiz library list --help`'s golden by its new lines.
7. **The guide:** `guide/GUIDE.md` names `quiz bundle grade` where it shows how a sitting is graded (COMMANDS.md), and says in a line that `quiz guide` is styled in a terminal and the Markdown when piped. The guide's example tests still pass; `quiz agent-guide`'s `AGENTS.md` says the same where it names these commands.
8. **The skill:** `skill/SKILL.md` gains a line that `quiz bundle grade` gives a sitting's overall score, and one that `quiz library list` takes filters (with one example, `quiz library list tag:laplace -taken:never --sort -score`) and `--names` for commands that take several names.
9. **The version** `1.5.0` in every place `1.4.0` is (`package.json`, `package-lock.json`, `src/cli/main.ts`, `src/cli/brief.ts`, `README.md`, `test/cli.test.ts`, and any other the search finds), and README's status paragraph saying step 10 (a refactor, a bug sweep, `quiz bundle grade`, the styled guide, filters on `quiz library list`) is done in 1.5.0; then `npm run golden:update`, each changed golden shown to differ only in the version (pages: in the runtime, its hash and the version too).
10. **Screenshots** in `docs/screens/10e/` from one spec run only with `FULLMARK_SCREENS`: the home row of G15 (whole only, and whole with a newer part) and the page of G14, light and dark, 1280 × 940 and 390 × 844.

### Done when

- `npm run build`, then `npm run check` as one command, nothing else running, passes; counts, times and budgets reported (each runtime's gzipped size, before and after); the check takes no longer than at 10b's review (7 min 34 s) by more than its usual spread.
- The step's Goal holds: `quiz library list` filters as COMMANDS.md says; G13 to G15 behave as the design says, in both browsers.
- Every changed golden listed and explained, pages compared with `main` with scripts and hashes set aside (G8, G9); no test removed or loosened.
- A few commits, one per task or two, explicit paths; the model's `Co-Authored-By` line; no push, no tag, no install (shipping is the planner's, on the owner's yes).

### Report

What was done per task; the commits; the counts, times and budgets; the goldens; the screenshots' paths; anything done differently and why; any new gap from G16 with a recommendation.

### After the review: shipping 1.5.0 (the planner, on the owner's yes)

As 1.4.0 was: `main` at the reviewed branch; an annotated tag `v1.5.0`; a fresh `npm run build`, packed to `~/fullmark-dist/fullmark-1.5.0.tgz` and installed with `npm install -g --prefix ~/.local`; smoke test: `quiz --version` gives `fullmark 1.5.0`, `quiz guide` is styled in a terminal, `quiz bundle grade` grades `examples/course/`'s exported files, and `quiz library list` filters. Then step 10 is closed and archived.

### Review (2026-11-24)

Built by one Sonnet agent in its own worktree (branch `worktree-agent-ac6256ca5d9419be5`), from `main` at `82fdd368`, in nine commits: `9d91b7de` (G13), `8aea6d25` (G14), `87cfa473` (G15), `9be168a8` (filters, `--sort`, `--names`, Tab), `791f2a11` (format), `0e763f4c` (the guide, AGENTS.md, the skill), `428ca966` (1.5.0 and its goldens), `7fcac04c` (the skill's example and test), `7a596e52` (the missing-runtime page's theme, goldens, screenshots).

**The check.** My run, `npm run build && npm run check` with nothing else running, passes in 7 min 38 s (7 min 34 s at 10b's review): typecheck, Biome and knip clean; startup tests 5 of 5; Vitest 4401 passed, 3 skipped (as at 10b), in 184 files; Playwright 993 passed, none skipped (the budget's 6 included). Budgets, Chromium / Firefox: 300 questions 352 / 595 ms; ten-paper bundle 244 / 421 ms; large course 268 / 404 ms. `/tmp` held the same entries before and after. 88 `fm-e2e*` and `fm-katex*` folders from 19:33, during the agent's work and outside any run's folder, were in `/tmp` before my run (I removed them, nothing running); a full check leaves none, so they came from one of the agent's partial runs, not from the check.

**Sizes** (the agent's, gzipped): `page.en.js` 61,502 → 61,815 (+313), `page.vi.js` 62,299 → 62,625 (+326), `bundle.en.js` 23,045 → 23,283, `bundle.vi.js` 23,861 → 24,120: G14's start and G15's row; G8's 256 bytes bind a refactor, not this slice, and every runtime is well under its budget (64 KB, 32 KB).

**Goldens: 42 files changed, 162 added** (23 `library/list-*` cases, three `bundle-build-missing-*` in `test/golden-fn/`), checked by script against `82fdd368`: 25 pages identical with scripts, `sha256-` hashes and the version set aside; 3 bundle pages the same with their style set aside too (G14's and G15's CSS); `json-built` and `json-two-files` +915 bytes and `build-exam-json` +1,925, each the page's own change, and `share` 255 → 256 KB (G9; the report's +803 and +1,813 were miscounted); the shelf commit hash (G9); `version` 1.4.0 → 1.5.0; seven `guide` and `agent-guide` outputs, exactly the new text of GUIDE.md and AGENTS.md. The eight existing `library/list*` goldens are byte-identical.

**Tried by hand** on the library fixture: no terms, `-taken:never`, `score:>=10 --sort -best`, `attempts:>0`, `taken:<2026-11-17`, `--names -tag:logic`, a bare word in capitals, `tag:logic,limits --names`, `--sort -score --names` and `tag:` (exit 2, "has no value") all as COMMANDS.md says; `--sort tag` refuses with the fields it can sort by; `added:2026-02-30` is not a date.

**Seen.** `docs/screens/10e/`: the home row with a whole result and a newer part ("Submitted · 44%" over "Part 2 · 0%"); the missing-runtime page, one line in a card, light and dark.

**Read.** G13: a `restored()` hook after the store's `restore()` starts each lost paper of a running `exam` sitting at the earliest start of the papers still saved, with no answers, and ticks the clock; the unit and both browsers' tests fail without it. G14: the page's start checks the registry before the store; `bundle build` names the missing file. G15: `PaperInfo.part` carries the second line; the pass colour follows the whole result. The filters: a pure `src/cli/library-query.ts`, loaded by `library list` and, for Tab, by a dynamic import alone (`cli-graph.test.ts`).

**Done differently** (accepted): the refusal goldens of `bundle build` are in-process (`test/golden-fn/`), since the CLI goldens always run the repository's `dist/`; `skill.test.ts` reads `-taken:never` and the value after `--sort` as words, not flags, nothing removed; `--names` with `--json` exits 2; `tag`, `type`, `shelf` and `weak` match a whole value, case and diacritics aside, `name` and `title` a substring (as COMMANDS.md says); the missing-runtime line is an `<h1>` (axe wants one); the paper list (inside a paper) shows the whole result only.

**Verdict:** 10e does what its brief asks and passes the check. Four gaps for the owner, G16 to G18 and G20.

## Slice 10f: G16, G18 and G20

**Briefed on 2026-11-24**, from G16, G18 and G20 as decided ([STEP10-GAPS.md](STEP10-GAPS.md)) and written into COMMANDS.md and TECHNICAL_DESIGN.md. Built on **Sonnet**, in its own worktree on a branch built on `main` (10e is in it). Small; it ships in 1.5.0.

### Read first

- This plan: Rules (G8, G9), 10e's section and review. CLAUDE.md.
- **The design, which wins:** COMMANDS.md, `quiz library list` (the first line with terms; `--names` for scripts); TECHNICAL_DESIGN.md, "Bundle home" (a paper's row: the part-only case).
- Code: `src/cli/library-list.ts`, `src/page/bundle/info.ts`, `src/page/bundle/Home.tsx` and the ring it draws, the `test/golden/library/list-*` goldens, `test/bundle/sitting.test.ts`, the home-row tests 10e added (unit and `e2e/bundle.spec.ts`), `e2e/screens-10e.spec.ts`.

### Tasks

1. **G16.** With terms, `quiz library list`'s first line is `N of M quizzes · A attempts · <where>`: N the quizzes shown, M the library's, A the attempts of the quizzes shown (`1 of 3 quizzes · 7 attempts · lib`; `0 of 3 quizzes · 0 attempts · lib` then `no quiz matches`). Without terms it is as before, byte for byte. `--json` and `--names` unchanged. The filtered goldens change by that line; each listed.
2. **G18.** A paper whose only attempt in the current sitting is one part: its home row reads "Not started" (the existing string, both languages) over the part's score, and its ring is not the done disc (it is drawn as for a paper not started) until a whole submit exists; the row's accessible name says both. A paper with a whole result and a newer part is unchanged (10e). Tests: the unit case 10e has for "part only" changes to this, failing first; the Playwright row check covers it in both browsers.
3. **G20.** Nothing in the code or the guides names `quiz library shelf`; if `--help` or a guide shows a `--names` example, it is the loop COMMANDS.md now gives. (10e's skill already dropped it; check, change only what still differs.)
4. **Screenshots:** `e2e/screens-10e.spec.ts` gains the part-only row (wide and phone, light and dark), written to `docs/screens/10e/` as `*-home-row-part-only.png`.

### Done when

- `npm run build`, then `npm run check` as one command, nothing else running, passes; counts, times and budgets reported.
- Every changed golden listed and explained: the filtered `library/list-*` outputs by their first line; pages, if the row's code changes them, compared with `main` with scripts and hashes set aside (G8, G9).
- A commit per task, explicit paths; the model's `Co-Authored-By` line; no push, no tag, no install.

### Report

What was done per task; the commits; counts, times and budgets; the goldens; the screenshots' paths; anything done differently; any new gap from G21 with a recommendation.

### Review (2026-11-24)

Built by one Sonnet agent in its own worktree (branch `worktree-agent-ac6d7b56f16ac95e1`), from `main` at `4fb7035d`, in four commits: `4183e6b6` (G16), `5aefa6f9` (G18), `23339bf0` (the part-only screenshots), `c1d0430e` (G18's goldens). G20 needed no change: no help text, guide or skill names `quiz library shelf`.

**The check.** My run, `npm run build && npm run check` with nothing else running, passes in 7 min 38 s (the same as 10e): startup tests 5 of 5; Vitest 4401 passed, 3 skipped, in 184 files; Playwright 995 passed, none skipped. Budgets, Chromium / Firefox: 300 questions 354 / 602 ms; ten-paper bundle 249 / 437 ms; large course 260 / 423 ms. `/tmp` the same before and after. Gzipped (the agent's), the page runtimes unchanged, the bundle runtimes +12 and +14 bytes.

**Goldens: 8 changed, checked by script against `4fb7035d`:** the four filtered `library/list-*` outputs by their first line alone (`1 of 3 quizzes · 7 attempts · lib`, and `0 of 3 quizzes · 0 attempts · lib` over `no quiz matches`); the three bundle pages identical with scripts and hashes set aside (+51 bytes each), and `build-exam-json`'s printed size by the same 51 (G9).

**Seen.** `docs/screens/10e/*-home-row-part-only.png`: "Not started" over "Part 2 · 0%", the ring not the done disc, "0 of 3 submitted".

**Done differently** (accepted): a part-only paper no longer counts in the home's "N of M submitted", which follows from G12 and G18; `--sort` alone is not a term, so the header stays as before. The agent says its G16 test was written against the new output rather than run red first; the change is one line and its goldens show it.

**Verdict:** 10f does what its brief asks and passes the check. Step 10's slices are done; 1.5.0 waits for the owner's yes.

## After 1.5: 1.6.0 (the owner's order)

- **Retry missed across a course:** one practice run of the missed questions from every paper of a finished course, on Home 3's grid (step 9, G18). Needs an attempt that spans quizzes.
- **`--log FILE`:** the `--json` lines appended to a file, `--watch` included ([proposals/build-log.md](../../design/proposals/build-log.md)).
- **`--background` for the one-shot server** ([proposals/background-serve.md](../../design/proposals/background-serve.md)).
