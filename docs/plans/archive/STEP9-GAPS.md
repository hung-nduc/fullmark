# Step 9: decided gaps

Every gap of step 9 the owner has decided, in number order, as it stood when decided; the decisions themselves are written into `docs/design/` when the slice that needs them is briefed, and the design wins over anything here. The plan is [STEP9.md](STEP9.md). Step 9 numbers its gaps from G1.

**G1. Three modes, each for something separate files cannot do.** **Recommendation:**

| Mode | Order | Time | Submit | Result |
|---|---|---|---|---|
| `free` (the default) | any | each paper's own `time_limit` | per paper | per paper, and the course's progress |
| `level` | in turn, unlocking (G9) | each paper's own `time_limit` | per paper | per paper, and how far the learner got |
| `exam` | any, moving freely between the papers | one clock, the bundle's `time_limit` (G5) | one Submit ends the sitting (G6) | an overall score and per paper (G7) |

The proposal's `quiz` mode is renamed `free`, since "quiz" is ambiguous in a file of quizzes. The proposal's IELTS-style exam is left for later, and its `- file: … time:` form is refused.

**Decided by the owner on 2026-11-23, as recommended.**

**G2. `BUNDLE.yaml`.** **Recommendation:** these keys and no others. An unknown key is `syntax.unknown-key` and a bad value `syntax.value`, as in front matter.
- `title` (required).
- `id` (optional): defaults to the file's name without `.yaml`, under the quiz id's rules. It keys the page's storage and names the output, `<id>.html` next to the file.
- `mode`: `free`, `level` or `exam`.
- `unlock`: under `level` only, `done` (the default) or a percentage such as `80%`.
- `time_limit`: under `exam` only, optional, written as front matter's is.
- `papers` (required): at least two quiz files, relative to the YAML. A list of paths only.

**Decided by the owner on 2026-11-23, as recommended.**

**G3. The restrictions.** **Recommendation:** fixed rules (errors under every profile), listed by `quiz rules`, each naming the files and the values that differ. Each paper is first checked under its own profile, as `check` does, and the bundle is refused if any paper has errors.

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

**Decided by the owner on 2026-11-23, as recommended.**

**G4. Clocks under `free` and `level`.** **Recommendation:** a timed paper the learner leaves mid-attempt keeps running, as in an exam, and the course's list shows its time left. A paper whose time runs out while another is open is submitted as now, and shows as submitted when the learner comes back.

**Decided by the owner on 2026-11-23, as recommended.**

**G5. The sitting's clock under `exam`.**
- **Recommendation, the clock:** it starts with **Start** on the course's list, which starts every paper at once. It runs whichever paper is open, and the top bar shows it. Its deadline is absolute, so a reload resumes the sitting with the time already used, as a single timed quiz does.
- **Recommendation, when it runs out:** every paper is submitted, with the timed-out note.
- **Recommendation, Focus mode:** it covers the whole sitting.

**Decided by the owner on 2026-11-23, as recommended.**

**G6. One Submit.** **Recommendation:** under `exam` the papers have no Submit of their own. The top bar's **Submit** ends the sitting, after a dialog that lists each paper's answered and flagged counts and the time left. Until then the learner moves freely between the papers, and every answer can still be changed.

**Decided by the owner on 2026-11-23, as recommended.**

**G7. The overall score.** **Recommendation:** the papers' points added: earned over possible, and the percentage. Points waiting for a grade (essays, code) are shown as pending, as a single quiz's results card shows them. After the sitting the course's list shows the overall card above the papers, and each paper opens its own normal results page and review.

**Decided by the owner on 2026-11-23, as recommended.**

**G8. How the learner moves between papers.** The page already has a docked top bar and the right-hand sidebar (the map, the materials). Three ways, and the recommended mix, are drawn as the Bundle boards on the Design canvas (row "Bundle: moving between papers"; [docs/mockup/README.md](../../mockup/README.md)), each in the three modes, wide and on a phone:
- **A**, a course list: the page opens on a list of the papers, and a **Course** button in the top bar goes back to it.
- **B**, a paper switcher in the top bar: a pop-up naming the papers, with each one's state.
- **C**, the proposal's permanent left bar.

The course's home itself is drawn three ways beside the first draft, each in the language of a screen the page already has: Home 1 the start screen, Home 2 the results card, Home 3 the map (row "Bundle: the course's home, three options").

