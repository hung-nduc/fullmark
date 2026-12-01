# Step 11: three features (1.6)

## Handoff (2026-12-01): start here

A new session picks up from this section alone; it needs no earlier chat.

> **Resumed on 2026-12-01.** The owner decided G1 to G15 as recommended (G7 as revised for the Windows VM, G15 new); they are in [STEP11-GAPS.md](STEP11-GAPS.md) and written into the design: COMMANDS.md (Common options, `--log` and `--background`; `quiz build`'s build file; `quiz bundle build`; `quiz serve`, "In the background"; `quiz library publish`), TECHNICAL_DESIGN.md (section 4, "A bundle's files"; section 8, "Bundle home" and the new row "Retry missed across a course"), and the two proposals' status lines. Writing them down raised **G16 and G17**, open below. **11a and 11b are briefed** below, each assuming G16 and G17 go as recommended; neither is handed to an agent until the owner has decided them and approved the briefs.

### How the work runs

As in step 10 ([archive/STEP10.md](archive/STEP10.md), Handoff): the planner writes a slice's full brief here, commits it, and hands it to **one implementing agent** once the owner approves it. The agent implements and commits (never pushes) and reports. The planner reviews, running the check and trying the work by hand (and on Windows with `fullmark-win`, G15), and brings every gap to the owner with a recommendation; the owner decides, and the decisions go into `docs/design/` as plain statements. Commit after every round. Gaps are numbered from **G1**; decided ones move to `STEP11-GAPS.md`.

**Where the work is:** the Linux server, `/home/ibmelab/fullmark`. Work happens on a branch built on `main` and is brought into `main` after the review (rebased when `main` has moved, the rebased commits named here). **Windows:** the VM `win11-dev`, driven by `fullmark-win` (G15, "Rules for every slice").

### Where it stands

| Slice | State | Commits |
|---|---|---|
| plan | drafted (2026-11-24); halted, then resumed (2026-12-01); **G1 to G15 decided** and written into the design; **G16, G17 open** | this file, STEP11-GAPS.md |
| 11a | **briefed (2026-12-01)**, waiting for G17 and the owner's approval | |
| 11b | **briefed (2026-12-01)**, waiting for G16 and the owner's approval | |
| 11c | outlined; its design is written (G8 to G13); briefed after 11a and 11b are reviewed | |
| 11d | outlined | |

### Next

1. **The owner:** decide G16 and G17, and approve the briefs of 11a and 11b. Still with the owner from step 10: pushing `main` and the tags `v1.1.0` to `v1.5.0`.
2. **Then:** write G16 and G17 into COMMANDS.md, and hand 11a and 11b to one agent each, side by side, in their own worktrees (never with their checks at the same time, nor with a `fullmark-win` run at the same time: the VM has one checkout and `fullmark-win` takes a lock).
3. **After their reviews:** brief 11c (Opus), then 11d.

## Goal

1.6.0 adds three features the owner ordered after 1.5, and changes nothing else a learner sees:

- **`--log FILE`:** the `--json` lines, appended to a file, `--watch` included ([proposals/build-log.md](../design/proposals/build-log.md), idea 1).
- **`--background` for the one-shot server:** the prompt comes back at once, mostly for PowerShell ([proposals/background-serve.md](../design/proposals/background-serve.md)).
- **Retry missed across a course:** one practice run of the missed questions from every paper of a finished course, picked on the finished course's grid (step 9, G18; [proposals/multi-quiz-bundle.md](../design/proposals/multi-quiz-bundle.md)).

**Not in 1.6** (later, in no order yet): the paper record and `quiz verify` (build-log.md, idea 2); printing a bundle; the IELTS-style exam; bundles in the library; `bundle serve` and `bundle replay`; Markdown export; Vietnamese typo rules; self-hosting; the refactors 10a named and did not do (step 10, 10a's review).

**Done when:**
- Every golden is byte-identical except where a feature changes it, each listed and explained; a page changes only in its runtime and CSP hash (and the version), checked by script.
- `npm run check` passes on this server in both browsers, nothing skipped, and takes no longer than at the end of step 10 (7 min 38 s) by more than its usual spread.
- `--log` writes what `--json` prints; `--background` returns at once and the copy serves to a submit; a finished course offers Retry missed across it, and the practice never changes a paper's result or the overall score.
- `1.6.0` is installed.

## Rules for every slice

Step 10's rules hold ([archive/STEP10.md](archive/STEP10.md), "Rules for every slice", extending step 9's and earlier). In particular:

- **Goldens are the contract.** New behaviour gets new goldens; an existing golden changes only by what the feature changes, each listed and explained, pages compared with `main` with scripts and hashes set aside (step 10, G8 and G9).
- **A command loads only what it uses.** `--log` adds nothing to a command run without it; `--background` loads the spawning code only when given; `check` never loads `src/serve/` (`test/cli-graph.test.ts`, the startup budget).
- **Shared pages carry no server code** (TECHNICAL_DESIGN.md, foundation 9).
- **No real network or real timers in unit tests;** the clock, the spawn and the file system are injected. A test run keeps its temporary folders under its own folder and fails if one escapes (step 10, 10b).
- **A test for a fix fails first;** no test removed or loosened.
- **Windows (G15).** A slice that touches paths, spawning, signals, `--open`, shell completion, config locations or console output runs `fullmark-win` on its branch (the whole `npm test`, or the files it names) and its report gives the result; the review runs it again. `fullmark-win` is in `~/.local/bin`, outside the repository: it starts the VM `win11-dev` when needed, pushes `HEAD` and uncommitted tracked changes, and runs `npm test`, chosen Vitest files, or `--cli` and a command. The baseline at 1.5.0 is 4397 passed, 7 skipped (bash, zsh, fish and the TUI's pty), 0 failed, about 8.5 minutes. Playwright does not run there. What needs a person at the screen (Tab in Windows Terminal, Ctrl+C, `--open` starting Edge, `npm install -g` of the tarball) is the owner's, over RDP.
- **The test runners' folders (G14).** Each run's folder is `fm-run-<pid>-…`; a run removes the `fm-run-*` folders whose process is gone before it starts (11a).

## Gaps

G1 to G15 are decided ([STEP11-GAPS.md](STEP11-GAPS.md)). Open, each with a recommendation:

**G16. A `--background` copy that fails before it listens.** The copy can stop before its `listening` line: check errors in the quiz (exit `1`), a busy `--port`, an unreadable file, a library lock (exit `2`). The design says what the parent prints once the copy listens, and nothing about this. **Recommendation:** the parent waits, with no time limit of its own, until the copy prints its `listening` line or exits; if it exits first, the parent prints what the copy printed (stdout to stdout, stderr to stderr, so `--json` still gives the copy's one line such as `{"status": "failed", …}`) and exits with the copy's code; the log stays in place. Written into COMMANDS.md, `quiz serve`, "In the background". (11b)

**G17. `--log` on `library publish NAME --on | --off`.** G1 named `library publish`, which has two forms; only the sync writes pages. **Recommendation:** `--log` with the sync form only; with `--on` or `--off` it exits `2`, as the sync's other options do there. Written into COMMANDS.md, `quiz library publish`. (11a)

## Slices (outline)

| Slice | Content | Model | Needs |
|---|---|---|---|
| **11a** | `--log FILE` (G1 to G4, G17); G14 | Sonnet | G1 to G4, G14, G17 |
| **11b** | `--background` (G5 to G7, G16) | Sonnet | G5 to G7, G16 |
| **11c** | Retry missed across a course (G8 to G13): the plan, the page, the grid's picking, screenshots | Opus | G8 to G13, written into TECHNICAL_DESIGN.md |
| **11d** | The guide, AGENTS.md and the skill for the three features; `1.6.0`; ship | Sonnet | 11a to 11c reviewed |

11a and 11b touch different files (11a the build commands and the test runners' setup; 11b `src/serve/` and the one-shot commands) and are built side by side, never with their checks at the same time. 11c touches the page runtime, the store and `src/page/bundle/`, and is built after them, alone.

## Slice 11a: `--log FILE`, and the runs' temporary folders

**Briefed on 2026-12-01**, from G1 to G4, G14 and G17 (as recommended, until the owner decides it), written into COMMANDS.md. Built on **Sonnet**, in its own worktree on a branch built on `main`, **beside 11b**, which touches other files. Not shipped on its own.

### Read first

- This plan: Goal, Rules, G17; [STEP11-GAPS.md](STEP11-GAPS.md), G1 to G4 and G14. CLAUDE.md.
- **The design, which wins:** COMMANDS.md, Common options (`--log FILE`, `--json`), `quiz build` (`--json`, `--watch`, `--serve`, several files, the build file's "Not allowed"), `quiz bundle build`, `quiz library publish`; [proposals/build-log.md](../design/proposals/build-log.md), idea 1.
- Code: `src/cli/commands/build.ts`, `bundle.ts` and `library.ts` (where `build`, `bundle build` and `library publish` register their options), `src/cli/build.ts`, `build-watch.ts`, `build-file.ts`, `bundle-build.ts`, `library-publish.ts`, `src/cli/atomic.ts`, `src/cli/time.ts`; `test/cli-graph.test.ts` and the startup tests; `test/helpers/tmp-scope.ts`, `test/tmp-scope.test.ts`, `test/global-setup.ts`, `e2e/global-setup.ts`; the `test/golden/build/` goldens and the help and completion goldens.

### Tasks

1. **The flag** `--log FILE` on `build` (with `--watch`, `--serve` and `--build-file`), `bundle build`, and the sync form of `library publish`; any other command refuses it as an unknown option (exit `2`), and `library publish NAME --on | --off` refuses it as it refuses the sync's other options (G17). Each command's `--help` lists it; Tab completion offers it, completing a file name.
2. **The writer**, one small module (`src/cli/log-file.ts`) loaded only when `--log` is given, so a command without it loads nothing new (`cli-graph.test.ts` says so, and the startup budget holds). Before any build it checks that the file's folder exists (else exit `2`, with `--json` as `{"status": "error", "message"}`); it opens the file for appending (created when missing) and writes, for every line the command's `--json` would print, the same object with `"time"` first: the local time with its offset (`2026-11-24T22:21:05+07:00`), from an injected clock. UTF-8, LF, no BOM, on every system. Under `--watch` that is every line: `listening` with `--serve`, one per rebuild, `stopped` on Ctrl+C. With several files and with a build file, one per file and then the summary. `--json` and `--log` together write both; without `--json`, stdout and stderr are what they are today.
3. **The build file** refuses a `log` key with `BUILD:line`, as it refuses the other keys about one run (G3).
4. **The runs' folders (G14),** in its own commit: `scopeTemp` names the run's folder `fm-run-<pid>-…`; before it makes its own, it removes every `fm-run-*` folder whose process is gone (one named in the old form, with no pid, counts as gone), and lists on stderr, without removing them, the `fm-*` folders older than a day. The check for whether a process is alive and the clock are injected in `test/tmp-scope.test.ts`.
5. **Tests:** unit tests of the writer with the clock and the file system injected (a new file, appending to one, no BOM, LF on every system, a missing folder, `--json` and `--log` together); goldens under `test/golden/build/log-*` for `build` (one file, several, a build file, a failed build), `bundle build`, and `build --watch` (two rebuilds, one failing, then Ctrl+C) with the time pinned; `library publish` with `--log`, and refused with `--on`; the build file's `log` key refused.
6. **Windows (G15):** run `fullmark-win` on the branch with the writer's tests and the `log-*` goldens, then the whole `npm test`; report both.

### Done when

- `npm run build`, then `npm run check` as one command, nothing else running (not beside 11b's check or a `fullmark-win` run), passes in both browsers; counts, times and budgets reported.
- `fullmark-win` passes, nothing failed, the skips the baseline's.
- Goldens: only new ones, and the help and completion goldens by their new lines; each listed.
- A few commits, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task; the goldens; the counts, times and budgets, here and on Windows; anything done differently and why; any new gap from G18 with a recommendation.

## Slice 11b: `--background` for the one-shot server

**Briefed on 2026-12-01**, from G5 to G7 and G16 (as recommended, until the owner decides it), written into COMMANDS.md. Built on **Sonnet**, in its own worktree on a branch built on `main`, **beside 11a**. Not shipped on its own.

### Read first

- This plan: Goal, Rules (Windows), G16; [STEP11-GAPS.md](STEP11-GAPS.md), G5 to G7 and G15. CLAUDE.md.
- **The design, which wins:** COMMANDS.md, Common options (`--background`, `--json`, `--open`, `--timeout`), `quiz serve` (its `--json` lines, "In the background", "One submit, and only a valid one"), and each one-shot command: `quiz review`, `quiz brief` (`--web`), `quiz grade` (`--web`), `quiz library take`, `quiz library review`, `quiz library grade` (`--web`); TECHNICAL_DESIGN.md, section 7 (foundation 9, "Seams for later features"); [proposals/background-serve.md](../design/proposals/background-serve.md).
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

- `npm run build`, then `npm run check` as one command, nothing else running (not beside 11a's check or a `fullmark-win` run), passes in both browsers; counts, times and budgets reported.
- `fullmark-win` passes, nothing failed, the skips the baseline's, `background.test.ts` run and passed.
- Goldens: only new ones, and the help and completion goldens by their new lines; each listed.
- A few commits, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task; the goldens; the counts, times and budgets, here and on Windows; how the parent reads the copy's line and finds the results path; anything done differently and why; any new gap from G18 with a recommendation.
