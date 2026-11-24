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
| 10a to 10e | outlined; each briefed in turn; **10a next** | |

### Next

1. **Step 9 is done:** 1.4.0 shipped and step 9 archived on 2026-11-24 ([archive/STEP9.md](archive/STEP9.md)). Carried into 10b from its last review: `quiz grade --help` says `--quiz` may be repeated (step 9, G42); the budget test holds the bundle runtime to 32 KB gzipped per language (step 9, G43); the finished course's overall card leaves no band under its title on a wide screen. Still with the owner: pushing `main` and the tags `v1.1.0` to `v1.4.0`. `docs/README.md`'s doubled sentence and step 9's modes were fixed while archiving step 9, so 10b's docs item is `docs/design/TODO.md` alone.
2. **Waiting on the owner:** any bugs they have met using 1.x (they go into 10b).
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

Step 9's rules hold ([archive/STEP9.md](archive/STEP9.md), "Rules for every slice", extending step 8's and earlier). In addition, for the refactor:

- **A refactor changes no output.** Every golden stays byte-identical, every page included; no test is removed or loosened to make a move pass; a test that moves with its code says where it went.
- **One move per commit**, each passing the typecheck and its unit tests, so a review can follow it and a revert takes one move back.

## Gaps

G1 to G7 are decided ([STEP10-GAPS.md](STEP10-GAPS.md)), all as recommended; G4 to G6 are written into COMMANDS.md (`quiz bundle grade`, `quiz guide`, `quiz library list`) and the library-query proposal says it is adopted. New gaps are added here from G8.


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