**The home is chosen: Home 1** (the owner, 2026-11-23). How the learner moves between papers is still open. The owner asked for an A + B in the page's own language, so two more are drawn (row "Bundle: moving between papers, A + B in the page's own language"; the Bundle board's `switch` Tweak):
- **map:** the papers are the left column of the sidebar's compact map, each with its ring (a lock under `level`). Beside them, the chosen paper's parts, each with its heading, its count and its squares, as a single quiz's map shows parts; a square opens that question. "Questions & materials" opens it as on a single quiz.
- **menu:** a **Papers** button, styled like the top bar's other buttons, opens a panel of Home 1's rows; the open paper's row lists its parts, the current one marked, and the course's home is at its foot.
- **Both are the sidebar** (the owner's correction, 2026-11-23): docked under the full-width top bar, never beside it or over it; on a phone each takes the screen below the bar, with "Back to question N", as MaterialsPhone does. A paper's parts show in the status line ("Paper 2 of 4, X-ray and CT · Part 2 of 2, Computed tomography") and above the question, as a single quiz's parts do.

**Recommendation now: A + the map.** It adds no new control: a learner who knows the map of parts knows the map of papers, and the sidebar is already where the page's navigation lives. The menu is the fallback if a paper of many parts makes the map too deep.

**Earlier recommendation (superseded by the map above): A with B's switcher.** The list is the home screen: it holds the progress and score of every paper, the locks, the sitting's Start and the overall result. The top bar's paper name opens the switcher, for moving straight from paper to paper, which matters most under `exam`. C costs a third column at 1280 px and has no place on a phone.

**Decided by the owner on 2026-11-23:** the course's home is **Home 1** (the start screen's language), and the learner moves between papers by **A + the map**: the Course button at the left of the top bar goes back to the home, and inside a paper the sidebar's map lists the papers in its left column, one level above parts, with the chosen paper's parts and questions beside them. The map is the sidebar: docked under the full-width top bar, and on a phone it takes the screen below the bar, with Back. The menu, the pop-up and option C are kept on the canvas as the record. To be written into TECHNICAL_DESIGN.md, section 8, when 9b is briefed.

