# Step 11: three features (1.6)

> **After step 11 (2026-12-01):** `1.6.0` is shipped: tag `v1.6.0`, packed to `~/fullmark-dist/fullmark-1.6.0.tgz` and installed with `npm install -g --prefix ~/.local`; the smoke test passed (`quiz --version`, `build --log`, `serve --background --json` and its copy serving, a course page built with Retry missed across it). The owner shipped it without the PowerShell try of G7. **Step 12 is not planned:** the owner chooses from "Not in 1.6" below (the page runtime's headroom, G20, before the next page feature). **With the owner:** pushing `main` and the tags `v1.1.0` to `v1.6.0`; once pushed, CI's `windows-latest` job runs `--background`'s real test for the first time.

## Handoff (2026-12-01): start here

A new session picks up from this section alone; it needs no earlier chat.

> **Resumed on 2026-12-01.** The owner decided G1 to G15 as recommended (G7 as revised for the Windows VM, G15 new); they are in [STEP11-GAPS.md](STEP11-GAPS.md) and written into the design: COMMANDS.md (Common options, `--log` and `--background`; `quiz build`'s build file; `quiz bundle build`; `quiz serve`, "In the background"; `quiz library publish`), TECHNICAL_DESIGN.md (section 4, "A bundle's files"; section 8, "Bundle home" and the new row "Retry missed across a course"), and the two proposals' status lines. Writing them down raised G16 and G17, decided the same day as recommended and written into COMMANDS.md (`quiz serve`, "In the background"; Common options, `--log`). The owner approved the briefs of 11a and 11b the same day; **both are built, reviewed and in `main`** (their reviews at the end of their sections). 11b's review raised G18 and G19, decided the same day as recommended and written into COMMANDS.md (`quiz serve`, "In the background"). 11c was approved the same day, and is **built, reviewed and in `main`**; its review raised G20 to G23, decided the same day as recommended (G21 and G23 written into TECHNICAL_DESIGN.md's row, G20 into "Not in 1.6", G22 into 11d). 11d was approved the same day and is **built, reviewed and in `main`**: step 11's work is done, and `1.6.0` waits for the owner's yes.

### How the work runs

As in step 10 ([archive/STEP10.md](STEP10.md), Handoff): the planner writes a slice's full brief here, commits it, and hands it to **one implementing agent** once the owner approves it. The agent implements and commits (never pushes) and reports. The planner reviews, running the check and trying the work by hand (and on Windows with `fullmark-win`, G15), and brings every gap to the owner with a recommendation; the owner decides, and the decisions go into `docs/design/` as plain statements. Commit after every round. Gaps are numbered from **G1**; decided ones move to `STEP11-GAPS.md`.

**Where the work is:** the Linux server, `/home/ibmelab/fullmark`. Work happens on a branch built on `main` and is brought into `main` after the review (rebased when `main` has moved, the rebased commits named here). **Windows:** the VM `win11-dev`, driven by `fullmark-win` (G15, "Rules for every slice").

### Where it stands

| Slice | State | Commits |
|---|---|---|
| plan | drafted (2026-11-24); halted, then resumed (2026-12-01); **G1 to G23 decided** and written into the design | this file, STEP11-GAPS.md |
| 11a | **reviewed and in `main` (2026-12-01)** | `b54ef4fb`..`cc5c08a2` |
| 11b | **reviewed and in `main` (2026-12-01)**; G18, G19 decided | `ef22c49c`..`aa867e5d` |
| 11c | **reviewed and in `main` (2026-12-01)**; G20 to G23 decided | `39773f68`..`6748b3f2` |
| 11d | **reviewed and in `main` (2026-12-01)**; **`1.6.0` shipped** (tag `v1.6.0`) | `af188604`..`a9a4ce44` |

### Next

1. **The owner:** say yes to shipping `1.6.0`, and try `quiz serve … --background` once in PowerShell on the VM over RDP (G7), before the tag. Still with the owner: pushing `main` and the tags `v1.1.0` to `v1.6.0`.
2. **Then (the planner):** ship as "After the review: shipping 1.6.0" (end of 11d) says; close and archive step 11.

## Goal

1.6.0 adds three features the owner ordered after 1.5, and changes nothing else a learner sees:

- **`--log FILE`:** the `--json` lines, appended to a file, `--watch` included ([proposals/build-log.md](../../design/proposals/build-log.md), idea 1).
- **`--background` for the one-shot server:** the prompt comes back at once, mostly for PowerShell ([proposals/background-serve.md](../../design/proposals/background-serve.md)).
- **Retry missed across a course:** one practice run of the missed questions from every paper of a finished course, picked on the finished course's grid (step 9, G18; [proposals/multi-quiz-bundle.md](../../design/proposals/multi-quiz-bundle.md)).

**Not in 1.6** (later, in no order yet): the paper record and `quiz verify` (build-log.md, idea 2); printing a bundle; the IELTS-style exam; bundles in the library; `bundle serve` and `bundle replay`; Markdown export; Vietnamese typo rules; self-hosting; the refactors 10a named and did not do (step 10, 10a's review); the bundle texts moved out of the page runtime into a catalog only the bundle runtime loads, to win back the page runtime's headroom (G20).

**Done when:**
- Every golden is byte-identical except where a feature changes it, each listed and explained; a page changes only in its runtime and CSP hash (and the version), checked by script.
- `npm run check` passes on this server in both browsers, nothing skipped, and takes no longer than at the end of step 10 (7 min 38 s) by more than its usual spread.
- `--log` writes what `--json` prints; `--background` returns at once and the copy serves to a submit; a finished course offers Retry missed across it, and the practice never changes a paper's result or the overall score.
- `1.6.0` is installed.

## Rules for every slice

Step 10's rules hold ([archive/STEP10.md](STEP10.md), "Rules for every slice", extending step 9's and earlier). In particular:

- **Goldens are the contract.** New behaviour gets new goldens; an existing golden changes only by what the feature changes, each listed and explained, pages compared with `main` with scripts and hashes set aside (step 10, G8 and G9).
- **A command loads only what it uses.** `--log` adds nothing to a command run without it; `--background` loads the spawning code only when given; `check` never loads `src/serve/` (`test/cli-graph.test.ts`, the startup budget).
- **Shared pages carry no server code** (TECHNICAL_DESIGN.md, foundation 9).
- **No real network or real timers in unit tests;** the clock, the spawn and the file system are injected. A test run keeps its temporary folders under its own folder and fails if one escapes (step 10, 10b).
- **A test for a fix fails first;** no test removed or loosened.
- **Windows (G15).** A slice that touches paths, spawning, signals, `--open`, shell completion, config locations or console output runs `fullmark-win` on its branch (the whole `npm test`, or the files it names) and its report gives the result; the review runs it again. `fullmark-win` is in `~/.local/bin`, outside the repository: it starts the VM `win11-dev` when needed, pushes `HEAD` and uncommitted tracked changes, and runs `npm test`, chosen Vitest files, or `--cli` and a command. The baseline at 1.5.0 is 4397 passed, 7 skipped (bash, zsh, fish and the TUI's pty), 0 failed, about 8.5 minutes. Playwright does not run there. What needs a person at the screen (Tab in Windows Terminal, Ctrl+C, `--open` starting Edge, `npm install -g` of the tarball) is the owner's, over RDP.
- **The test runners' folders (G14).** Each run's folder is `fm-run-<pid>-…`; a run removes the `fm-run-*` folders whose process is gone before it starts (11a).

## Gaps

G1 to G23 are decided ([STEP11-GAPS.md](STEP11-GAPS.md)).

None open.

## Slices (outline)

| Slice | Content | Model | Needs |
|---|---|---|---|
| **11a** | `--log FILE` (G1 to G4, G17); G14 | Sonnet | G1 to G4, G14, G17 |
| **11b** | `--background` (G5 to G7, G16) | Sonnet | G5 to G7, G16 |
| **11c** | Retry missed across a course (G8 to G13): the plan, the page, the grid's picking, screenshots | Opus | G8 to G13, written into TECHNICAL_DESIGN.md |
| **11d** | The guide, AGENTS.md and the skill for the three features; `1.6.0`; ship | Sonnet | 11a to 11c reviewed |

11a and 11b touch different files (11a the build commands and the test runners' setup; 11b `src/serve/` and the one-shot commands) and are built side by side, never with their checks at the same time. 11c touches the page runtime, the store and `src/page/bundle/`, and is built after them, alone.

## Slice 11a: `--log FILE`, and the runs' temporary folders

**Briefed on 2026-12-01** and approved by the owner the same day, from G1 to G4, G14 and G17, written into COMMANDS.md. Built on **Sonnet**, in its own worktree on a branch built on `main`, **beside 11b**, which touches other files. Not shipped on its own.

### Read first

- This plan: Goal, Rules; [STEP11-GAPS.md](STEP11-GAPS.md), G1 to G4, G14 and G17. CLAUDE.md.
- **The design, which wins:** COMMANDS.md, Common options (`--log FILE`, `--json`), `quiz build` (`--json`, `--watch`, `--serve`, several files, the build file's "Not allowed"), `quiz bundle build`, `quiz library publish`; [proposals/build-log.md](../../design/proposals/build-log.md), idea 1.
- Code: `src/cli/commands/build.ts`, `bundle.ts` and `library.ts` (where `build`, `bundle build` and `library publish` register their options), `src/cli/build.ts`, `build-watch.ts`, `build-file.ts`, `bundle-build.ts`, `library-publish.ts`, `src/cli/atomic.ts`, `src/cli/time.ts`; `test/cli-graph.test.ts` and the startup tests; `test/helpers/tmp-scope.ts`, `test/tmp-scope.test.ts`, `test/global-setup.ts`, `e2e/global-setup.ts`; the `test/golden/build/` goldens and the help and completion goldens.

### Tasks

1. **The flag** `--log FILE` on `build` (with `--watch`, `--serve` and `--build-file`), `bundle build`, and the sync form of `library publish`; any other command refuses it as an unknown option (exit `2`), and `library publish NAME --on | --off` refuses it as it refuses the sync's other options (G17). Each command's `--help` lists it; Tab completion offers it, completing a file name.
2. **The writer**, one small module (`src/cli/log-file.ts`) loaded only when `--log` is given, so a command without it loads nothing new (`cli-graph.test.ts` says so, and the startup budget holds). Before any build it checks that the file's folder exists (else exit `2`, with `--json` as `{"status": "error", "message"}`); it opens the file for appending (created when missing) and writes, for every line the command's `--json` would print, the same object with `"time"` first: the local time with its offset (`2026-11-24T22:21:05+07:00`), from an injected clock. UTF-8, LF, no BOM, on every system. Under `--watch` that is every line: `listening` with `--serve`, one per rebuild, `stopped` on Ctrl+C. With several files and with a build file, one per file and then the summary. `--json` and `--log` together write both; without `--json`, stdout and stderr are what they are today.
3. **The build file** refuses a `log` key with `BUILD:line`, as it refuses the other keys about one run (G3).
4. **The runs' folders (G14),** in its own commit: `scopeTemp` names the run's folder `fm-run-<pid>-…`; before it makes its own, it removes every `fm-run-*` folder whose process is gone (one named in the old form, with no pid, counts as gone), and lists on stderr, without removing them, the `fm-*` folders older than a day. The check for whether a process is alive and the clock are injected in `test/tmp-scope.test.ts`.
5. **Tests:** unit tests of the writer with the clock and the file system injected (a new file, appending to one, no BOM, LF on every system, a missing folder, `--json` and `--log` together); goldens under `test/golden/build/log-*` for `build` (one file, several, a build file, a failed build), `bundle build`, and `build --watch` (two rebuilds, one failing, then Ctrl+C) with the time pinned; `library publish` with `--log`, and refused with `--on`; the build file's `log` key refused.
6. **Windows (G15):** run `fullmark-win` on the branch with the writer's tests and the `log-*` goldens, then the whole `npm test`; report both.

### Done when

- `npm run build`, then `npm run check` as one command, through `flock ~/.cache/fullmark-check.lock`, so nothing else is running, passes in both browsers; counts, times and budgets reported.
- `fullmark-win` passes, nothing failed, the skips the baseline's.
- Goldens: only new ones, and the help and completion goldens by their new lines; each listed.
- A few commits, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task; the goldens; the counts, times and budgets, here and on Windows; anything done differently and why; any new gap from G18 with a recommendation.

### Review (2026-12-01)

**In `main`:** `b54ef4fb` to `f9ecbdd6` (the agent's four commits), then `cc5c08a2` (the review's fix); a fast-forward, nothing rebased.

**The check** (the planner's, `flock … npm run check` at `f9ecbdd6`, nothing else running): typecheck, Biome, knip clean; startup 5 passed; Vitest 185 files, 4449 passed, 3 skipped; Playwright budgets 6 passed (300 questions 645 ms in Firefox, the slowest; limit 1000 ms), then 995 passed in both browsers, none skipped; **7 min 49 s**, against 7 min 38 s at the end of step 10, within its spread. **Windows** (the agent's `fullmark-win`): the whole `npm test` 4445 passed, 7 skipped (the baseline's), 0 failed.

**A first check failed, 352 tests, environmental with its cause shown:** the run's own folder `/tmp/fm-run-3453185-C7rhhx` was deleted halfway, and every `mkdtemp` in it failed with `ENOENT`. 11b's agent was running single-file Vitests outside the lock (the briefs allowed it), and one of its runs reported "the run left 1 temporary folder in /tmp (fm-run-3453185-C7rhhx)": the 10b guard on `main` removes every `fm-*` folder that appears during its run, another run's live folder included. Since then every Vitest goes through the lock, and 11a's G14 change stops it: the guard no longer counts another run's `fm-run-*` folder as an escape.

**Tried by hand:** `build --log` appends one line per build, `"time"` first with its offset, no BOM, no CR; `--log` with `--json` writes both; a missing folder and a folder given as the file exit `2`; `check --log` is an unknown option; `library publish foo --on --log` exits `2` (G17); `build --help` lists the flag.

**Found in review, fixed** (`cc5c08a2`, its test failing first): a log that could not be opened or written reported the system's message (with its own path, `\` on Windows), not plain words (COMMANDS.md, "Paths in output"); it now uses `readFailure`.

**Done differently** (none needs a decision): `build --watch` with `--log` is checked by a Vitest test with its output in `test/golden-fn/build-watch-log.txt`, not a golden (the golden runner cannot drive the watcher or Ctrl+C); a usage error that `--json` prints is logged too once the log is open; a line that cannot be written after the log is open is one warning on stderr and the build goes on; the golden runner normalises paths inside a `.jsonl` file as it does stdout (Windows wrote `\`); the log's `"time"` uses the same clock as the default `--built-at` (`FULLMARK_TEST_NOW` in the goldens).

**Goldens:** one changed, `top/help-build` (the two `--log` lines); new: `build/log-*` (10), `bundle/log-build*` (3), `check/log-unknown`, `library/log-publish-*` (3), `complete/log-flag`, `complete/log-value`, and `test/golden-fn/build-watch-log.txt`.

## Slice 11b: `--background` for the one-shot server

**Briefed on 2026-12-01** and approved by the owner the same day, from G5 to G7 and G16, written into COMMANDS.md. Built on **Sonnet**, in its own worktree on a branch built on `main`, **beside 11a**. Not shipped on its own.

### Read first

- This plan: Goal, Rules (Windows); [STEP11-GAPS.md](STEP11-GAPS.md), G5 to G7, G15 and G16. CLAUDE.md.
- **The design, which wins:** COMMANDS.md, Common options (`--background`, `--json`, `--open`, `--timeout`), `quiz serve` (its `--json` lines, "In the background", "One submit, and only a valid one"), and each one-shot command: `quiz review`, `quiz brief` (`--web`), `quiz grade` (`--web`), `quiz library take`, `quiz library review`, `quiz library grade` (`--web`); TECHNICAL_DESIGN.md, section 7 (foundation 9, "Seams for later features"); [proposals/background-serve.md](../../design/proposals/background-serve.md).
- Code: `src/cli/serve.ts`, `review.ts`, `brief-web.ts`, `grade-web.ts`, `library-take.ts`, `library-review.ts`, `library-grade-web.ts`, their registrations in `src/cli/commands/`, `src/serve/`; `test/serve/`, `test/cli-graph.test.ts` and the startup tests; `.github/workflows/check.yml`.

### Tasks

1. **The flag** `--background` on the seven one-shot servers (G5); `--help` lists it, Tab completion offers it. Any other command refuses it as an unknown option.
2. **The parent**, one module (`src/cli/background.ts`) loaded only when `--background` is given (`cli-graph.test.ts`, the startup budget): it starts a copy of the same command with the same arguments minus `--background` (`process.execPath`, detached, `windowsHide`, stdin ignored, stdout and stderr to the log), with the spawn injected. It waits until the copy prints its `listening` line or exits (G16): when the copy listens, it prints that line with `"results"` and `"log"` added (with `--json`; else the human lines the command prints when it starts listening, and the log's path) and exits `0`; when the copy exits first, it prints what the copy printed and exits with the copy's code. How the parent reads the copy's first line from the log, and how it knows the results path before a submit (where the command cannot know it, as `library take` files under a stamp, report it as a gap), are the agent's to choose and report.
3. **The log (G6):** `<tmpdir>/fullmark/serve-<pid>.log`, `<pid>` the copy's; the folder is made when missing. Each `--background` run first removes the logs there older than 7 days whose process is gone; the clock and the check for a process are injected.
4. **The browser** opens as in the foreground, unless `--no-open`; the copy opens it.
5. **Tests (G7):** unit tests with the spawn, the clock and the file system injected (the arguments the copy gets, the parent's two outcomes, the clean-up); one real test file, `test/serve/background.test.ts`, on 127.0.0.1 and port 0: the parent returns, the copy survives the parent's exit, a submit to the copy writes the results, and a copy that fails its check makes the parent exit `1` with the copy's output. Its folders under the run's own (Rules).
6. **CI (G7):** a job on `windows-latest` in `.github/workflows/check.yml` that runs `npm ci`, `npm run build` and `test/serve/background.test.ts`; it runs when the owner pushes.
7. **Windows (G7, G15):** run `fullmark-win test/serve/background.test.ts` and the unit tests, then the whole `npm test`; report both. The owner tries `quiz serve … --background` once in PowerShell before 1.6.0 is tagged.

### Done when

- `npm run build`, then `npm run check` as one command, through `flock ~/.cache/fullmark-check.lock`, so nothing else is running, passes in both browsers; counts, times and budgets reported.
- `fullmark-win` passes, nothing failed, the skips the baseline's, `background.test.ts` run and passed.
- Goldens: only new ones, and the help and completion goldens by their new lines; each listed.
- A few commits, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task; the goldens; the counts, times and budgets, here and on Windows; how the parent reads the copy's line and finds the results path; anything done differently and why; any new gap from G18 with a recommendation.

### Review (2026-12-01)

**Rebased onto `main` after 11a:** `ef22c49c`, `669ecbb3`, `45f99fb9`, `235dca41` (the agent's `1269b51e`, `cb56995a`, `76c9f23f`, `f15d4376`), then `aa867e5d` (the review's fix, `5c244cfe` before the rebase); no conflicts.

**The check** (the planner's, `flock … npm run check` at `5c244cfe`, before the rebase, nothing else running): typecheck, Biome, knip clean; startup 5 passed; Vitest 186 files, 4418 passed, 3 skipped; budgets 6 passed (300 questions 646 ms in Firefox, the slowest); Playwright 995 passed in both browsers, none skipped; **7 min 49 s**. **Windows** (the agent's `fullmark-win`): `background.test.ts` 5 of 5 after two fixes to the test's clean-up (Windows frees a killed copy's folder a moment late; the parent was not at fault); the whole `npm test` 4414 passed, 7 skipped (the baseline's), 0 failed.

**The lock incident:** the agent ran single-file Vitests outside the lock before the rule was tightened, and one of them deleted 11a's check's live folder (11a's review). Since then all its runs went through the lock.

**Tried by hand:** `serve quiz.md --background --json --out r.json` returns in 0.6 s with `{"status":"listening", …, "results", "log":"/tmp/fullmark/serve-<pid>.log"}`; the copy runs on with init as its parent and serves the page (HTTP 200); without `--json` the parent prints three lines (where it serves, where the results go, the log); a quiz with check errors gives the copy's `failed` line on stdout, its human lines on stderr, exit `1`; `brief --background` without `--web` exits `2` ("--background needs --web").

**Found in review, fixed** (`aa867e5d`, its test failing first): a log that kept its first name, `serve-start-<parent pid>.log` (when the rename after the spawn is refused), was never cleaned up; the clean-up now matches it too.

**Found in review, the design corrected:** COMMANDS.md said nothing else in fullmark writes to `<tmpdir>/fullmark/`, but `library replay` writes its pages there. The clean-up touches only the `serve-*.log` files, so nothing else changes; the sentence now says that.

**Left as it is:** `serve` takes `--open` but not `--no-open`, though Common options lists both; older than 11b, and nothing opens without `--open`. The parent's own failures (it cannot make the log's folder, or cannot start the copy) carry the system's message rather than plain words; rare, and left for 11d's sweep.

**Done differently:** the copy is told it is one by `FULLMARK_BACKGROUND_COPY=1`, which makes it print its `listening` line (with `"results"` where it knows the file) even without `--json`; the foreground output is unchanged, so no other golden moved. The log is first `serve-start-<parent pid>.log` and renamed to `serve-<copy pid>.log` once the copy runs. `brief`, `grade` and `library grade` refuse `--background` without `--web`. G18 and G19 above.

**Both slices together** (`main` at `aa867e5d`, under the lock): `npm run check` passed in **7 min 49 s** (Vitest 4467 passed, 3 skipped; Playwright 995 passed in both browsers; budgets 300 questions 623 ms in Firefox, the slowest); `fullmark-win`, the whole `npm test` on Windows: 4463 passed, 7 skipped (the baseline's), 0 failed, 460 s.

**Goldens:** four changed, each by the same two lines of help: `serve/help`, `review/help`, `brief/help`, `top/help-grade`. None new (the real test and the unit tests are Vitest files).

## Slice 11c: Retry missed across a course

**Briefed on 2026-12-01** and approved by the owner the same day, from G8 to G13 as decided, written into TECHNICAL_DESIGN.md (section 8, "Bundle home" and "Retry missed across a course"; section 4, "A bundle's files"). Built on **Opus**, alone, in its own worktree on a branch built on `main` (11a and 11b are in it). Not shipped on its own.

### Read first

- This plan: Goal, Rules; [STEP11-GAPS.md](STEP11-GAPS.md), G8 to G13. CLAUDE.md.
- **The design, which wins:** TECHNICAL_DESIGN.md, section 8, the rows "Retry missed across a course", "Bundle home" (the finished course, the overall card's actions), "Retry missed", "Results (after Submit)", "The exam sitting", "Unlocking (`level`)", "Replay"; section 4 ("Plan and Attempt", "A bundle's files"); section 7 (foundation 2, page storage; "Bundles, as built in 1.4"); QUIZ_SYNTAX.md, section 11. The boards **BundleHome3** (the finished course's cards and squares) and the results card on the Design canvas (docs/mockup/).
- Step 9 and 10's reviews on the bundle page ([archive/STEP9.md](STEP9.md), [archive/STEP10.md](STEP10.md)): what a paper's result is (step 10, G12), the overall card (10b).
- Code: `src/page/bundle/` (`store.ts`, `Finished.tsx`, `Home.tsx`, `logic.ts`, `register.ts`, `info.ts`), `src/page/seam.ts`, `src/page/store.ts`, `saved.ts`, `results.ts`, `ResultsCard.tsx`, `App.tsx`, `status.ts`, `src/core/plan/` (how Retry missed picks and draws its plan), `src/core/attempt/`, the catalogs `src/page/catalog-en.ts` and `catalog-vi.ts`; `test/build/page.test.ts` (the runtimes' gzipped budgets), `e2e/bundle.spec.ts`, `e2e/budget.spec.ts`, `examples/course/`.

### Tasks

1. **Which questions (G9, G13):** a pure function in the bundle runtime, from the sitting's state: for each paper in the course's order, its last whole submit in the sitting (as the paper's card shows it), and from it the questions not fully right, as a single paper's Retry missed picks them; an essay or code question graded below full marks is in, one still waiting for a grade is out with its reason. Unit tests for each mode, a paper with a bank draw, a paper with a newer one-part attempt, a paper with nothing missed, essays graded and pending.
2. **The offer (G10):** on the finished course only, the overall card offers **Retry N missed** in every mode, beside the actions it has (under `exam`, Take the sitting again and Download results), only when N > 0; never while a sitting runs.
3. **Picking on the grid (G9):** on the finished course's cards each missed square can be left out and put back: a toggle with its state shown by a mark and in its accessible name, not by colour alone, reachable and operable by keyboard; a square waiting for a grade says why it is not in. The button's count follows. A square still opens that paper's review at that question as now, so the toggle needs its own control (its form is the agent's to propose with screenshots, within the board's look).
4. **The practice (G8, G11):** one attempt held by the bundle runtime, not a paper's: its plan is the chosen questions, paper by paper in the course's order, each answered with its paper's own question components and reducer and graded by its paper's grader, options shuffled again with a fresh seed; a question shows its paper ("Paper 2 · 5"); the papers are its parts. Untimed; the Submit dialog as everywhere. Its results card: "Practice · 9 of 12 right", by paper as parts, with its own Retry missed over its own misses; essays and code show the sample answer and are never graded again. No Download results. Leaving it for the home, Take again or Take the sitting again ends it.
5. **What it never touches (G11):** no paper's attempt, saved state, record or result, the overall card's score, or a `level` lock. It is saved as it goes under the bundle's storage key, beside the sitting's and never in a paper's key (foundation 2), and comes back after a reload. Tests that fail if any of these change across a practice and a reload.
6. **Where the code lives (G12):** in the bundle runtime; any seam the page runtime needs is small and named in the report with its size. A single-quiz page is byte-identical except its runtime and CSP hash (step 10, G8, G9, checked by script), and the bundle runtime stays under 32 KB gzipped: if it does not fit, stop and report the sizes; the budget is not raised without the owner.
7. **Both languages:** every new text in both catalogs (`vi` checked by `e2e/vi-scan`'s rules).
8. **Tests and screenshots:** Playwright in both browsers over `examples/course/` in `free`, `level` and `exam`: finish the course, leave a square out, start the practice, answer, reload, submit, check its card and that the overall card and every paper's card are as before; the keyboard path through the toggles. Screenshots (`FULLMARK_SCREENS=1`, `e2e/screens-11c.spec.ts`) in `docs/screens/11c/`: the finished course with the offer and a square left out, the practice, its results card; wide and phone, light and dark, `en` and `vi` for the first.

### Done when

- `npm run build`, then `npm run check` through `flock ~/.cache/fullmark-check.lock`, passes in both browsers; counts, times and budgets reported, the bundle runtime's gzipped size before and after.
- `fullmark-win` (the whole `npm test`) passes, the skips the baseline's.
- Goldens: the bundle pages change only in the bundle runtime and their CSP hash, single-quiz pages only by the seam if there is one, each listed and checked by script.
- A few commits, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task; the toggle's form and why; the seam and its size; the goldens; the counts, times, budgets and sizes, here and on Windows; the screenshots; anything done differently and why; any new gap from G20 with a recommendation.

### Review (2026-12-01)

**In `main`:** `39773f68`, `9b56df81`, `d8eb3678`, `6748b3f2`, a fast-forward (the agent reset its worktree to `main` first, as told).

**The check** (the planner's, `flock … npm run check`, nothing else running): typecheck, Biome, knip clean; startup 5 passed; Vitest 188 files, 4486 passed, 3 skipped; budgets 6 passed (300 questions 648 ms in Firefox, the slowest; the large course 404 ms); Playwright **1005** passed in both browsers, none skipped; **7 min 58 s**, against 7 min 38 s at the end of step 10: within the spread, the ten new Playwright tests included. **Windows** (`fullmark-win`, the whole `npm test`): 4482 passed, 7 skipped (the baseline's), 0 failed, 462 s.

**Sizes (gzipped):** bundle runtime en 23,380 → 24,979 B, vi 25,898 B (limit 32,768); page runtime en 61,911 → 62,382 B, vi 62,746 → 63,227 B (limit 65,536: G20); `bundle.css` 1,788 → 1,937 B.

**Goldens, checked by script** against `main`: 54 changed, none new. 48 are byte-identical once scripts, `sha256-` hashes and byte counts are set aside (every single-quiz page, the `--json` and `--log` sizes). The four bundle pages (`bundle/build-free`, `build-exam-json`, `build-output`, `log-build`) differ besides in their style block, by one insertion of 659 characters (the `.fm-pick*` rules), the rest identical; `test/golden-fn/build-watch-log.txt` by a page's byte count; `library/publish-sync-git` by a commit hash that follows the page bytes.

**Read:** the seam (`seam.ts`'s `Own` and `practice`; `store.ts`'s `make`, `begin`, `key`, `gradeOf`, `replan`, `practise`), and every loop over `quizzes`: the export (`sittingFor`), Submit all and the sitting's checks skip the practice (its plan is a retry, never a sitting attempt), the overall card reads only the papers. A single quiz's Retry missed goes through the same `begin` and `replan`, with the plan it had.

**Seen in the screenshots** (`docs/screens/11c/`, 36): the offer "Retry 14 missed" on the overall card; a toggle under each missed square, ticked while in, an empty box with the square dimmed and dashed once left out; the practice's cards "Paper 1 · 5"; its card "Practice · 0 of 15 right". Not tried in a browser by hand: the Playwright tests drive it in three modes and both browsers, with axe in light and dark.

**Done differently,** accepted: the toggle needed CSS, so the bundle pages change in their style block too, not only in the runtime and its hash (single-quiz pages' style is unchanged); the toggle states itself in its accessible name, not `aria-pressed`; on the practice the map's parts are the papers' sections (so passages show) and the card's parts are the papers; neither Retry N missed nor the practice's own Retry missed asks to confirm (nothing kept is replaced); under `exam` the card reads Retry N missed (primary), Download results, Take the sitting again. G20 to G23 above.

## Slice 11d: the docs, the leftovers, and 1.6.0

**Briefed on 2026-12-01** and approved by the owner the same day, from G22 and what the reviews of 11a to 11c left, with the design as it now stands. Built on **Sonnet**, in its own worktree on a branch built on `main` (11a to 11c are in it). The last slice of step 11: it ends in `1.6.0`, shipped by the planner after the review, on the owner's yes.

### Read first

- This plan: Goal, Rules, and the reviews of 11a, 11b and 11c; [STEP11-GAPS.md](STEP11-GAPS.md). CLAUDE.md.
- **The design, which wins:** COMMANDS.md, Common options (`--log`, `--background`, `--open` / `--no-open`), `quiz serve` ("In the background"), `quiz build`, `quiz bundle build`, `quiz library publish`; TECHNICAL_DESIGN.md, section 8, the row "Retry missed across a course" and "Bundle home" (a name too long for its place).
- Code and docs: `guide/GUIDE.md` (and its example tests), `AGENTS.md` (what `quiz agent-guide` prints), `skill/SKILL.md`, `README.md`; `src/cli/background.ts`, `src/cli/paths.ts` (`readFailure`), `src/cli/commands/serve.ts`, `review.ts`, `grade.ts`; `src/page/ResultsCard.tsx` and `src/page/bundle/practice.ts` (the practice's by-part rows); step 10's 10e (the version bump, [archive/STEP10.md](STEP10.md)).

### Tasks

1. **G22:** on the practice's results card each paper's name in the by-part rows is one line, cut with an ellipsis, the whole name in its accessible name and a tooltip, as on the course home. A Playwright check (a long name, wide and phone) and the screenshots `docs/screens/11d/{wide,phone}-{light,dark}-practice-card.png` (`FULLMARK_SCREENS=1`).
2. **`--no-open`** (COMMANDS.md, Common options): `serve`, `review` and `grade` (with `--web`) take it too, as the other one-shot servers do; where nothing opens without `--open` it changes nothing. Help goldens by their new line.
3. **The background parent's failures in plain words** (11b's review): when it cannot make the log's folder or start the copy, the message uses `readFailure` (COMMANDS.md, "Paths in output"), not the system's message; a unit test failing first for each.
4. **The guide:** `guide/GUIDE.md` says, where it shows building and serving, that `--log FILE` keeps the `--json` lines in a UTF-8 file (the way to keep a build's record in PowerShell), and that `--background` gives the prompt back with the URL and the log (for PowerShell, where `&` does not); and, where it shows a course, that the finished course offers Retry N missed across every paper as untimed practice that never changes a result. The guide's example tests still pass. `AGENTS.md` says the same where it names these commands, with the line an agent needs: completion of a `--background` run is the results file appearing (and for the library's commands, `quiz library info NAME`).
5. **The skill:** `skill/SKILL.md` gains one line each for `--log`, `--background` and Retry missed across a course.
6. **The version** `1.6.0` in every place `1.5.0` is (`package.json`, `package-lock.json`, `README.md`, `test/cli.test.ts`, and any other a search finds), and README's status paragraph saying step 11 (`--log`, `--background`, Retry missed across a course) is done in 1.6.0, with one line that `--background` was tested on Windows on a VM and in CI's `windows-latest` job once the owner has pushed; then `npm run golden:update`, each changed golden shown by script to differ only in the version (pages: in the version, and in the runtime and its hash only where tasks 1 to 3 change them).
7. **Windows (G15):** `fullmark-win`, the whole `npm test`.

### Done when

- `npm run build`, then `npm run check` through `flock ~/.cache/fullmark-check.lock`, passes in both browsers; counts, times and budgets reported.
- `fullmark-win` passes, the skips the baseline's.
- Goldens: the help goldens by their `--no-open` lines, the version, and the practice's card where task 1 touches it; each listed and checked by script.
- A few commits, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task; the goldens; the counts, times and budgets, here and on Windows; the screenshots; anything done differently and why; any new gap from G24 with a recommendation.

### Review (2026-12-01)

**In `main`:** `af188604`, `ecf751fa`, `eb365df6`, `3f4bbac9`, `745b4e97`, `679bafd9` (the agent's), then `a9a4ce44` (the review's fix); a fast-forward (the agent reset its worktree to `main` first).

**The check** (the planner's, `flock … npm run check`, nothing else running), as the agent left it: Vitest 4498 passed, 3 skipped; Playwright 1009 passed in both browsers; 8 min 03 s. After the review's fix: Vitest 4498 passed, 3 skipped; budgets 6 passed; Playwright 1009 passed in both browsers, none skipped; **8 min 01 s**, against 7 min 38 s at the end of step 10 (step 11 added 14 Playwright tests, 995 to 1009). **Windows** (`fullmark-win`, the whole `npm test`, after the fix): 4494 passed, 7 skipped (the baseline's), 0 failed, 463 s.

**Read:** the guide (section 11), `AGENTS.md` (section 5), `skill/SKILL.md` and README say what COMMANDS.md and TECHNICAL_DESIGN.md say about `--log`, `--background` (completion is the results file appearing; for the library's commands `quiz library info NAME`) and Retry missed across a course; README's status gives step 11 in 1.6.0 and the Windows line.

**Found in review, fixed** (`a9a4ce44`, its test failing first): on a wide screen the practice card's by-part names were cut to "Paper …", all three alike (`docs/screens/11d/` as the agent left them): the row's bar (140 px) and points (110 px) left the name about 70 px. On the practice card, on a wide screen only, the bar is 72 px and the points 64 px (a phone keeps its own columns); the names now read "Paper 1 · Waves and si…". The Playwright test of G22 checks that each name shows at least "Paper N · " and a word. The four bundle pages' goldens change in their style block by that rule, checked by script (the rest identical but for hashes and sizes); the screenshots are taken again.

**Goldens** (the agent's, checked by its script and by the planner's on 11c's pattern): `top/version` by the version; 46 pages and `--json` outputs identical once scripts, hashes, sizes and a commit hash are set aside; the four bundle pages besides by one insertion in their style block (the practice card's rules); `top/help-grade`, `serve/help`, `review/help` by their `--no-open` line; `guide/*` (5) and `agent-guide/*` (2) by the new paragraphs only; `test/golden-fn/build-watch-log.txt` by a page's byte count; new: `serve/no-open-bad-port`, `review/no-open-bad-port`, `grade/web-no-open-bad-port`.

**Done differently,** accepted: the practice card's rules are in `bundle.css`, so a single-quiz page's style block is unchanged; the page runtime grows about 77 B (the card's `data-practice` and each name's `title`); `grade --no-open` without `--web` is accepted silently, as `--open` is there.

### After the review: shipping 1.6.0 (the planner, on the owner's yes)

As 1.5.0 was: `main` at the reviewed branch; the owner tries `quiz serve … --background` once in PowerShell on the VM (G7), over RDP; an annotated tag `v1.6.0`; a fresh `npm run build`, packed to `~/fullmark-dist/fullmark-1.6.0.tgz` and installed with `npm install -g --prefix ~/.local`; smoke test: `quiz --version` gives `fullmark 1.6.0`, `quiz build … --log` writes its file, `quiz serve … --background --json` returns and its copy serves, and a finished course in `examples/course/` offers Retry N missed. Then step 11 is closed and archived.

**The owner's word (2026-12-01):** ship `1.6.0` without the PowerShell try of G7. `--background` on Windows rests on the VM's runs (`background.test.ts` and the whole `npm test` through `fullmark-win`) and on CI's `windows-latest` job once the owner pushes; nobody has tried it by hand in PowerShell.
