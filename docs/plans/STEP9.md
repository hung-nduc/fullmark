# Step 9: several quizzes in one file (1.4)

## Handoff (2026-11-23): start here

A new session picks up from this section alone; it needs no earlier chat.

### How the work runs

As in step 8 ([archive/STEP8.md](archive/STEP8.md), Handoff): the planner writes a slice's full brief here, commits it, and hands it to **one implementing agent** once the owner approves it. Which model builds each slice is G16. The agent implements and commits (never pushes) and reports. The planner reviews and brings every gap to the owner with a recommendation; the owner decides, and the decisions go into `docs/design/` as plain statements. Commit after every round. Gaps are numbered from **G1**; decided ones move to `STEP9-GAPS.md`.

**Where the work is:** the Linux server, `/home/ibmelab/fullmark`, cloned from the bundle file of 2026-11-23 (`origin` is that file; there is no GitHub remote and no credentials). Work happens on a branch built on `main` and is fast-forwarded into `main` after the review. `npm run check` runs here in about 7 minutes with Chromium and Firefox both installed. 1.3.0 is installed from `~/fullmark-dist/` into `~/.local`.

### Where it stands

| Slice | State | Commits |
|---|---|---|
| plan | rewritten (2026-11-23) after the owner's direction: **a bundle must do what separate files cannot** (unlocking, one shared clock, one sitting), and everything ships as **1.4.0**. G8 decided; G1 to G7 and G9 to G21 open, each with a recommendation; the sample course moved into 9a | this file |
| G8 boards | drawn (2026-11-23) on the Design canvas, from the row "Bundle: moving between papers" down; **G8 decided: Home 1, and A + the hybrid map with segmented rings**; edge cases (a large course) drawn for G20 | `docs/mockup/boards/Bundle*.dc.html` |
| 9a | briefed on the recommendations; waits on G1 to G3, G10 to G16 | |
| 9b, 9c, 9d | outlined; briefed in turn after each review | |

### Next

1. **Waiting on the owner:** G1 to G7 and G9 to G21. G8 is decided ([STEP9-GAPS.md](STEP9-GAPS.md)); its boards, and G20's large course, are on the [Design canvas](https://claude.ai/artifact/HPX2k7wM7ENHVQLc3zzjL5) and copied in [docs/mockup/boards/](../mockup/README.md).
2. **Then:** the decisions go into the design (COMMANDS.md, `quiz bundle build` and `check`, and `quiz grade` reading a sitting file; TECHNICAL_DESIGN.md, section 5, the `bundle.*` rules, section 7, the seams, section 8, the bundle page; QUIZ_SYNTAX.md, `BUNDLE.yaml`; the proposal marked "accepted for 1.4"). 9a's brief is revised to match and handed over.
3. **Still waiting on the owner (from step 8):** pushing `main` and the tags `v1.1.0` to `v1.3.0` to GitHub; then the planner reads the CI run for fish's completion and Playwright on Linux.

## Goal

"Just send me an HTML quiz of the whole course." A teacher writes a `BUNDLE.yaml` naming several quizzes, and `quiz bundle build` writes **one offline HTML file** holding them all. The file must earn its place by doing what separate files cannot, since those cannot see each other:

- **`mode: free`**: any paper, in any order, with the course's progress on one screen.
- **`mode: level`**: papers in turn, the next one unlocking on a submit or on a score.
- **`mode: exam`**: a sitting. **One clock** for all the papers, moving freely between them, **one Submit** that ends the sitting, an **overall score**, and **one file** to send back.

The design: [proposals/multi-quiz-bundle.md](../design/proposals/multi-quiz-bundle.md), as decided below; the seams are in TECHNICAL_DESIGN.md, section 7, "Seams for later features".

**Not in 1.4:**
- the commands `bundle serve`, `grade`, `inspect`, `replay` and `stats`;
- the IELTS-style exam (a time for each paper, in turn, no going back) and the banded or IELTS overall score;
- the library side (sessions, registered bundles);
- printing a bundle;
- Retry missed across the course: the first candidate for 1.5, since it needs an attempt that spans quizzes.

**Done when:**
- A course example builds and plays to the end in both browsers in each mode.
- Each exported file, the sitting file included, grades with the plain `quiz grade` to the score the page showed.
- `bundle check` refuses each `bundle.*` case with its rule.
- A single-quiz page is byte-identical to 1.3.0's apart from the version.
- `1.4.0` is installed.