**Amended by the owner later on 2026-11-23:** the map is the **hybrid**: at the top of the sidebar's map, a paper list that opens and closes (its button looks like the map's selected part card), and under it the chosen paper's map exactly as a single quiz's (its parts on the left, the chosen part's squares on the right; a paper without parts shows its squares alone). Each paper in the list carries its state and its parts, and the course's home is at the list's foot. Choosing a paper only changes which map shows; a square opens its question, in that paper. The paper's ring, in the list and on its button, is **segmented**: one arc per part, as long as the part's share of the paper's questions and filled by its share answered, with a small gap between arcs; a paper without parts keeps the plain ring, a finished one the disc with its tick, a locked one the lock. No preview on hover, and no parts bar. The boards: BundleHybrid, BundleHybridList, BundleHybridLarge, BundleHybridLargeList, BundleHybridPhone, BundleHybridListRing and BundleHybridLargeListRing (the `switch` Tweak's `hybrid`, with `ringParts`).

**G9. Unlocking under `level`.** **Recommendation:**
- `unlock: done` unlocks the next paper when this one is submitted.
- `unlock: 80%` unlocks it when a submit scores at least 80% of the automatically graded points. Pending points are left out of both sides, and the list says so.
- A later retake that scores lower never relocks.
- "Take again" and Retry missed work on a paper as they do on a single quiz.
- The unlock state lives in the page's storage, so clearing it relocks. It is a learning aid on the learner's own device, never a control.

**Decided by the owner on 2026-11-23, as recommended.**

**G10. Export.** **Recommendation:**
- **Under `free` and `level`:** one results file per paper, as now. Each carries the reserved `"bundle": {"hash", "sitting"}` (`hash` from the papers' hashes, their order and the mode; `sitting` minted when the learner first starts any paper).
- **Under `exam`:** **one sitting file**, so the learner sends one thing: `{"format": "fullmark-sitting", "version": 1, "bundle": {…}, "results": [results-v2, …]}`. Each record inside is an ordinary `results-v2`, unchanged.
- **The plain `quiz grade`** accepts a sitting file as it accepts several results files: each paper is graded on its own, against the quiz files given, matched by `quizHash`. With `--json` the papers come out as several files' do. It prints no overall line in 1.4.
- **`replay` and `library`** refuse a sitting file with exit 2 and a line saying `bundle replay` comes later.

**Decided by the owner on 2026-11-23, as recommended.**

**G11. Size: seam 4 was never built.** TECHNICAL_DESIGN.md, section 7, seam 4 says assets are stored once per page by hash. They are not: `src/build/render.ts` inlines a `data:` URI at every use. **Recommendation:**
- 1.4 does not build seam 4. The pre-rendered HTML needs the URI in place, and replacing it would mean `img-src blob:` in the CSP.
- `build.size` applies to the bundle page as a whole, and over `warn-mb` its message names the three heaviest papers.
- Section 7 is corrected to say seam 4 is open. Revisit if a real course passes the warning.

**Decided by the owner on 2026-11-23, as recommended.**

**G12. Speed: seam 5 was never built either.** The page pre-renders every paper (`App` maps over all of them). **Recommendation:** 1.4 pre-renders every paper. The budget test gains a bundle of ten 30-question papers, held to the same 1000 ms; rendering only the open paper (seam 5) is built only if that fails.

**Decided by the owner on 2026-11-23, as recommended.**

**G13. Papers in the rapid view.** **Recommendation:** each paper keeps its own `view`, so a course may mix drill papers and normal ones. Under `exam` a rapid paper still has no going back inside itself, though the learner may leave it and return to its open question.

**Decided by the owner on 2026-11-23, as recommended.**

**G14. `quiz bundle build`'s options.** **Recommendation:**
- It takes: `-o OUT`, `--json` (one line, as `build`'s), `--fonts quiz|all|none` (`quiz` meaning the papers' shared font), `--built-at`, `--strict`, `--ui-lang` (applied to every paper, after the restrictions), `--profile` and `--config` as `check` takes them.
- It does not take `--watch`, `--print`, `--serve` or `--seed`: each exits 2 with a line saying the option is not for bundles.
- `bundle check` takes `--json`, `--strict`, `--profile` and `--config`.
- Shell completion knows both.

**Decided by the owner on 2026-11-23, as recommended.**

**G15. The page's storage keys.** **Recommendation:** inside a bundle a paper's autosave key is prefixed with the bundle's `id`, so the same quiz on its own page and inside a bundle never resume each other's attempt. A single-quiz page's keys do not change.

**Decided by the owner on 2026-11-23, as recommended.**

**G16. Four slices, and Opus where the state is shared.** Step 8's single slice was built on Sonnet and needed a seven-task fix round. Its largest miss, G11, was state the brief had not placed (a skip that a reload forgot), and the bundle is mostly such state: clocks, locks and a sitting across papers. **Recommendation:**
- Cut step 9 into four slices, each reviewed and checked before the next is briefed. Nothing ships until 9d.
- **9a** (the core and the commands) and **9d** (the sitting file, `quiz grade`, the guide and the release) go to **Sonnet**: they are bounded, format- and golden-heavy work that a precise brief covers.
- **9b** (the page, `free` and `level`) and **9c** (the `exam` sitting) go to **Opus**: they change the page store across papers, where the misses would be.
- Splitting further (9c into the clock and the Submit) would only add review rounds, since the two share one piece of state.

**Decided by the owner on 2026-11-23, as recommended.**

**G17. A template for a bundle.** `quiz new` starts a quiz from a template; nothing starts a bundle. **Recommendation:** not in 1.4. The sample course (`examples/course/`, built in 9a) and the guide's "Bundles" part show the file, which is a few lines. A `quiz new course` template waits until a teacher asks for one.

**Decided by the owner on 2026-11-23, as recommended.**

**G18. Where Home 3's cards are used.** The owner chose Home 1 for the course's home, and asked where Home 3 (a card per paper, with its ring and every question as a square of the map) could be used instead. **Recommendation:**
- **The finished course, in 1.4 (9c):** when every paper is submitted (`free`, `level`), or after the sitting's Submit all (`exam`), Home 1's Papers list becomes Home 3's cards, under the overall card of G7. It is a map of the whole course, and a square opens its paper's review at that question.
- **Not in the `exam` Submit all dialog:** it keeps the single quiz's counts and "Go to the first", so the two dialogs say the same thing the same way.
- **Retry missed across the course (1.5)** picks its questions on the same grid.

**Decided by the owner on 2026-11-23, as recommended.**

**G19. One set of materials for every paper.** A quiz's `materials` are its own today (QUIZ_SYNTAX.md, section 2). In one page, each paper keeping its own sheets makes the sidebar's Materials change as the learner switches paper, and showing every paper's sheets together puts a sheet in view during papers it was not written for, though a sheet can give an answer away. **Recommendation** (the owner's suggestion): the fixed rule `bundle.mixed-materials`. Every paper lists the same sheets, with the same content in the same order, or none does; a paper with none beside papers with some is refused too, for the same reason. The bundle page has one Materials panel, the same on every paper and on the course's home, and it carries each sheet once. The fix is to list the shared sheets in every paper. A `materials:` key in `BUNDLE.yaml` is not needed while papers carry them.

**Decided by the owner on 2026-11-23, as recommended.**

**G20. A large course.** Nothing limits the number of papers (G2 sets at least two), and a paper may have many parts. The canvas's row "Bundle: edge cases, a large course" draws one: nine papers, 219 questions, long titles, one paper of 72 questions in 9 parts, papers with and without parts. **Recommendation:**
- **No maximum** on papers or parts. The limits that bite are the page's size (G11) and its speed (G12); the budget test also builds this large course, beside the ten papers of 30.
- **The map's columns scroll on their own**, each to a fixed height, and open with the current paper and part in view. With the hybrid, the paper list scrolls inside its drop-down and the parts column inside the map.
- **Long names** are cut with an ellipsis in the map's paper column and in Home 1's rows when they pass the width, with the whole name in the accessible name and a tooltip. The status line never cuts a name: it wraps between segments, as 8a's fix made it.
- **Home 1 lists every paper**, with no paging or folding.

**Decided by the owner on 2026-11-23, as recommended.**

**G21. The segmented ring beyond the map.** G8 segments a paper's ring in the map's paper list and on its button. Home 1's rows also show a ring for an open paper. **Recommendation:** segment it there too, so a paper has one sign everywhere; a paper without parts, a finished one and a locked one look as in the map.

**Decided by the owner on 2026-11-23, as recommended.**

**G22. When a sitting begins and ends under `free` and `level`.** 9a mints the sitting when a paper first starts and keeps it in the page's storage for good, so files sent weeks apart claim one sitting, and a later `bundle grade` would treat them as one. **Recommendation:** under `exam` a sitting is one run, from Start to Submit all. Under `free` and `level`, a new sitting begins when every paper has been submitted and the learner starts one again; retaking a single paper keeps the current sitting. (9b, 9c)

**Decided by the owner on 2026-11-24, as recommended.**

**G23. Retakes after an exam sitting.** **Recommendation:** after Submit all, Retry missed on a paper is untimed practice, as on a single quiz, and never changes the sitting or its overall score; taking the sitting again starts a new sitting, from the home only. (9c)

**Decided by the owner on 2026-11-24, as recommended.**

**G24. No start screen per paper; the home carries each paper.** **Decided by the owner (2026-11-24):** inside a bundle no paper shows its own start screen (it made the bundle feel like an index page). The home is **split**: the papers on the left; on the right the chosen paper with only what it alone has (three tiles: parts, time, pass mark; What to take, the whole paper or one part; two rules: its feedback, and its clock or view; Start, Continue or Review); how papers relate stays in the course's rules. On a phone, split falls back to expand: the chosen row opens in place as a mini start page. Boards: BundleHomeSplit, BundleHomeSplitOpen, BundleHomeSplitExam, BundleHomeSplitLevel, BundleHomeExpandPhone. (9b)

**G25. Back and a URL fragment per paper.** The page is one file, so the browser's Back from a paper leaves it. **Recommendation:** each paper has its own fragment (`#<quiz id>`), so Back returns to the home and a link can open a paper; the seam already scopes ids and fragments by quiz. (9b)

**Decided by the owner on 2026-11-24, as recommended.**

**G26. Unlocking a paper with nothing graded automatically.** `unlock: 80%` of zero points. **Recommendation:** a paper with no automatically graded points unlocks the next on submit, and the home says so. (9b)

**Decided by the owner on 2026-11-24, as recommended.**

**G27. An overall pass mark?** **Recommendation:** not in 1.4. The overall card shows the percentage; each paper keeps its own `pass_mark`. A bundle-level pass mark can come with the banded overall score. (9c)

**Decided by the owner on 2026-11-24, as recommended.**

**G28. Wording and a key.** **Recommendation:** the planner writes the new interface text in English and Vietnamese into 9b's brief for the owner to check, and `P` opens the paper list, beside `Q` and `M`. (9b)

**Decided by the owner on 2026-11-24, as recommended.**

## From 9b's review (2026-11-24)

**G29. Words used in 9b that the approved table did not have.** "Review" / "Xem lại"; `unlock: done`'s course rule "In turn: a paper opens when you submit the one before it." / "Lần lượt: một đề mở khi bạn đã nộp đề trước."; the status line's "Part n of m, title" / "Phần n trên m, title"; the pending note "points waiting for a grader do not count" / "không tính điểm đang chờ chấm". **Recommendation:** accept as written. (9b)

**Decided by the owner on 2026-11-24, as recommended.**

**G30. The home's fourth tile.** 9b showed "Time" only when a paper is timed, for want of words. **Recommendation:** the design's tile, by mode: under `free` "Time in all" / "Tổng thời gian" (a dash when no paper is timed); under `level` "To unlock" / "Để mở khóa" (the owner's word, 9c's brief) with "80%" or "Submit" / "Nộp bài"; under `exam` the existing "Time limit". (9c)

**Decided by the owner on 2026-11-24, as recommended.**

**G31. What unlocks the next paper.** **Recommendation:** only a submit of the whole paper (or of its bank draw); a one-part attempt and Retry missed do not. (9b)

**Decided by the owner on 2026-11-24, as recommended.**

**G32. The runtime at its limit.** 64,784 bytes gzipped of 65,536 after 9b. **Recommendation:** 9c's first task ships only the page's own language catalog in each page, as TECHNICAL_DESIGN.md, section 9 already says. (9c)

**Decided by the owner on 2026-11-24, as recommended.**

**G33. A score's colour on the home.** **Recommendation:** the pass colour only when the paper reaches its `pass_mark` or, under `level`, the share that opens the next paper; otherwise the text colour. (9c)

**Decided by the owner on 2026-11-24, as recommended.**

**G34. The paper list opens in place.** 9b pushes the map down instead of floating the list over it as the boards draw it. **Recommendation:** accept; the list closes on a choice. (9b)

**Decided by the owner on 2026-11-24, as recommended.**

## From 9c's brief (2026-11-24)

**G35. What the finished course's overall card offers.** The design gave the overall card and Home 3's cards, but no action under `free` and `level`; the board drew "Retry <the lowest paper>". **Recommendation:** under `free` and `level` the card has no action of its own (its label "Course", the percentage, Points, "3 of 3 submitted"); under `exam` it has **Take the sitting again** (G23: from the home only), and Download results comes in 9d with the sitting file. (9c)

**Decided by the owner on 2026-11-24, as recommended.**

**G36. How a paper is taken again from the finished course.** Once every paper is submitted, Papers becomes Home 3's cards, so the split list and its Take again are gone. **Recommendation:** each card's head carries the paper's own actions, **Review** and, under `free` and `level`, **Take again** (which starts the paper at once, beginning a new sitting by G22, and the home returns to the split list); under `exam` only Review, the sitting being taken again from the overall card. (9c)

**Decided by the owner on 2026-11-24, as recommended.**

## From 9c's review (2026-11-24)

**G37. The runtime near its limit again.** `page.vi.js` 64,699 of 65,536 bytes gzipped after 9c; 9d's sitting file adds more. **Recommendation:** 9d's first task moves the bundle-only page code (the home, the finished course, the paper list, the Submit all dialog) into a bundle runtime that only `bundle build` uses, as `bundle.css` is; single-quiz pages get smaller and change in the runtime only. (9d)

**Decided by the owner on 2026-11-24, as recommended.**

**G38. The overall card says the score three times.** **Recommendation:** drop the line "N of M points, X% overall" under its title; the card keeps its label, title, percentage and facts, with its action under them. (9d)

**Decided by the owner on 2026-11-24, as recommended.**

**G39. Take the sitting again starts the clock at once.** **Recommendation:** it returns the home to a sitting not started, every paper new, where Start begins the clock; Take again on one paper under `free` and `level` (G36) stays as it is. (9d)

**Decided by the owner on 2026-11-24, as recommended.**

**G40. A Retry missed after every paper is submitted, under `free` and `level`.** **Recommendation:** accept 9c's record: the finished course shows each paper's last whole submit, in every mode, and a Retry missed never changes it. (9c, in the design)

**Decided by the owner on 2026-11-24, as recommended.**

## From 9d's review (2026-11-24)

**G41. A sitting file inside a library's `results/` is skipped, not refused.** **Recommendation:** accept, since nothing files one there; refuse it properly when the library side of bundles is built. Written into COMMANDS.md, the library commands.

**Decided by the owner on 2026-11-24, as recommended.**

**G42. `--quiz` on `quiz grade` is repeatable.** **Recommendation:** accept; COMMANDS.md says `--quiz` may be given once per quiz, each results file graded against the one whose hash it carries; `--help` says so in step 10's 10b.

**Decided by the owner on 2026-11-24, as recommended.**

**G43. The bundle runtime's budget.** **Recommendation:** its own limit, 32 KB gzipped per language, in the budget table and the budget test (the test in step 10's 10b); the page runtime keeps its 64 KB.

**Decided by the owner on 2026-11-24, as recommended.**
