# Step 11: three features (1.6)

## Handoff (2026-11-24): start here

A new session picks up from this section alone; it needs no earlier chat.

> **Development is halted (2026-11-24), on the owner's word.** 1.5.0 is shipped and installed; nothing of step 11 is built or briefed. **G1 to G14 are still open:** the owner has read them and leans to keeping the recommendations, but has not decided them. When work resumes, the first thing is to remind the owner of G1 to G14 and ask for their decisions, before any brief. **Windows:** the owner will set up a Windows VM for testing in a Windows environment later; G7 (how `--background` is tested on Windows) should be decided with that VM in mind, and it can also serve the PowerShell completion tests, which this server skips.

### How the work runs

As in step 10 ([archive/STEP10.md](archive/STEP10.md), Handoff): the planner writes a slice's full brief here, commits it, and hands it to **one implementing agent** once the owner approves it. The agent implements and commits (never pushes) and reports. The planner reviews, running the check and trying the work by hand, and brings every gap to the owner with a recommendation; the owner decides, and the decisions go into `docs/design/` as plain statements. Commit after every round. Gaps are numbered from **G1**; decided ones move to `STEP11-GAPS.md`.

**Where the work is:** the Linux server, `/home/ibmelab/fullmark`. Work happens on a branch built on `main` and is brought into `main` after the review (rebased when `main` has moved, the rebased commits named here).

### Where it stands

| Slice | State | Commits |
|---|---|---|
| plan | **drafted (2026-11-24)** after 1.5.0 shipped, from the owner's order for 1.6.0 (step 10, "After 1.5"); G1 to G14 open, to be put to the owner again when work resumes; **halted (2026-11-24)** | this file |
| 11a to 11d | outlined; each briefed once its gaps are decided | |

### Next

1. **Step 10 is done:** 1.5.0 shipped (tag `v1.5.0`) and step 10 archived on 2026-11-24 ([archive/STEP10.md](archive/STEP10.md)). Still with the owner: pushing `main` and the tags `v1.1.0` to `v1.5.0`.
2. **Halted; when work resumes, remind the owner of G1 to G14** (below) and ask for their decisions. G1 to G7 open 11a and 11b, which can be briefed at once; G8 to G13 open 11c; G14 is the check. The owner plans a Windows VM for testing (see the note above).
3. **Then:** brief 11a and 11b (side by side), and 11c once its gaps are written into the design.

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

## Gaps

Each with a recommendation; the owner decides. The design is silent or the proposal leaves it open in each.

### `--log FILE` (11a)

**G1. Which commands take `--log`.** The proposal names `build` and `build --watch`. Every command with `--json` could take it. **Recommendation:** the commands that write pages and may run long or often: `build` (with `--watch`, `--serve`, a build file), `bundle build`, `library publish`; not `check` and the reading commands, whose `--json` goes to a script that already captures stdout. One flag in the shared options, accepted only by these.