## Rules for every slice

Step 8's rules hold ([archive/STEP8.md](archive/STEP8.md), "Rules for every slice", extending step 7's and earlier). In particular:

- **`build/` and `serve/` stay bundle-agnostic** (TECHNICAL_DESIGN.md, section 7). They take a list of quizzes. Only `cli/`, `page/bundle/` and the sitting reader in `quiz grade` import `core/bundle/`.
- **A command loads only what it uses.** `bundle check` never loads the page builder, and `grade` on a plain results file loads nothing new; `test/cli-graph.test.ts` grows to say so.
- **A single-quiz page does not change.** Every slice builds every example and compares it with 1.3.0's output, apart from the version.
- The check runs on this Linux server now; Windows is no longer the reference machine. A failure is environmental only when its cause is shown.

## Gaps

Open. Each one has a recommendation; the owner decides. New gaps are added from G22.

**The modes and the file**

- **G1. Three modes, each for something separate files cannot do.** **Recommendation:**

  | Mode | Order | Time | Submit | Result |
  |---|---|---|---|---|
  | `free` (the default) | any | each paper's own `time_limit` | per paper | per paper, and the course's progress |
  | `level` | in turn, unlocking (G9) | each paper's own `time_limit` | per paper | per paper, and how far the learner got |
  | `exam` | any, moving freely between the papers | one clock, the bundle's `time_limit` (G5) | one Submit ends the sitting (G6) | an overall score and per paper (G7) |

  The proposal's `quiz` mode is renamed `free`, since "quiz" is ambiguous in a file of quizzes. The proposal's IELTS-style exam is left for later, and its `- file: … time:` form is refused.
- **G2. `BUNDLE.yaml`.** **Recommendation:** these keys and no others. An unknown key is `syntax.unknown-key` and a bad value `syntax.value`, as in front matter.
  - `title` (required).
  - `id` (optional): defaults to the file's name without `.yaml`, under the quiz id's rules. It keys the page's storage and names the output, `<id>.html` next to the file.
  - `mode`: `free`, `level` or `exam`.
  - `unlock`: under `level` only, `done` (the default) or a percentage such as `80%`.
  - `time_limit`: under `exam` only, optional, written as front matter's is.
  - `papers` (required): at least two quiz files, relative to the YAML. A list of paths only.
- **G3. The restrictions.** **Recommendation:** fixed rules (errors under every profile), listed by `quiz rules`, each naming the files and the values that differ. Each paper is first checked under its own profile, as `check` does, and the bundle is refused if any paper has errors.

  | Rule | Refuses |
  |---|---|
  | `bundle.mixed-kind` | papers of different kinds (`default`, `exam`, `survey`, following `extends`) |
  | `bundle.mixed-look` | different `look` |
  | `bundle.mixed-theme` | different effective `theme` or `font` |
  | `bundle.mixed-lang` | different `ui_lang` (`lang` may differ) |
  | `bundle.duplicate-id` | two papers with one quiz id: they would share storage keys and element ids |
  | `bundle.survey` | surveys, not in 1.4: there is no score for the course's list |
  | `bundle.exam-kind` | under `exam`, a paper not of kind `exam`: the kind brings `feedback: end`, so no answer shows before the sitting ends (as the proposal says) |
  | `bundle.paper-time` | under `exam`, a paper with its own `time_limit`: the sitting has one clock |
  | `bundle.mixed-materials` | papers whose `materials` differ (G19) |

**Time**

- **G4. Clocks under `free` and `level`.** **Recommendation:** a timed paper the learner leaves mid-attempt keeps running, as in an exam, and the course's list shows its time left. A paper whose time runs out while another is open is submitted as now, and shows as submitted when the learner comes back.
- **G5. The sitting's clock under `exam`.**
  - **Recommendation, the clock:** it starts with **Start** on the course's list, which starts every paper at once. It runs whichever paper is open, and the top bar shows it. Its deadline is absolute, so a reload resumes the sitting with the time already used, as a single timed quiz does.
  - **Recommendation, when it runs out:** every paper is submitted, with the timed-out note.
  - **Recommendation, Focus mode:** it covers the whole sitting.

**The sitting under `exam`**

