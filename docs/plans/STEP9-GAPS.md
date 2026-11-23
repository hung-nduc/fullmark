# Step 9: decided gaps

Every gap of step 9 the owner has decided, in number order, as it stood when decided; the decisions themselves are written into `docs/design/` when the slice that needs them is briefed, and the design wins over anything here. The plan is [STEP9.md](STEP9.md). Step 9 numbers its gaps from G1.

**G8. How the learner moves between papers.** The page already has a docked top bar and the right-hand sidebar (the map, the materials). Three ways, and the recommended mix, are drawn as the Bundle boards on the Design canvas (row "Bundle: moving between papers"; [docs/mockup/README.md](../mockup/README.md)), each in the three modes, wide and on a phone:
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