**G2. What a line of the log is.** **Recommendation:** exactly the line `--json` prints, with one key added first, `"time"`, the local time with its offset (`2026-11-24T22:21:05+07:00`); UTF-8, LF, no BOM, on every OS (the reason for the flag: PowerShell's `>` writes UTF-16); appended, the file created when missing; a folder that does not exist is exit `2`, before any build. `--log` and `--json` together write both; stderr stays human with or without it.

**G3. `log =` in a build file.** The proposal suggests it. **Recommendation:** not in 1.6: the flag alone, so a build file stays a list of what to build; it can come later without breaking anything.

**G4. The paper record (`--record`, `quiz verify`).** Idea 2 of the same proposal. **Recommendation:** not in 1.6 (the owner ordered `--log` only); the proposal keeps it.

### `--background` (11b)

**G5. Which commands take `--background`.** **Recommendation:** every one-shot server, as the proposal says: `serve`, `review`, `brief --web`, `grade --web`, `library take`, `library review`, `library grade --web`; refused with exit `2` beside `--watch` (a long-running server, not one-shot); the browser opens as it would in the foreground, unless `--no-open`.

**G6. Where the copy's log goes, and when it is removed.** **Recommendation:** `<tmpdir>/fullmark/serve-<pid>.log`, its path in the first JSON line (`"log"`); removed by the next `--background` run when older than 7 days and its process gone; nothing else in fullmark writes there.

**G7. How `--background` is tested on Windows.** It is mostly for PowerShell, and this server and CI are Linux only (`.github/workflows/check.yml`: `ubuntu-24.04`). **Recommendation:** unit tests with the spawn injected, and a real test here on Linux (the parent returns, the copy survives the parent's exit, a submit writes the results); a `windows-latest` CI job running that one test file, added in 11b (it runs when the owner pushes); and the owner tries it once in PowerShell before 1.6.0 is tagged. Until the CI job has passed once, 1.6.0's notes say Windows is tried by hand only.

### Retry missed across a course (11c)

**G8. What the practice is.** Today an attempt belongs to one quiz (`plan.source: "retry"`, TECHNICAL_DESIGN.md section 4 and "Retry missed"). **Recommendation:** one practice attempt over the course, held by the bundle runtime: its plan is the missed questions of each paper in the course's order, each question keeping its paper (numbered "Paper 2 · 5"), answered and graded by each paper's own reducer and grader; no paper's attempt, record or result is touched. One clock-free page, the parts being the papers.

**G9. Which questions, and how they are picked.** **Recommendation:** from each paper's last whole submit in the sitting (step 10, G12), the questions not fully right (wrong, partly right, unanswered), as a single paper's Retry missed picks them; all of them by default; on the finished course's grid a square can be left out (a toggle, its state shown, not by colour alone), and the count is shown on the button: "Retry 12 missed".

**G10. When it is offered.** **Recommendation:** on the finished course only (every paper submitted under `free` and `level`; after Submit all under `exam`), in the overall card's actions, and only when at least one question was missed; never while a sitting runs.

**G11. What it leaves behind.** **Recommendation:** the practice is untimed and shows its own results card ("Practice · 9 of 12 right"), with its own Retry missed; it is saved as it goes (it survives a reload) under the bundle's storage, and ends when the learner leaves it to the home or starts a new sitting (Take again, Take the sitting again). It exports nothing, and `quiz grade` and `bundle grade` never see it.

**G12. Where its code lives.** **Recommendation:** in the bundle runtime (now 23.3 KB of 32 KB gzipped, step 10), with any seam the page runtime needs kept small; the single-quiz page unchanged apart from that seam. If it does not fit under 32 KB, the planner brings the sizes to the owner before raising the budget.

**G13. Essay and code questions in the practice.** They have no automatic grade. **Recommendation:** included when missed (a graded essay or code question below full marks, from the paper's grades), shown with the sample answer after the practice's submit, never graded again; ungraded ones are left out, and the grid says why on their squares.

### The check

**G14. Temporary folders left by a stopped run.** 10b's guard fails a run that leaves an `fm-*` folder, but a run stopped halfway leaves its own `fm-run-*` folder, and 10e's partial runs left 88 folders outside any scope. **Recommendation:** the run's folder is named with its process id (`fm-run-<pid>-…`); at the start of each run, every `fm-run-*` folder whose process is gone is removed, and `fm-*` folders older than a day are listed on stderr (not removed: they may be another tool's). Done in 11a, its own commit.

## Slices (outline)

| Slice | Content | Model | Needs |
|---|---|---|---|
| **11a** | `--log FILE` (G1 to G4); G14 | Sonnet | G1 to G4, G14 |
| **11b** | `--background` (G5 to G7) | Sonnet | G5 to G7 |
| **11c** | Retry missed across a course (G8 to G13): the plan, the page, the grid's picking, screenshots | Opus | G8 to G13, written into TECHNICAL_DESIGN.md |
| **11d** | The guide, AGENTS.md and the skill for the three features; `1.6.0`; ship | Sonnet | 11a to 11c reviewed |

11a and 11b touch different files (11a the build commands and the test runners' setup; 11b `src/serve/` and the one-shot commands) and are built side by side, never with their checks at the same time. 11c touches the page runtime, the store and `src/page/bundle/`, and is built after them, alone.