- **G6. One Submit.** **Recommendation:** under `exam` the papers have no Submit of their own. The top bar's **Submit** ends the sitting, after a dialog that lists each paper's answered and flagged counts and the time left. Until then the learner moves freely between the papers, and every answer can still be changed.
- **G7. The overall score.** **Recommendation:** the papers' points added: earned over possible, and the percentage. Points waiting for a grade (essays, code) are shown as pending, as a single quiz's results card shows them. After the sitting the course's list shows the overall card above the papers, and each paper opens its own normal results page and review.

**Moving between papers**

- **G8. How the learner moves between papers:** decided (the course's home is Home 1; moving between papers is A + the hybrid map: a paper list above the single quiz's map, in the sidebar under the top bar, with segmented rings); see [STEP9-GAPS.md](STEP9-GAPS.md). The boards are on the Design canvas, from the row "Bundle: moving between papers" down.
  **Then the owner proposed a hybrid** (2026-11-23; row "Bundle: the hybrid, a paper list above the map"; the `switch` Tweak's `hybrid`): at the top of the map, a paper list that opens and closes, and under it the chosen paper's map exactly as a single quiz's (its parts on the left, the chosen part's squares on the right; a paper without parts shows its squares alone). The list is the occasional choice, the map the persistent one. The list's button looks like the map's selected part card; each option carries its ring or lock, its state and its parts, and the course's home is at its foot. Choosing a paper only changes which map shows, as choosing a part does; a square opens its question, in that paper. **Recommendation: take the hybrid in place of the plain map.** It keeps a single quiz's map unchanged inside a bundle, and it holds nine papers without a column for them. **Taken by the owner**, with the segmented ring (below).
  The owner asked whether hovering a paper in the list should preview its map. **Recommendation: no**: choosing a paper already shows its map without leaving the question, hover does not exist on a touch screen, and content on hover must also open on focus, stay while the pointer moves onto it and close with Esc (WCAG 1.4.13). Drawn instead, as an option (the `partsBar` Tweak; BundleHybridListBar, BundleHybridLargeListBar): a thin bar under each paper in the list, one segment per part, sized by its questions and filled by how many are answered; a paper without parts has one segment, a locked one dashed. **Recommendation:** leave it out unless the rings and counts prove too little; it costs little if wanted.
  The owner then proposed the same idea in the ring itself (the `ringParts` Tweak; BundleHybridListRing, BundleHybridLargeListRing): the paper's ring in the list and on the paper button is cut into one arc per part, each as long as its part's share of the paper's questions and filled by its share answered, with a small gap between arcs. A paper without parts keeps the plain ring, a finished one the disc with its tick, a locked one the lock. **Taken by the owner: the segmented ring**; no parts bar.
- **G9. Unlocking under `level`.** **Recommendation:**
  - `unlock: done` unlocks the next paper when this one is submitted.
  - `unlock: 80%` unlocks it when a submit scores at least 80% of the automatically graded points. Pending points are left out of both sides, and the list says so.
  - A later retake that scores lower never relocks.
  - "Take again" and Retry missed work on a paper as they do on a single quiz.
  - The unlock state lives in the page's storage, so clearing it relocks. It is a learning aid on the learner's own device, never a control.

**Results files**

