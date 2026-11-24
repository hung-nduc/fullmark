# Step 10: decided gaps

Each gap as it was put to the owner, with the decision under it. The plan is [STEP10.md](STEP10.md).

**G1. How far the refactor goes.** **Recommendation:** four moves, no new behaviour: the bundle state out of `src/page/store.ts` into `src/page/bundle/`; one shared kit for the three browser forms (`brief-form`, `review`, `grade-form`); `src/grade-form/Form.tsx` cut into one file per part of the form; `src/cli/main.ts` registering each command from that command's own file. (10a)

**Decided by the owner on 2026-11-24, as recommended.**

**G2. The check's time.** **Recommendation:** measure where the time goes first; tag browser-specific tests so Playwright does not schedule what it would skip; no test is removed; the target is the time at the end of step 9 or less. (10b)

**Decided by the owner on 2026-11-24, as recommended.**

**G3. What the bug sweep covers.** **Recommendation:** the docs that are wrong now (`docs/README.md`, `docs/design/TODO.md`); a code review of step 9's code at high effort, each finding brought to the owner; every bug the owner reports; CI on Linux once the owner pushes, not holding the release. (10b)

**Decided by the owner on 2026-11-24, as recommended.**

**G4. `quiz bundle grade`.** **Recommendation:** takes a sitting file, or the `results-v2` files of one `free` or `level` sitting; grades each paper as `quiz grade` does and adds one overall line ("Overall 45 of 64 points, 70%"), pending as `quiz grade` shows it; `--json` adds `overall`; files of different sittings or bundles exit `2`; no overall pass mark. Written into COMMANDS.md, `quiz bundle grade`. (10c)

**Decided by the owner on 2026-11-24, as recommended.**

**G5. The styled guide.** **Recommendation:** a small renderer of fullmark's own over the Markdown parser the CLI already loads, loaded only by `guide` and `agent-guide`; `$PAGER`, else `less -R`; byte for byte the Markdown when not a terminal, with `--plain` or `NO_COLOR`; the Vietnamese guide unchanged. Written into COMMANDS.md, `quiz guide`. (10d)

**Decided by the owner on 2026-11-24, as recommended.**

**G6. The filters.** **Recommendation:** the proposal's grammar and fields as written, `--sort` and `--names` included, moved into COMMANDS.md under `quiz library list`; the proposal says "adopted for 1.5". (10e)

**Decided by the owner on 2026-11-24, as recommended.**

**G7. `quiz bundle grade` with a paper missing.** Under `free` and `level` the learner may send the files of some papers only. **Recommendation:** a paper with no results among the files counts as not taken (0 of its points) in the overall line, and stderr names it, so the overall is always over the whole course; `--json` lists it with `"taken": false`. Written into COMMANDS.md, `quiz bundle grade`. (10c)

**Decided by the owner on 2026-11-24, as recommended.**

**G8. What "byte-identical" means for code that moves inside a runtime.** Moving code between modules changes a minified runtime's bytes even when nothing behaves differently. **Recommendation:** the CLI's output, every non-page golden, and every page outside its inline scripts stay byte-identical; a page may change only in an inline script and its CSP hash, checked with those set aside; each runtime's gzipped size may grow by at most 256 bytes, reported before and after. Written into this step's Rules. (10a)

**Decided by the owner on 2026-11-24, as recommended.**

**G9. Non-page goldens that report a page.** A page whose inline script changes (G8) changes the size the CLI prints for it and the hash of a commit that holds it. **Recommendation:** allow exactly these: a reported size may change by the page's own size change, and a commit hash may change when its commit holds pages changed as G8 allows; each checked by script. Written into this step's Rules. (10a)

**Decided by the owner on 2026-11-24, as recommended.**

**G10. `bundle grade` writes each paper's report.** **Recommendation:** keep it, since "graded as `quiz grade` grades it" includes the report (and, with `--json`, the `-grades.json` template); written into COMMANDS.md; a `--no-report` can come later. (10c)

**Decided by the owner on 2026-11-24, as recommended.**

**G11. A missing paper's points when it draws from a bank.** **Recommendation:** accept counting all its questions' points: the only total known without a results file. (10c)

**Decided by the owner on 2026-11-24, as recommended.**

**G12. Does a one-part attempt count as a paper's result?** **Recommendation:** no, as the design says (step 9, G40): only a submit of the whole paper or its bank draw is a paper's result, in the page's record and in `bundle grade`, as unlocking already does (step 9, G31); fixed in 10b with a test each. (10b)

**Decided by the owner on 2026-11-24, as recommended.**

**G13. An `exam` sitting reloaded with one paper's saved attempt gone.** After a reload the lost paper was at its start, so Submit all could not end the sitting and Start dropped the other papers' results. **Recommendation:** a paper of a running `exam` sitting with no saved attempt counts as started at the sitting's start, with no answers (the deadline is absolute), so Submit all and the deadline end the sitting whole. Written into TECHNICAL_DESIGN.md, "The exam sitting". (10e)

**Decided by the owner on 2026-11-24, as recommended.**

**G14. A bundle page whose bundle runtime is missing when it loads.** The page was blank; and `bundle build` said "the page runtime is missing" when another file was. **Recommendation:** the page shows one plain line in its language, that the course's runtime is missing and the page should be built again; `bundle build` names the missing file. Written into TECHNICAL_DESIGN.md, "Bundles, as built in 1.4". (10e)

**Decided by the owner on 2026-11-24, as recommended.**

**G15. What a paper's home row says after a one-part attempt.** The row showed the one-part attempt's score as the paper's, against the overall card. **Recommendation:** the row keeps the paper's last whole result and, when a one-part attempt is newer, adds it on a second line ("Part 2 · 60%"). Written into TECHNICAL_DESIGN.md, "Bundle home". (10e)

**Decided by the owner on 2026-11-24, as recommended.**

**G16. The header of a filtered `quiz library list`.** **Recommendation:** "1 of 3 quizzes · 7 attempts · lib", the attempts of the quizzes shown; with no terms as before. Written into COMMANDS.md, `quiz library list`. (10f)

**Decided by the owner on 2026-11-24, as recommended.**

**G17. What Tab completes for a `library list` term.** **Recommendation:** what 10e built: the field names with their colon, `-field:` after a dash, `--sort`'s fields; no values. Written into COMMANDS.md, "What Tab completes". (10e, built)

**Decided by the owner on 2026-11-24, as recommended.**

**G18. A paper whose only attempt in the sitting is one part.** **Recommendation:** its home row reads "Not started" over the part's score, and its ring is not the done disc until a whole submit exists. Written into TECHNICAL_DESIGN.md, "Bundle home". (10f)

**Decided by the owner on 2026-11-24, as recommended.**

G19 (a Retry missed on the home row) needed no decision: the design already says it.

**G20. COMMANDS.md's `--names` example named a command that does not exist.** **Recommendation:** a loop over `quiz library share`, and `--names` said to be for scripts. Written into COMMANDS.md; `skill/SKILL.md` follows it if it names `library shelf`. (10f)

**Decided by the owner on 2026-11-24, as recommended.**
