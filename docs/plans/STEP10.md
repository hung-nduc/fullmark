# Step 10: tidy, fix, and three small features (1.5)

## Handoff (2026-11-24): start here

A new session picks up from this section alone; it needs no earlier chat.

### How the work runs

As in step 9 ([STEP9.md](STEP9.md), Handoff): the planner writes a slice's full brief here, commits it, and hands it to **one implementing agent** once the owner approves it. The agent implements and commits (never pushes) and reports. The planner reviews and brings every gap to the owner with a recommendation; the owner decides, and the decisions go into `docs/design/` as plain statements. Commit after every round. Gaps are numbered from **G1**; decided ones move to `STEP10-GAPS.md`.

**Where the work is:** the Linux server, `/home/ibmelab/fullmark`, as in step 9. Work happens on a branch built on `main` and is fast-forwarded into `main` after the review.

### Where it stands

| Slice | State | Commits |
|---|---|---|
| plan | **drafted (2026-11-24)** while step 9's last slice was being built, from the owner's direction: 1.5.0 is a refactor, bug fixes and the first three small features; the next three are 1.6.0. Gaps G1 to G6 wait for the owner | this file |
| 10a to 10e | outlined; each briefed in turn, after step 9 is closed and 1.4.0 shipped | |

### Next

1. **Step 9 first.** This step starts once 9d is reviewed, 1.4.0 has shipped and step 9 is archived.
2. **Waiting on the owner:** G1 to G6 below, and any bugs they have met using 1.x (they go into 10b).
3. Then the planner briefs 10a.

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

Step 9's rules hold ([STEP9.md](STEP9.md), "Rules for every slice", extending step 8's and earlier). In addition, for the refactor:

- **A refactor changes no output.** Every golden stays byte-identical, every page included; no test is removed or loosened to make a move pass; a test that moves with its code says where it went.
- **One move per commit**, each passing the typecheck and its unit tests, so a review can follow it and a revert takes one move back.

## Gaps

- **G1. How far the refactor goes.** *Recommendation:* four moves, no new behaviour:
  - the bundle state out of `src/page/store.ts` (1,254 lines) into `src/page/bundle/` (the sitting, unlocking, the record, the paper on show), beside the bundle runtime 9d builds;
  - one shared kit for the three browser forms (`brief-form`, `review`, `grade-form`), which each keep their own `main.tsx`, `state.ts`, `keys.ts` and `logic.ts` for the same jobs (the dialog, saving, keys, the layout);
  - `src/grade-form/Form.tsx` (1,665 lines) cut into one file per part of the form;
  - `src/cli/main.ts` (1,079 lines) registering each command from that command's own file.
- **G2. The check's time.** About 7.5 minutes, with 639 Playwright tests skipped by design (tests written for one browser and scheduled in both). *Recommendation:* measure where the time goes first; tag browser-specific tests so Playwright does not schedule what it would skip; no test is removed. The target is the time at the end of step 9 or less.
- **G3. What the bug sweep covers.** *Recommendation:*
  - the docs that are wrong now: `docs/README.md` says a sentence twice and names step 9's modes as `quiz` and `level`; `docs/design/TODO.md` still lists `content.names-control`, which is built;
  - a code review of step 9's code at high effort (the largest new code), each finding brought to the owner;
  - every bug the owner reports;
  - CI on Linux (fish's completion, Playwright) once the owner pushes; it does not hold the release.
- **G4. `quiz bundle grade`.** *Recommendation:* `quiz bundle grade BUNDLE.yaml RESULTS...` takes a sitting file, or the `results-v2` files of one `free` or `level` sitting (the same `bundle.hash` and `bundle.sitting`), grades each paper as `quiz grade` does, and adds one overall line: "Overall 45 of 64 points, 70%", pending points as `quiz grade` shows them. `--json` adds `"overall": {earned, possible, pending, percent}` beside the papers. Files of different sittings or bundles exit `2` and say which. No overall pass mark (step 9, G27). COMMANDS.md gains its section.
- **G5. The styled guide.** COMMANDS.md already says what it does. *Recommendation:* a small renderer of our own over the Markdown parser the CLI already loads (headings, lists, tables, wrapping, code highlighted with the pages' highlighter), loaded only by `guide` and `agent-guide`; `$PAGER`, else `less -R` when found; byte for byte the Markdown when stdout is not a terminal, with `--plain` or with `NO_COLOR`. The Vietnamese guide stays as it is (a note on stderr) until it is written.
- **G6. The filters.** *Recommendation:* the proposal's grammar and fields as written, `--sort` and `--names` included; the proposal moves into COMMANDS.md under `quiz library list` and its status says "adopted for 1.5".

## Slices (outline)

| Slice | Content | Model | Needs |
|---|---|---|---|
| **10a** | The refactor (G1): the four moves, one per commit, every golden byte-identical | Opus | step 9 closed, G1 |
| **10b** | The bug sweep (G3) and the check's time (G2) | Sonnet | 10a reviewed, G2, G3, the owner's bugs |
| **10c** | `quiz bundle grade` (G4), with goldens | Sonnet | 10a reviewed, G4 |
| **10d** | The styled `quiz guide` and `agent-guide` (G5) | Sonnet | 10a reviewed, G5 |
| **10e** | Filters on `quiz library list` (G6); then the guide, the skill and `1.5.0`; ship | Sonnet | 10b to 10d reviewed, G6 |

10c and 10d touch different files and can be built side by side once 10a is in `main`.

## After 1.5: 1.6.0 (the owner's order)

- **Retry missed across a course:** one practice run of the missed questions from every paper of a finished course, on Home 3's grid (step 9, G18). Needs an attempt that spans quizzes.
- **`--log FILE`:** the `--json` lines appended to a file, `--watch` included ([proposals/build-log.md](../design/proposals/build-log.md)).
- **`--background` for the one-shot server** ([proposals/background-serve.md](../design/proposals/background-serve.md)).