- **G10. Export.** **Recommendation:**
  - **Under `free` and `level`:** one results file per paper, as now. Each carries the reserved `"bundle": {"hash", "sitting"}` (`hash` from the papers' hashes, their order and the mode; `sitting` minted when the learner first starts any paper).
  - **Under `exam`:** **one sitting file**, so the learner sends one thing: `{"format": "fullmark-sitting", "version": 1, "bundle": {…}, "results": [results-v2, …]}`. Each record inside is an ordinary `results-v2`, unchanged.
  - **The plain `quiz grade`** accepts a sitting file as it accepts several results files: each paper is graded on its own, against the quiz files given, matched by `quizHash`. With `--json` the papers come out as several files' do. It prints no overall line in 1.4.
  - **`replay` and `library`** refuse a sitting file with exit 2 and a line saying `bundle replay` comes later.

**Size, speed and the rest**

- **G11. Size: seam 4 was never built.** TECHNICAL_DESIGN.md, section 7, seam 4 says assets are stored once per page by hash. They are not: `src/build/render.ts` inlines a `data:` URI at every use. **Recommendation:**
  - 1.4 does not build seam 4. The pre-rendered HTML needs the URI in place, and replacing it would mean `img-src blob:` in the CSP.
  - `build.size` applies to the bundle page as a whole, and over `warn-mb` its message names the three heaviest papers.
  - Section 7 is corrected to say seam 4 is open. Revisit if a real course passes the warning.
- **G12. Speed: seam 5 was never built either.** The page pre-renders every paper (`App` maps over all of them). **Recommendation:** 1.4 pre-renders every paper. The budget test gains a bundle of ten 30-question papers, held to the same 1000 ms; rendering only the open paper (seam 5) is built only if that fails.
- **G13. Papers in the rapid view.** **Recommendation:** each paper keeps its own `view`, so a course may mix drill papers and normal ones. Under `exam` a rapid paper still has no going back inside itself, though the learner may leave it and return to its open question.
- **G14. `quiz bundle build`'s options.** **Recommendation:**
  - It takes: `-o OUT`, `--json` (one line, as `build`'s), `--fonts quiz|all|none` (`quiz` meaning the papers' shared font), `--built-at`, `--strict`, `--ui-lang` (applied to every paper, after the restrictions), `--profile` and `--config` as `check` takes them.
  - It does not take `--watch`, `--print`, `--serve` or `--seed`: each exits 2 with a line saying the option is not for bundles.
  - `bundle check` takes `--json`, `--strict`, `--profile` and `--config`.
  - Shell completion knows both.
- **G15. The page's storage keys.** **Recommendation:** inside a bundle a paper's autosave key is prefixed with the bundle's `id`, so the same quiz on its own page and inside a bundle never resume each other's attempt. A single-quiz page's keys do not change.

**How the work is done**

- **G16. Four slices, and Opus where the state is shared.** Step 8's single slice was built on Sonnet and needed a seven-task fix round. Its largest miss, G11, was state the brief had not placed (a skip that a reload forgot), and the bundle is mostly such state: clocks, locks and a sitting across papers. **Recommendation:**
  - Cut step 9 into four slices, each reviewed and checked before the next is briefed. Nothing ships until 9d.
  - **9a** (the core and the commands) and **9d** (the sitting file, `quiz grade`, the guide and the release) go to **Sonnet**: they are bounded, format- and golden-heavy work that a precise brief covers.
  - **9b** (the page, `free` and `level`) and **9c** (the `exam` sitting) go to **Opus**: they change the page store across papers, where the misses would be.
  - Splitting further (9c into the clock and the Submit) would only add review rounds, since the two share one piece of state.
- **G17. A template for a bundle.** `quiz new` starts a quiz from a template; nothing starts a bundle. **Recommendation:** not in 1.4. The sample course (`examples/course/`, built in 9a) and the guide's "Bundles" part show the file, which is a few lines. A `quiz new course` template waits until a teacher asks for one.
- **G18. Where Home 3's cards are used.** The owner chose Home 1 for the course's home, and asked where Home 3 (a card per paper, with its ring and every question as a square of the map) could be used instead. **Recommendation:**
  - **The finished course, in 1.4 (9c):** when every paper is submitted (`free`, `level`), or after the sitting's Submit all (`exam`), Home 1's Papers list becomes Home 3's cards, under the overall card of G7. It is a map of the whole course, and a square opens its paper's review at that question.
  - **Not in the `exam` Submit all dialog:** it keeps the single quiz's counts and "Go to the first", so the two dialogs say the same thing the same way.
  - **Retry missed across the course (1.5)** picks its questions on the same grid.
- **G19. One set of materials for every paper.** A quiz's `materials` are its own today (QUIZ_SYNTAX.md, section 2). In one page, each paper keeping its own sheets makes the sidebar's Materials change as the learner switches paper, and showing every paper's sheets together puts a sheet in view during papers it was not written for, though a sheet can give an answer away. **Recommendation** (the owner's suggestion): the fixed rule `bundle.mixed-materials`. Every paper lists the same sheets, with the same content in the same order, or none does; a paper with none beside papers with some is refused too, for the same reason. The bundle page has one Materials panel, the same on every paper and on the course's home, and it carries each sheet once. The fix is to list the shared sheets in every paper. A `materials:` key in `BUNDLE.yaml` is not needed while papers carry them.
- **G20. A large course.** Nothing limits the number of papers (G2 sets at least two), and a paper may have many parts. The canvas's row "Bundle: edge cases, a large course" draws one: nine papers, 219 questions, long titles, one paper of 72 questions in 9 parts, papers with and without parts. **Recommendation:**
  - **No maximum** on papers or parts. The limits that bite are the page's size (G11) and its speed (G12); the budget test also builds this large course, beside the ten papers of 30.
  - **The map's columns scroll on their own**, each to a fixed height, and open with the current paper and part in view. With the hybrid, the paper list scrolls inside its drop-down and the parts column inside the map.
  - **Long names** are cut with an ellipsis in the map's paper column and in Home 1's rows when they pass the width, with the whole name in the accessible name and a tooltip. The status line never cuts a name: it wraps between segments, as 8a's fix made it.
  - **Home 1 lists every paper**, with no paging or folding.
