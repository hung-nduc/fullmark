# Step 8: decided gaps

Every gap of step 8 the owner has decided, in number order, as it stood when decided; the decisions themselves are written into `docs/design/`, which wins over anything here. The plan is [STEP8.md](STEP8.md). Step 8 numbers its gaps from G1.

**G1. How a quiz asks for the rapid view.** A front matter key lets `check` refuse the long types; a start-screen choice needs no syntax but must hide itself when the quiz has them. **Recommendation:** a front matter key, `view: rapid`, with the fixed rule `view.type`; `rapid` its only value, leaving the key out gives the normal page.

**Decided by the owner on 2026-11-23, as recommended.** Written into QUIZ_SYNTAX.md (section 2, `view`; section 8a, `view.type`) and TECHNICAL_DESIGN.md (section 8, "Rapid view").

**G2. A time limit per question?** It would be a new timer rule and a new reason for an unanswered question. **Recommendation:** only the quiz's `time_limit`.

**Decided by the owner on 2026-11-23, as recommended.** Written into TECHNICAL_DESIGN.md, section 8, "Rapid view".

**G3. Focus mode in the rapid view.** The view already shows one question. **Recommendation:** no Focus mode there.

**Decided by the owner on 2026-11-23 as recommended, then reversed the same day:** Focus mode works in the rapid view as everywhere (full screen with the materials sidebar closed). The view fills the window anyway; what matters is what a learner expects: one who takes every quiz in Focus mode would ask why it is missing and reach for F11. Written into TECHNICAL_DESIGN.md, section 8, "Focus mode" and "Rapid view".

**G4. Sections.** A rapid quiz may have `#` sections with intros, a `passage`, a `time` suggestion and `pick`. **Recommendation:** all of them work as on the normal page: the start screen's part picker stays; a section's intro and passage show above each of its questions (a reading passage is needed for every question on it), the passage scrolling inside its box when long; the status line names the part as now.

**Decided by the owner on 2026-11-23, as recommended.** Written into TECHNICAL_DESIGN.md, section 8 ("Rapid view").

**G5. What the page keeps around the question.** With no going back, the question map and flags have nothing to do. **Recommendation:** the top bar keeps the title, A− / A+, the look and Submit; the status line keeps the time, "Question 4 of 20" and progress; no question map and no flag toggle; the sidebar holds only materials, when the quiz has them (and is absent otherwise). Hints work as on the normal page.

**Decided by the owner on 2026-11-23, as recommended.** Written into TECHNICAL_DESIGN.md, section 8 ("Rapid view").

**G6. Skipping.** A learner who cannot answer a `numeric` question is stuck without a way on. **Recommendation:** a plain **Skip** button beside Next (no key, so it is never pressed by accident); the question is recorded unanswered. Enter on an empty answer does nothing.

**Decided by the owner on 2026-11-23, as recommended.** Written into TECHNICAL_DESIGN.md, section 8 ("Rapid view").

**G7. The end.** The Submit dialog's purpose is a last look before answers are final; after the last question there is nothing left to change. **Recommendation:** committing (or skipping) the last question submits at once, with no dialog; Submit in the top bar, for leaving early, keeps the dialog as everywhere. TECHNICAL_DESIGN.md's "Submit asks first" row gains this one exception.

**Decided by the owner on 2026-11-23, as recommended.** Written into TECHNICAL_DESIGN.md, section 8 ("Rapid view", and the exception in "Submit asks first").

**G8. Surveys.** A survey's main type, `scale`, is not played in the rapid view. **Recommendation:** `view: rapid` is not allowed in a survey: `survey.forbidden` gains it, as for `feedback: instant`.

**Decided by the owner on 2026-11-23, as recommended.** Written into TECHNICAL_DESIGN.md, section 8 ("Rapid view") and QUIZ_SYNTAX.md, section 8a (`survey.forbidden`).

**G9. Resume, Retry missed and replay.** **Recommendation:** Continue opens the first question not yet committed or skipped (committed ones stay final); Retry missed plays in the rapid view too, untimed as now; replay and the printed paper are unchanged (replay opens on the results page; the paper prints every question as for any quiz).

**Decided by the owner on 2026-11-23, as recommended.** Written into TECHNICAL_DESIGN.md, section 8 ("Rapid view").

**G10. No board.** `docs/mockup/` has no board for this view. **Recommendation:** no new board: the agent builds it from the existing card, top bar and status line, the card centred in the question column's width and vertically near the top third; screenshots in both a light and a dark theme, at 1280 × 800 and 390 × 844, committed in `docs/screens/8a/` for the owner to look at in the review. The owner may still draw a board later; any change then is a follow-up.

**Decided by the owner on 2026-11-23, otherwise:** a board on the Design canvas after all. The planner drew **Rapid** (interactive, with Tweaks for theme, feedback, Focus mode and phone), **RapidInstant** (dark + sans, `feedback: instant`, an answer checked) and **RapidPhone**, in a new row "Rapid view" under the shelf boards; the build matches them as it matches the other boards.
