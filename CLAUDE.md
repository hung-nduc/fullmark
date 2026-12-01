# fullmark: notes for Claude

fullmark 1.0 is a TypeScript rewrite: Markdown quizzes in, one offline HTML page out. Development happens on `main`, which became 1.0 on 2026-11-20 (step 7, G8); the Python prototype (0.x) is at the tag `v0.10.2` here and lives on in its own repository, `fullmark-py`.

## Start here

1. Read the **Handoff** at the top of the current step's plan. Step 11 (1.6.0) is done and archived, and step 12 is not planned yet: start from the note at the top of [docs/plans/archive/STEP11.md](docs/plans/archive/STEP11.md), which says what comes next. A session needs nothing else to pick up.
2. The design docs in `docs/design/` say what 1.0 is; the plans say how it is built. Where they disagree, the design docs win. [docs/README.md](docs/README.md) maps them.

## How the work runs

- **Slices, briefs, reviews.** Each step is cut into slices. The planner writes a slice's full brief in the plan, the owner approves it, and one implementing agent builds it from the brief alone. The planner then reviews it, running the tests and trying it by hand, and brings every gap to the owner with a recommendation. The owner decides, the decision goes into `docs/design/` as plain statements, with no "(owner, date)" marker (the plan and git record who decided what, and when), and it becomes the next brief's first tasks.
- **Never decide a gap yourself.** If the design leaves something open, write it as a numbered gap (`G38`, …) in the plan's "Gaps" list, with a recommendation, and ask. Once decided, it moves to the step's gaps file (`docs/plans/archive/STEP11-GAPS.md` for step 11; the next step's beside its plan). Each step numbers its gaps from G1; outside its plan a gap is cited with its step ("step 4, G3"). A choice made while implementing is reported under "done differently" in the review, never left silent.
- **Record as you go.** Update the Handoff's status table after every round, write each slice's review at the end of its section, and commit after each round.

## Rules

The full list is under "Rules for every slice" in the plan (and [docs/plans/archive/STEP3.md](docs/plans/archive/STEP3.md)'s, which it extends). The ones most often broken:

- **Goldens are the contract.** Expected outputs are in `test/golden/`; `npm run golden:update` rewrites them. Never regenerate or revert a golden to hide a difference. Explain and count every one that changes.
- **A failure is environmental only when its cause is shown.**
- **Never run a second Vitest beside a running one** in the same checkout: the global setup runs `npm run build`, which cleans `dist/` under the running suite.
- **No real network or real timers in unit tests:** the server binds 127.0.0.1 on port 0, and the clock, the timeout and the file watcher are injected.
- **A command loads only what it uses.** `check` must never load `src/serve/`, and `@clack/prompts` loads only for `brief --tui`. `test/cli-graph.test.ts` and the startup tests guard this.
- **Shared pages carry no server code.** A `build` page is byte-identical with and without the server features (TECHNICAL_DESIGN.md, foundation 9).
- **Windows is tested on a VM, not assumed.** `fullmark-win` (in `~/.local/bin`, outside the repository) runs the checkout's `HEAD` and uncommitted tracked changes on the Windows 11 VM `win11-dev`: `fullmark-win` for the whole `npm test`, `fullmark-win test/x.test.ts` for some files, `fullmark-win --cli check FILE` for the CLI. A slice that touches paths, spawning, signals, `--open`, shell completion, config locations or console output runs it, and its review reports the result (step 11, G15). It takes a lock and the VM has one checkout: never run it beside another `fullmark-win`.
- **Commit on `main`.** Work happens on a branch built on `main` (a worktree's branch) and is fast-forwarded into `main` after the review. Nobody pushes from this laptop: it has no GitHub credentials, and the owner pushes.

## Commands

```bash
npm ci
```

```bash
npm run build
```

```bash
npm run check
```

`npm run check` runs the typecheck, Biome, Vitest (the startup tests run alone first) and Playwright. The cloud environment comes with Chromium; Firefox is there only when the environment's setup script installs it (`npx -y playwright@1.64.1 install --with-deps firefox`, with `cdn.playwright.dev` allowed). Check with `ls /opt/pw-browsers`; without Firefox, run `npx playwright test --project=chromium` and say that Firefox was not run. `npm run samples` builds the examples for the owner to try by hand. The CLI is `node dist/cli.js` after a build.