- **G21. The segmented ring beyond the map.** G8 segments a paper's ring in the map's paper list and on its button. Home 1's rows also show a ring for an open paper. **Recommendation:** segment it there too, so a paper has one sign everywhere; a paper without parts, a finished one and a locked one look as in the map.

## Slices

| Slice | Content | Model (G16) | Needs |
|---|---|---|---|
| **9a** | The core and the commands: `BUNDLE.yaml`, the `bundle.*` rules (all three modes, G19's included), `quiz bundle check`, `quiz bundle build` writing the papers into one page (one after another, as the seam renders them), the `bundle` field, the storage keys, the size and the budget; the sample course, `examples/course/`, with a bundle per mode | Sonnet | G1 to G3, G10 (the field), G11 to G16, G19 |
| **9b** | The page: moving between papers as G8 decides, the course's list, `free` and `level` with its unlocking, the clocks of G4 | Opus | 9a reviewed, G4, G8, G9, the boards |
| **9c** | `exam`: the sitting's clock, one Submit, the overall score, resume after a reload; the finished course's map (G18) | Opus | 9b reviewed, G5 to G7, G18 |
| **9d** | The sitting file and `quiz grade` reading it; the guide, the skill, `examples/course/`; screenshots; version `1.4.0`; ship | Sonnet | 9c reviewed, G10 |

## Slice 9a: the core and the commands

**Briefed on 2026-11-23, on the recommendations.** It is revised to match the owner's decisions and handed over only then. Not shipped on its own.

### Read first

- This plan: Goal, Rules, Gaps. [proposals/multi-quiz-bundle.md](../design/proposals/multi-quiz-bundle.md); [proposals/interactions.md](../design/proposals/interactions.md), "Bundles ×".
- TECHNICAL_DESIGN.md: section 5 (the rule catalogue and how fixed rules are registered), section 7 ("Seams for later features" and foundation 9), section 8 (the page; the budget). COMMANDS.md: `quiz build` (options, size, `--json`, exit codes) and `quiz check`. QUIZ_SYNTAX.md, section 2 (front matter, profiles and kinds, `time_limit`).
- `src/build/page.ts` (`buildPage` takes a list; the look comes from the first quiz), `src/page/store.ts` (state keyed by quiz; `attemptKey`), `src/page/App.tsx`, `src/page/saved.ts`, `src/core/attempt/serialise.ts` and `results.ts` (the `bundle` key), `src/core/rules/fixed.ts`, `src/core/parse/front-matter.ts` (how a key and its line are read), `src/cli/build.ts`, `src/cli/check.ts`, `src/cli/main.ts`, `src/cli/complete.ts`; `test/build/page.test.ts` ("two quizzes on one page", the seam test), `test/cli-graph.test.ts`, `e2e/budget.spec.ts`.

### Tasks

1. **`core/bundle/`, pure.** The `BUNDLE.yaml` schema (G2), with a line number on every finding as front matter has. The rules (G3), each registered as a fixed rule with its example, as the other fixed rules are. The bundle hash (G10). Unit tests for every key, every rule (one passing case and one failing case each) and the hash's stability. No `node:*` import.
2. **`quiz bundle check BUNDLE.yaml`.** Each paper is checked under its profile, then the rules are applied; the output is `check`'s, per file and then for the bundle. `--json` gives `check`'s shape plus a `bundle` object, and the exit codes are `check`'s. It never loads the page builder: extend `test/cli-graph.test.ts`. Goldens for a clean bundle of each mode and for each rule.
3. **`quiz bundle build BUNDLE.yaml`.**
   - It checks as in task 2, then calls `buildPage` with the papers in order.
   - The page data gains an optional `bundle: {id, title, mode, unlock?, timeLimit?, hash}`.
   - Under it the store prefixes its storage keys with the id (G15), mints the sitting when any paper first starts, and writes the `bundle` field into every export (G10).
   - Options and refusals as in G14. Size as in G11, the message naming the three heaviest papers.
   - The output defaults to `<id>.html` next to the YAML; its `--json` line matches `build`'s.
   - A single-quiz page carries no `bundle` key and builds byte-identically: test it on every example.
   - In 9a the papers show one after another, as the seam test renders them, whatever the mode; moving between them is 9b's, the sitting 9c's.
4. **Tests.**
   - Unit: the schema, the rules and the hash; the storage prefix; the `bundle` field in an export, ignored by `quiz grade` (the same score with and without it), `replay` and `library import`.
   - Playwright, both browsers: a three-paper `free` bundle (two normal papers and one `view: rapid`, G13) built and opened. Each paper is taken and exported, and `quiz grade` on each file gives the page's score. The same quiz built alone and inside the bundle keeps two saved attempts apart. axe passes.
   - The budget (G12): a bundle of ten 30-question papers is held to the 300-question budget's 1000 ms, run alone and before the rest, as the budget runs now.
5. **The sample course,** written first, since every later slice tests on it.
   - `examples/course/`: three short papers on one subject, 6 to 8 questions each, of kind `exam` and with no `time_limit` of their own, so that the same papers pass in every mode. Between them they hold a passage, maths, an image and one `view: rapid` paper (G13).
   - Three bundles over them: `free.yaml`, `level.yaml` (`unlock: 80%`) and `exam.yaml` (`time_limit: 30m`).
   - `npm run samples` builds the three pages beside the other samples, for the owner to try by hand.
   - `test/fixtures/bundle/invalid/`: one bundle per `bundle.*` rule and per refused key, used by task 2's goldens.
6. **The design, as decided.**
   - COMMANDS.md gains `quiz bundle check` and `quiz bundle build`.
   - TECHNICAL_DESIGN.md: section 5 gains the `bundle.*` rules; section 7 says seams 4 and 5 are open (G11, G12).
   - QUIZ_SYNTAX.md gains `BUNDLE.yaml`.
   - The proposal's status becomes "accepted for 1.4", its modes as G1 says, and its open questions on size, timers and export are closed as decided.
7. **Goldens.** `npm run golden:update`; list every changed golden and explain it. Expected: new `bundle` goldens, `rules` (the new rows) and `top` (the new command group); no `build` golden changes.

### Done when

- `npm run build`, then `npm run check` as one command, nothing else running, passes. Report each part's counts and times and the budgets (the single-quiz 300 questions, and the bundle's).
- No golden changes except those listed and explained; a few commits, explicit paths; the model's `Co-Authored-By` line; no push, no tag.

