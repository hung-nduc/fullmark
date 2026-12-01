# Step 11: decided gaps

Each gap as it was put to the owner, with the decision under it. The plan is [STEP11.md](STEP11.md).

### `--log FILE` (11a)

**G1. Which commands take `--log`.** The proposal names `build` and `build --watch`. Every command with `--json` could take it. **Recommendation:** the commands that write pages and may run long or often: `build` (with `--watch`, `--serve`, a build file), `bundle build`, `library publish`; not `check` and the reading commands, whose `--json` goes to a script that already captures stdout. One flag in the shared options, accepted only by these.

**Decided by the owner on 2026-12-01, as recommended.**

**G2. What a line of the log is.** **Recommendation:** exactly the line `--json` prints, with one key added first, `"time"`, the local time with its offset (`2026-11-24T22:21:05+07:00`); UTF-8, LF, no BOM, on every OS (the reason for the flag: PowerShell's `>` writes UTF-16); appended, the file created when missing; a folder that does not exist is exit `2`, before any build. `--log` and `--json` together write both; stderr stays human with or without it.

**Decided by the owner on 2026-12-01, as recommended.**

**G3. `log =` in a build file.** The proposal suggests it. **Recommendation:** not in 1.6: the flag alone, so a build file stays a list of what to build; it can come later without breaking anything.

**Decided by the owner on 2026-12-01, as recommended.**

**G4. The paper record (`--record`, `quiz verify`).** Idea 2 of the same proposal. **Recommendation:** not in 1.6 (the owner ordered `--log` only); the proposal keeps it.

**Decided by the owner on 2026-12-01, as recommended.**

### `--background` (11b)

**G5. Which commands take `--background`.** **Recommendation:** every one-shot server, as the proposal says: `serve`, `review`, `brief --web`, `grade --web`, `library take`, `library review`, `library grade --web`; refused with exit `2` beside `--watch` (a long-running server, not one-shot); the browser opens as it would in the foreground, unless `--no-open`.

**Decided by the owner on 2026-12-01, as recommended.**

**G6. Where the copy's log goes, and when it is removed.** **Recommendation:** `<tmpdir>/fullmark/serve-<pid>.log`, its path in the first JSON line (`"log"`); removed by the next `--background` run when older than 7 days and its process gone; nothing else in fullmark writes there.

**Decided by the owner on 2026-12-01, as recommended.**

**G7. How `--background` is tested on Windows.** It is mostly for PowerShell, and this server and CI are Linux only (`.github/workflows/check.yml`: `ubuntu-24.04`). **Recommendation:** unit tests with the spawn injected, and a real test here on Linux (the parent returns, the copy survives the parent's exit, a submit writes the results); a `windows-latest` CI job running that one test file, added in 11b (it runs when the owner pushes); and the owner tries it once in PowerShell before 1.6.0 is tagged. Until the CI job has passed once, 1.6.0's notes say Windows is tried by hand only.

**Revised on 2026-12-01, before the decision, now that the Windows VM exists (G15):** as above, and in 11b's review the real test also runs on the VM with `fullmark-win`, so 1.6.0's notes say Windows was tested on the VM, not by hand only.

**Decided by the owner on 2026-12-01, as revised.**

### Retry missed across a course (11c)

**G8. What the practice is.** Today an attempt belongs to one quiz (`plan.source: "retry"`, TECHNICAL_DESIGN.md section 4 and "Retry missed"). **Recommendation:** one practice attempt over the course, held by the bundle runtime: its plan is the missed questions of each paper in the course's order, each question keeping its paper (numbered "Paper 2 · 5"), answered and graded by each paper's own reducer and grader; no paper's attempt, record or result is touched. One clock-free page, the parts being the papers.

**Decided by the owner on 2026-12-01, as recommended.**

**G9. Which questions, and how they are picked.** **Recommendation:** from each paper's last whole submit in the sitting (step 10, G12), the questions not fully right (wrong, partly right, unanswered), as a single paper's Retry missed picks them; all of them by default; on the finished course's grid a square can be left out (a toggle, its state shown, not by colour alone), and the count is shown on the button: "Retry 12 missed".

**Decided by the owner on 2026-12-01, as recommended.**

**G10. When it is offered.** **Recommendation:** on the finished course only (every paper submitted under `free` and `level`; after Submit all under `exam`), in the overall card's actions, and only when at least one question was missed; never while a sitting runs.

**Decided by the owner on 2026-12-01, as recommended.**

**G11. What it leaves behind.** **Recommendation:** the practice is untimed and shows its own results card ("Practice · 9 of 12 right"), with its own Retry missed; it is saved as it goes (it survives a reload) under the bundle's storage, and ends when the learner leaves it to the home or starts a new sitting (Take again, Take the sitting again). It exports nothing, and `quiz grade` and `bundle grade` never see it.

**Decided by the owner on 2026-12-01, as recommended.**

**G12. Where its code lives.** **Recommendation:** in the bundle runtime (now 23.3 KB of 32 KB gzipped, step 10), with any seam the page runtime needs kept small; the single-quiz page unchanged apart from that seam. If it does not fit under 32 KB, the planner brings the sizes to the owner before raising the budget.

**Decided by the owner on 2026-12-01, as recommended.**

**G13. Essay and code questions in the practice.** They have no automatic grade. **Recommendation:** included when missed (a graded essay or code question below full marks, from the paper's grades), shown with the sample answer after the practice's submit, never graded again; ungraded ones are left out, and the grid says why on their squares.

**Decided by the owner on 2026-12-01, as recommended.**

### The check

**G14. Temporary folders left by a stopped run.** 10b's guard fails a run that leaves an `fm-*` folder, but a run stopped halfway leaves its own `fm-run-*` folder, and 10e's partial runs left 88 folders outside any scope. **Recommendation:** the run's folder is named with its process id (`fm-run-<pid>-…`); at the start of each run, every `fm-run-*` folder whose process is gone is removed, and `fm-*` folders older than a day are listed on stderr (not removed: they may be another tool's). Done in 11a, its own commit.

**Decided by the owner on 2026-12-01, as recommended.**

### Testing on Windows

**G15. Recording the Windows VM.** Since 2026-11-30 this laptop has a Windows 11 VM, `win11-dev`, and a script, `fullmark-win` (in `~/.local/bin`, outside the repository), that pushes the checkout's `HEAD` and uncommitted tracked changes to it and runs `npm test`, chosen Vitest files, or the CLI there. Its baseline at 1.5.0 (`e4cbc7a2`): 4397 passed, 0 failed, 7 skipped (bash, zsh, fish and the TUI's pty), the PowerShell completion test included; Playwright has never run there. No doc names it. **Recommendation:** write it into CLAUDE.md and this step's Rules: a slice that touches paths, spawning, signals, `--open`, shell completion, config locations or console output runs `fullmark-win` on its branch, and its review reports the Windows result; what needs a person at the screen (Tab in Windows Terminal, Ctrl+C, `--open` starting Edge, `npm install -g` of the tarball) is the owner's, over RDP.

**Decided by the owner on 2026-12-01, as recommended.**

### Raised while writing the decisions down

**G16. A `--background` copy that fails before it listens.** The copy can stop before its `listening` line: check errors in the quiz (exit `1`), a busy `--port`, an unreadable file, a library lock (exit `2`). The design says what the parent prints once the copy listens, and nothing about this. **Recommendation:** the parent waits, with no time limit of its own, until the copy prints its `listening` line or exits; if it exits first, the parent prints what the copy printed (stdout to stdout, stderr to stderr, so `--json` still gives the copy's one line such as `{"status": "failed", …}`) and exits with the copy's code; the log stays in place. Written into COMMANDS.md, `quiz serve`, "In the background". (11b)

**Decided by the owner on 2026-12-01, as recommended.**

**G17. `--log` on `library publish NAME --on | --off`.** G1 named `library publish`, which has two forms; only the sync writes pages. **Recommendation:** `--log` with the sync form only; with `--on` or `--off` it exits `2`, as the sync's other options do there. Written into COMMANDS.md, `quiz library publish`. (11a)

**Decided by the owner on 2026-12-01, as recommended.**

### Raised in 11b's review

**G18. `"results"` for the library's one-shot servers.** `library take`, `library review` and `library grade --web` file what they write in the library under a stamp chosen at the submit, so the parent cannot name the file before it. COMMANDS.md says the parent adds `"results"`. **Recommendation:** leave `"results"` out of the parent's line for those three (as 11b built it), and say so in COMMANDS.md: their completion shows in `quiz library info NAME` (its last attempt) and in the log.

**Decided by the owner on 2026-12-01, as recommended.**

**G19. The copy's two streams in one log.** G16 says a copy that fails first has its stdout replayed on stdout and its stderr on stderr, but the copy writes both into one log file, so the parent cannot tell them apart. **Recommendation:** as 11b built it: a line that is a JSON object goes to stdout, every other line to stderr. That is exact under `--json` (the one case a script reads); without `--json`, human lines the copy printed on stdout come out on stderr. COMMANDS.md says so. The other way, a second file per copy (`serve-<pid>.err`), is exact in both cases at the cost of a second path to report and clean.

**Decided by the owner on 2026-12-01, as recommended.**

### Raised in 11c's review

**G20. The page runtime's headroom.** Most of 11c's code is the store's seam in the page runtime (G12 allowed a small one): it grew 471 B gzipped (en; 481 B vi) and now has **2.3 KB left** under its 64 KB budget, the tighter of the two (the bundle runtime is at 25.9 KB of 32 KB). Part of it is the practice's texts, which sit with the other bundle texts in the page's catalog. **Recommendation:** accept 11c as it is; in a later step (not 1.6), move the `bundle` texts into a catalog only the bundle runtime loads, with the vi scan reading it, to win back the room before the next page feature.

**Decided by the owner on 2026-12-01, as recommended.**

**G21. Leaving the practice for a paper.** The design says the practice ends when the learner leaves it for the home or starts a new sitting; 11c ends it on any way out (Course, Back, a paper's link), and its sidebar has no paper list. **Recommendation:** keep it, and write it into TECHNICAL_DESIGN.md's row: leaving the practice by any way ends it.

**Decided by the owner on 2026-12-01, as recommended.**

**G22. Long paper names on the practice's results card.** The by-part column is narrow, and "Paper 2 · Spectra and the Fourier transform" breaks one word to a line (`docs/screens/11c/wide-light-practice-card.png`). **Recommendation:** the course home's rule: one line, cut with an ellipsis, the whole name in its accessible name and a tooltip; built in 11d.

**Decided by the owner on 2026-12-01, as recommended.**

**G23. The practice's settings, which the design leaves open.** 11c chose: feedback `instant` only when every paper has it, else `end`; a rapid paper's questions shown on the normal page (the practice is one page of every paper); "N of M right" counting only fully right questions, essays and code outside both the count and the score; a numeric answer's comma hint from the first paper's language (grading uses each paper's own). **Recommendation:** keep all four, and write them into TECHNICAL_DESIGN.md's row.

**Decided by the owner on 2026-12-01, as recommended.**