### Report

What was done per task, anything done differently and why, the changed goldens, the counts and times, the budgets, the commits, and any new gap (from G22) with a recommendation.

## Slices 9b to 9d (outline)

Each is briefed after the review of the one before it.

- **9b, the page (Opus).**
  - Moving between papers as G8 decides, built to the boards drawn from the chosen mockup.
  - The course's home (Home 1): each paper's progress, time left and score.
  - One Materials panel for the bundle, on every paper and on the home (G19).
  - `level` and its unlocking (G9), with locked papers greyed and what unlocks them.
  - The clocks of G4.
  - Playwright in both browsers for every path, from the keyboard and by pointer; axe.
- **9c, the `exam` sitting (Opus).**
  - The sitting's clock (G5): Start on the list, the top bar's clock, the timed-out submit of every paper, resume after a reload, Focus mode.
  - One Submit and its dialog (G6).
  - The overall card (G7), and under it the finished course's map from Home 3's cards (G18), for every mode.
  - A rapid paper inside a sitting (G13).
- **9d, the sitting file and the release (Sonnet).**
  - The sitting export, and `quiz grade` reading it (G10), with goldens; `replay` and `library` refusing it.
  - A "Bundles" part in `guide/GUIDE.md`, with examples that pass `bundle check`, pointing at `examples/course/`.
  - A line in `skill/SKILL.md` on when an agent offers a bundle: a course sent as one file, a mock exam from several papers.
  - Screenshots in `docs/screens/9/` matching the boards.
  - Version `1.4.0` in every place 1.3.0 has it; then ship on the owner's yes (`main` fast-forwarded, tag `v1.4.0`, packed and installed).
