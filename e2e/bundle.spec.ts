import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { noViolations, PHONE, root, run, watch } from "./helpers";

/**
 * A bundle page (QUIZ_SYNTAX.md, section 11; step 9, slices 9a and 9b): the course's home, moving between papers, the
 * materials, the clocks under `free`, unlocking under `level`, a phone, a large course. Each paper is exported on its
 * own, and `quiz grade` on each file gives the score the page showed.
 */
const BUILT_AT = "2026-11-23T10:00:00+07:00";

const fileUrl = (dir: string, name: string) => `file:///${join(dir, name).replaceAll("\\", "/")}`;

/** The course copied into a folder of its own (with a `.git`, which stops the search for fullmark.toml), built. */
function course(
  mode: "free" | "level" | "exam" = "free",
  edit?: (dir: string) => void,
): { dir: string; url: string; alone: string } {
  const dir = mkdtempSync(join(tmpdir(), "fm-bundle-"));
  execFileSync(process.execPath, ["-e", `require("fs").mkdirSync(${JSON.stringify(join(dir, ".git"))})`]);
  cpSync(join(root, "examples", "course"), dir, { recursive: true });
  edit?.(dir);
  run(dir, "bundle", "build", `${mode}.yaml`, "--built-at", BUILT_AT);
  // the first paper alone, as `quiz build` writes it
  run(dir, "build", "01-waves.md", "--built-at", BUILT_AT);
  return { dir, url: fileUrl(dir, `${mode}.html`), alone: fileUrl(dir, "01-waves.html") };
}

const home = (page: Page): Locator => page.locator(".fm-home");
const row = (page: Page, id: string): Locator => page.locator(`label.fm-home-row[data-paper="${id}"]`);
const detail = (page: Page): Locator => page.locator("[data-detail]");
const paper = (page: Page, id: string): Locator => page.locator(`section.fm-quiz[data-quiz="${id}"]`);
const shown = (page: Page): Locator => page.locator("section.fm-quiz:not([hidden])");
const card = (section: Locator, id: string): Locator => section.locator(`article[data-qid="${id}"]`);
/** A paper's card on the finished course (Home 3's). */
const finished = (page: Page, id: string): Locator => page.locator(`article.fm-home-card[data-paper="${id}"]`);

/** One answer: a choice by its text (or its place), text to type. */
type Step = { id: string; pick?: (string | number)[]; type?: string };

/** The papers answered right, for `level`'s 80%. */
const WAVES: Step[] = [
  { id: "freq", type: "2" },
  { id: "sinusoid", pick: ["inverse of its frequency"] },
  { id: "omega", pick: [0] },
  { id: "first-note", type: "200" },
  { id: "second-note", pick: ["400 Hz", "shorter"] },
  { id: "second-period", type: "0.0025" },
  { id: "unit", pick: ["Hertz"] },
];
const SPECTRA: Step[] = [
  { id: "strongest", pick: ["At 50 Hz"] },
  { id: "count", type: "2" },
  { id: "meaning", pick: ["which frequencies"] },
  { id: "convolution", pick: [0] },
  { id: "which-transform", type: "Fourier" },
  { id: "wide", type: "wide" },
];
/** The rapid drill: one question at a time, each moved on from with Next. */
const DRILL: Step[] = [
  { id: "period", type: "0.1" },
  { id: "periodic", pick: ["cosine"] },
  { id: "hertz", type: "Hz" },
  { id: "lti", pick: ["convolution", "derivative"] },
  { id: "square", pick: [1] },
  { id: "shift", type: "time shift" },
];

async function pick(q: Locator, choice: string | number): Promise<void> {
  const choices = q.locator(".fm-choice");
  await (typeof choice === "number" ? choices.nth(choice) : choices.filter({ hasText: choice })).click();
}

async function answer(section: Locator, steps: Step[]): Promise<void> {
  for (const s of steps) {
    const q = card(section, s.id);
    for (const c of s.pick ?? []) await pick(q, c);
    if (s.type !== undefined) await q.locator("input.fm-text, input.fm-blank").first().fill(s.type);
  }
}

async function answerRapid(section: Locator, steps: Step[]): Promise<void> {
  for (const [i, step] of steps.entries()) {
    const open = section.locator(".fm-rapid article.fm-question");
    await expect(open).toHaveAttribute("data-qid", step.id);
    for (const c of step.pick ?? []) await pick(open, c);
    if (step.type !== undefined) await open.locator("input[type=text]").first().fill(step.type);
    await section.locator("[data-action=rapid-next]").click();
    if (i < steps.length - 1) await expect(open).not.toHaveAttribute("data-qid", step.id);
  }
}

/** Submits the paper on show as a learner does: Submit in the bar, then in the dialog. */
async function submit(section: Locator): Promise<void> {
  await section.locator(".fm-topbar [data-action=submit]").click();
  await section.locator("dialog[data-submit-dialog] [data-action=confirm-submit]").click();
  await expect(section).toHaveAttribute("data-phase", "submitted");
}

/** Chooses a paper on the home and starts it (the whole paper, or the part already chosen). */
async function startFromHome(page: Page, id: string): Promise<Locator> {
  await row(page, id).click();
  await detail(page).locator("[data-action=start]").click();
  const section = paper(page, id);
  await expect(section).toBeVisible();
  await expect(section).toHaveAttribute("data-phase", "answering");
  return section;
}

/** Exports the paper's results, grades the file with `quiz grade`, and checks every question and the score. */
async function gradeMatches(page: Page, section: Locator, dir: string, quizFile: string): Promise<string> {
  const results = await section.locator(".fm-result").evaluateAll((els) =>
    els.map((el) => ({
      id: el.getAttribute("data-qid") ?? "",
      status: el.getAttribute("data-status") ?? "",
      earned: Number(el.getAttribute("data-earned")),
    })),
  );
  const total = section.locator(".fm-total");
  const earned = Number(await total.getAttribute("data-earned"));
  const points = Number(await total.getAttribute("data-points"));
  const download = page.waitForEvent("download");
  await section.getByRole("button", { name: "Download results" }).click();
  const file = await download;
  const name = file.suggestedFilename();
  await file.saveAs(join(dir, name));
  const out = JSON.parse(run(dir, "grade", name, "--quiz", quizFile, "--json").split("\n")[0] ?? "");
  const report = JSON.parse(readFileSync(join(dir, out.report ?? ""), "utf8"));
  const cli = new Map(
    (report.questions as { id: string; status: string; earned: number | null }[]).map((q) => [q.id, q]),
  );
  expect(results.length).toBeGreaterThan(0);
  for (const r of results) {
    expect(cli.get(r.id)?.status, `status of ${r.id}`).toBe(r.status);
    expect(cli.get(r.id)?.earned ?? 0, `points of ${r.id}`).toBeCloseTo(r.earned, 6);
  }
  expect(report.score.earned).toBeCloseTo(earned, 6);
  expect(report.score.points).toBeCloseTo(points, 6);
  return name;
}

test("a free course: the home, each paper taken from it and exported, and quiz grade gives the page's score", async ({
  page,
}) => {
  const { dir, url } = course("free");
  const seen = watch(page);
  await page.goto(url);
  expect(await page.title()).toBe("Signals, course 1: free");
  // the home, and no paper's own start screen
  await expect(home(page)).toBeVisible();
  await expect(page.locator("section.fm-quiz:not([hidden])")).toHaveCount(0);
  await expect(page.locator("[data-action=start]")).toHaveCount(1);
  await expect(row(page, "waves")).toHaveAttribute("data-checked", "true");
  await expect(detail(page)).toHaveAttribute("data-detail", "waves");
  await expect(home(page).locator(".fm-home-papers-head")).toContainText("0 of 3 submitted");
  await noViolations(page);

  // paper 1, the whole paper: Start goes straight into the questions, its fragment in the address
  const waves = await startFromHome(page, "waves");
  expect(new URL(page.url()).hash).toBe("#waves");
  await expect(waves.locator(".fm-status [data-seg=paper]")).toHaveText("Paper 1 of 3, Waves and signals");
  await expect(waves.locator(".fm-status [data-seg=part]")).toHaveText("Part 1 of 2, Periods and frequencies");
  await answer(waves, WAVES.slice(0, 3));
  // the Course button returns to the home; the paper is open there, with its banner
  await waves.locator("[data-action=course]").click();
  await expect(home(page)).toBeVisible();
  expect(new URL(page.url()).hash).toBe("");
  await expect(home(page).locator("[data-banner]")).toContainText("Paper 1 · Waves and signals · 3 of 7 answered");
  await expect(row(page, "waves").locator(".fm-home-state")).toHaveText("3 of 7 answered");
  await home(page).locator("[data-banner] button").click();
  await expect(waves).toBeVisible();
  await expect(card(waves, "freq").locator("input.fm-text")).toHaveValue("2");
  await answer(waves, WAVES.slice(3));
  await submit(waves);
  const wavesFile = await gradeMatches(page, waves, dir, "01-waves.md");
  await noViolations(page);

  // paper 2, no parts: an image and maths
  await waves.locator("[data-action=course]").click();
  await expect(row(page, "waves").locator(".fm-home-state")).toHaveText("Submitted · 100%");
  const spectra = await startFromHome(page, "spectra");
  await expect(spectra.locator("img")).toHaveCount(1);
  await answer(spectra, SPECTRA);
  await submit(spectra);
  const spectraFile = await gradeMatches(page, spectra, dir, "02-spectra.md");

  // paper 3, the rapid drill: the last answer submits at once
  await spectra.locator("[data-action=course]").click();
  const drill = await startFromHome(page, "drill");
  await answerRapid(drill, DRILL);
  await expect(drill).toHaveAttribute("data-phase", "submitted");
  const drillFile = await gradeMatches(page, drill, dir, "03-drill.md");

  // each export carries the bundle: the one hash, the one sitting
  const stamps = [wavesFile, spectraFile, drillFile].map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")).bundle);
  expect(stamps[0].hash).toMatch(/^[0-9a-f]{64}$/);
  expect(stamps[1]).toEqual(stamps[0]);
  expect(stamps[2]).toEqual(stamps[0]);
  expect(stamps[0].sitting).toMatch(/^[a-z0-9]{16}$/);
  const checked = JSON.parse(run(dir, "bundle", "check", "free.yaml", "--json").trim().split("\n").at(-1) ?? "");
  expect(checked.bundle.hash).toBe(stamps[0].hash);

  // the finished course (G18, G35): the Course card, then a card per paper with its map
  await drill.locator("[data-action=course]").click();
  await expect(home(page).locator(".fm-home-papers-head")).toContainText("3 of 3 submitted");
  const overall = home(page).locator("[data-overall]");
  await expect(overall).toContainText("Every paper is submitted");
  await expect(overall.locator("[data-cell=papers]")).toHaveText("3 of 3 submitted");
  await expect(overall.locator("[data-action]")).toHaveCount(0);
  // `quiz bundle grade` on the three exported files gives the overall card's score (10c)
  const total = overall.locator(".fm-total");
  const cli = JSON.parse(
    run(dir, "bundle", "grade", "free.yaml", wavesFile, spectraFile, drillFile, "--json").trim().split("\n").at(-1) ??
      "",
  );
  expect(cli.overall.earned).toBeCloseTo(Number(await total.getAttribute("data-earned")), 6);
  expect(cli.overall.possible).toBeCloseTo(Number(await total.getAttribute("data-points")), 6);
  expect(cli.overall.pending).toBeCloseTo(Number(await total.getAttribute("data-pending")), 6);
  expect(cli.overall.percent).toBe(Number(await total.getAttribute("data-percent")));
  expect(cli.papers.map((p: { taken: boolean }) => p.taken)).toEqual([true, true, true]);
  await expect(page.locator(".fm-home-row")).toHaveCount(0);
  await expect(page.locator(".fm-home-card")).toHaveCount(3);
  await expect(finished(page, "waves").locator("[data-cell]")).toHaveCount(7);
  await noViolations(page);
  // Review opens a submitted paper's results; a square opens its review at that question
  await finished(page, "waves").locator("[data-action=review]").click();
  await expect(paper(page, "waves")).toBeVisible();
  await expect(paper(page, "waves").locator(".fm-total")).toBeVisible();
  await paper(page, "waves").locator("[data-action=course]").click();
  await finished(page, "spectra").locator('[data-cell="count"]').click();
  await expect(paper(page, "spectra")).toBeVisible();
  await expect(card(paper(page, "spectra"), "count")).toBeInViewport();
  await paper(page, "spectra").locator("[data-action=course]").click();
  // Take again starts the paper at once, in a new sitting, and the home returns to the split list (G36)
  await finished(page, "waves").locator("[data-action=take-again]").click();
  await expect(paper(page, "waves")).toHaveAttribute("data-phase", "answering");
  await paper(page, "waves").locator("[data-action=course]").click();
  await expect(row(page, "waves").locator(".fm-home-state")).toHaveText("0 of 7 answered");
  await expect(home(page).locator("[data-overall]")).toHaveCount(0);

  await noViolations(page);
  expect(seen.problems).toEqual([]);
  expect(seen.requests).toEqual([]);
});

test("the home's actions: Start part N, Continue, Start over, and the keyboard", async ({ page }) => {
  const { url } = course("free");
  await page.goto(url);
  // the rows are a radio group: the arrow keys choose a paper
  await row(page, "waves").locator("input").focus();
  await page.keyboard.press("ArrowDown");
  await expect(detail(page)).toHaveAttribute("data-detail", "spectra");
  await page.keyboard.press("ArrowUp");
  await expect(detail(page)).toHaveAttribute("data-detail", "waves");
  // one part
  await detail(page).locator("label.fm-part").filter({ hasText: "Part 2" }).click();
  const start = detail(page).locator("[data-action=start]");
  await expect(start).toHaveText("Start part 2");
  await start.focus();
  await page.keyboard.press("Enter");
  const waves = paper(page, "waves");
  await expect(waves).toBeVisible();
  await expect(waves.locator("article.fm-question")).toHaveCount(4);
  await expect(card(waves, "first-note")).toBeVisible();
  await answer(waves, [{ id: "first-note", type: "200" }]);
  // Continue from the home
  await waves.locator("[data-action=course]").click();
  await expect(detail(page).locator("[data-action=continue]")).toBeVisible();
  await detail(page).locator("[data-action=continue]").click();
  await expect(card(waves, "first-note").locator("input.fm-text")).toHaveValue("200");
  // Start over asks first, and the paper is offered afresh
  await waves.locator("[data-action=course]").click();
  await detail(page).locator("[data-action=start-over]").click();
  await detail(page).locator("[data-action=confirm-start-over]").click();
  await expect(row(page, "waves").locator(".fm-home-state")).toHaveText("Not started");
  await expect(detail(page).locator("[data-action=start]")).toHaveText("Start");
});

test("a paper's row keeps its last whole submit, and a newer one-part attempt adds a second line (step 10, G15)", async ({
  page,
}) => {
  const { url } = course("free");
  await page.goto(url);
  const state = row(page, "waves").locator(".fm-home-state");
  const waves = await startFromHome(page, "waves");
  await answer(waves, WAVES);
  await submit(waves);
  await waves.locator("[data-action=course]").click();
  // the whole paper only: its result, no second line
  await expect(state).toHaveText(/^Submitted · \d+%$/);
  await expect(state.locator(".fm-home-part")).toHaveCount(0);
  const wholeText = ((await state.textContent()) ?? "").trim();
  const pass = await state.getAttribute("data-pass");
  // Take again, then Part 2 alone with nothing answered: 0%
  await detail(page).locator("[data-action=take-again]").click();
  await detail(page).locator("label.fm-part").filter({ hasText: "Part 2" }).click();
  await detail(page).locator("[data-action=start]").click();
  await submit(paper(page, "waves"));
  await paper(page, "waves").locator("[data-action=course]").click();
  // the row says the whole result first, the part's score under it, and the pass colour is the whole's
  await expect(state.locator("span").first()).toHaveText(wholeText);
  await expect(state.locator(".fm-home-part")).toHaveText("Part 2 · 0%");
  expect(await state.getAttribute("data-pass")).toBe(pass);
  // the row's accessible name carries both lines
  await expect(row(page, "waves").locator("input")).toHaveAccessibleName(/Submitted · \d+%.*Part 2 · 0%/);
  await noViolations(page);
});

test("a paper whose only attempt is one part reads Not started over the part's score, its ring not the done disc (step 10, G18)", async ({
  page,
}) => {
  const { url } = course("free");
  await page.goto(url);
  const state = row(page, "waves").locator(".fm-home-state");
  // Part 2 alone with nothing answered: 0%
  await detail(page).locator("label.fm-part").filter({ hasText: "Part 2" }).click();
  await detail(page).locator("[data-action=start]").click();
  await submit(paper(page, "waves"));
  await paper(page, "waves").locator("[data-action=course]").click();
  await expect(state.locator("span").first()).toHaveText("Not started");
  await expect(state.locator(".fm-home-part")).toHaveText("Part 2 · 0%");
  expect(await state.getAttribute("data-pass")).toBeNull();
  // the ring is not the done disc, and the paper is not counted as submitted
  await expect(row(page, "waves").locator("svg.fm-ring")).not.toHaveAttribute("data-done", "true");
  await expect(row(page, "waves").locator("svg.fm-ring [data-done]")).toHaveCount(0);
  await expect(home(page)).not.toContainText("1 of 3 submitted");
  // the row's accessible name says both
  await expect(row(page, "waves").locator("input")).toHaveAccessibleName(/Not started.*Part 2 · 0%/);
  await noViolations(page);
});

test("moving between papers: the paper list, P, a square of another paper, a fragment and Back", async ({ page }) => {
  const { url } = course("free");
  await page.goto(url);
  const spectra = await startFromHome(page, "spectra");
  await spectra.locator("[data-action=course]").click();
  const waves = await startFromHome(page, "waves");
  // the map is the sidebar, open on a wide screen; the paper list sits at its top
  const side = waves.locator(".fm-side");
  await expect(side).toBeVisible();
  const list = side.locator("[data-action=papers]");
  await expect(list).toContainText("Paper 1 of 3 · 0 of 7 answered");
  // P opens the list, the focus on the paper shown
  await page.keyboard.press("p");
  await expect(list).toHaveAttribute("aria-expanded", "true");
  await expect(side.locator(".fm-plist-option[aria-current=true]")).toBeFocused();
  await expect(side.locator(".fm-plist-option[aria-current=true]")).toContainText("you are here");
  await noViolations(page);
  // Esc closes the list only
  await page.keyboard.press("Escape");
  await expect(list).toHaveAttribute("aria-expanded", "false");
  await expect(list).toBeFocused();
  await expect(side).toBeVisible();
  // choosing a paper changes only which map shows
  await list.click();
  await side.locator(".fm-plist-option[data-paper=spectra]").click();
  await expect(list).toContainText("Paper 2 of 3");
  await expect(waves).toBeVisible();
  // a square opens its question, in that paper
  await side.locator('[data-cell="meaning"]').click();
  await expect(spectra).toBeVisible();
  expect(new URL(page.url()).hash).toBe("#spectra");
  await expect(card(spectra, "meaning").locator("input").first()).toBeFocused();
  // Back returns to the paper before, then to the home
  await page.goBack();
  await expect(waves).toBeVisible();
  await page.goBack();
  await expect(home(page)).toBeVisible();
  // the list's foot is the course's home
  await page.goForward();
  await expect(waves).toBeVisible();
  await side.locator("[data-action=papers]").click();
  await side.locator("[data-action=course-home]").click();
  await expect(home(page)).toBeVisible();
  // a link opens a paper
  await page.goto(`${url}#spectra`);
  await expect(spectra).toBeVisible();
  await expect(spectra.locator(".fm-status [data-seg=paper]")).toHaveText(
    "Paper 2 of 3, Spectra and the Fourier transform",
  );
});

test("one set of materials, on a paper and on the home", async ({ page }) => {
  const { url } = course("free");
  await page.goto(url);
  await detail(page).locator("[data-action=materials]").click();
  const dialog = page.locator("dialog.fm-materials-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".fm-chip")).toHaveCount(1);
  await expect(dialog).toContainText("Formula sheet");
  await dialog.locator("[data-action=close-materials]").click();
  for (const id of ["waves", "spectra"]) {
    const section = await startFromHome(page, id);
    await expect(section.locator(".fm-side .fm-chip")).toHaveText(["Formula sheet"]);
    await section.locator("[data-action=course]").click();
  }
  // the sheets are carried once: by the first paper only
  const data = JSON.parse((await page.locator("#fm-data").textContent()) ?? "{}");
  expect(data.quizzes.map((q: { materials?: unknown[] }) => q.materials?.length ?? 0)).toEqual([1, 0, 0]);
});

test("a timed paper keeps running while another is open, and is submitted when its time runs out", async ({ page }) => {
  const { url } = course("free", (dir) => {
    const file = join(dir, "01-waves.md");
    writeFileSync(file, readFileSync(file, "utf8").replace("profile: exam\n", "profile: exam\ntime_limit: 2m\n"));
  });
  await page.clock.install({ time: new Date("2026-11-24T09:00:00+07:00") });
  await page.goto(url);
  await expect(detail(page).locator(".fm-tile").nth(1)).toContainText("2 min");
  const waves = await startFromHome(page, "waves");
  await answer(waves, WAVES.slice(0, 1));
  await waves.locator("[data-action=course]").click();
  await page.clock.runFor(30_000);
  await expect(row(page, "waves").locator(".fm-home-state")).toHaveText("1 of 7 answered · 01:30 left");
  const spectra = await startFromHome(page, "spectra");
  await page.clock.runFor(95_000);
  await expect(paper(page, "waves")).toHaveAttribute("data-phase", "submitted");
  // the learner stays where they are
  await expect(spectra).toBeVisible();
  await expect(spectra).toHaveAttribute("data-phase", "answering");
  await spectra.locator("[data-action=course]").click();
  await expect(row(page, "waves").locator(".fm-home-state")).toHaveText(/^Submitted · \d+%$/);
  await row(page, "waves").click();
  await detail(page).locator("[data-action=review]").click();
  await expect(paper(page, "waves").locator("[data-notice=timed-out]")).toBeVisible();
});

test("level: each paper opens at 80% on the one before, to the last paper", async ({ page }) => {
  const { url } = course("level");
  await page.goto(url);
  await expect(row(page, "spectra")).toHaveAttribute("data-locked", "true");
  await expect(row(page, "spectra")).toContainText("Opens at 80% on Waves and signals");
  // a locked paper can be chosen, to see what comes; it says what opens it and cannot start
  await row(page, "spectra").click();
  await expect(detail(page).locator("[data-locked-note]")).toHaveText("Opens at 80% on Waves and signals");
  await expect(detail(page).locator("[data-action=start]")).toHaveCount(0);
  await expect(home(page).locator("section.fm-rules")).toContainText(
    "A paper opens when you score 80% on the one before it.",
  );
  await noViolations(page);
  // a link to a locked paper opens the home on it
  await page.goto(`${url}#drill`);
  await expect(detail(page)).toHaveAttribute("data-detail", "drill");
  // a score under 80% opens nothing
  const waves = await startFromHome(page, "waves");
  await answer(waves, WAVES.slice(0, 2));
  await submit(waves);
  await waves.locator("[data-action=course]").click();
  await expect(row(page, "spectra")).toHaveAttribute("data-locked", "true");
  // taken again, right: the next paper opens
  await row(page, "waves").click();
  await detail(page).locator("[data-action=take-again]").click();
  const again = await startFromHome(page, "waves");
  await answer(again, WAVES);
  await submit(again);
  await again.locator("[data-action=course]").click();
  await expect(row(page, "spectra")).not.toHaveAttribute("data-locked", "true");
  const spectra = await startFromHome(page, "spectra");
  await answer(spectra, SPECTRA);
  await submit(spectra);
  await spectra.locator("[data-action=course]").click();
  const drill = await startFromHome(page, "drill");
  await answerRapid(drill, DRILL);
  await expect(drill).toHaveAttribute("data-phase", "submitted");
  // the finished course; a lower retake (Take again on its card starts it at once) never relocks
  await drill.locator("[data-action=course]").click();
  await expect(home(page).locator("[data-overall]")).toContainText("Every paper is submitted");
  await expect(finished(page, "waves").locator(".fm-home-state")).toHaveAttribute("data-pass", "true");
  await finished(page, "waves").locator("[data-action=take-again]").click();
  const low = paper(page, "waves");
  await expect(low).toHaveAttribute("data-phase", "answering");
  await submit(low);
  await low.locator("[data-action=course]").click();
  await expect(page.locator(".fm-home-row[data-locked]")).toHaveCount(0);
  await expect(home(page).locator(".fm-home-papers-head")).toContainText("3 of 3 submitted");
});

test.describe("on a phone", () => {
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

  test("the chosen row opens in place; the map takes the screen below the bar, with Back", async ({ page }) => {
    const { url } = course("free");
    await page.goto(url);
    // expand: the detail sits under its row, with the course's first rule as its third
    await row(page, "spectra").click();
    const item = page.locator(".fm-home-item").filter({ has: row(page, "spectra") });
    await expect(item.locator("[data-detail=spectra]")).toBeVisible();
    await expect(item.locator(".fm-rule")).toHaveCount(3);
    await noViolations(page);
    const spectra = await startFromHome(page, "spectra");
    await spectra.locator("[data-action=sidebar]").click();
    const side = spectra.locator(".fm-side");
    await expect(side).toBeVisible();
    await expect(side.locator("[data-action=papers]")).toBeVisible();
    await expect(side.locator(".fm-back")).toHaveText("Back to question 1");
    const bar = await spectra.locator(".fm-dock").boundingBox();
    const box = await side.boundingBox();
    expect(Math.round(box?.y ?? 0)).toBeGreaterThanOrEqual(Math.floor((bar?.y ?? 0) + (bar?.height ?? 0)) - 1);
    await noViolations(page);
    await side.locator(".fm-back").click();
    await expect(side).toHaveCount(0);
    // the Course button is an icon at the bar's left
    await spectra.getByRole("button", { name: "Course" }).click();
    await expect(home(page)).toBeVisible();
  });
});

/** The large course of the canvas (G20): nine papers, long titles, one paper of 72 questions in 9 parts. */
function largeCourse(): string {
  const dir = mkdtempSync(join(tmpdir(), "fm-bundle-large-"));
  mkdirSync(join(dir, ".git"));
  const shape = [
    {
      size: 72,
      parts: 9,
      title: "Diagnostic technology: ultrasound, X-ray, computed tomography and magnetic resonance",
    },
    { size: 30, parts: 0, title: "Radiation protection and the ALARA principle in clinical practice" },
    { size: 24, parts: 3, title: "Nuclear medicine: radiopharmaceuticals" },
    { size: 20, parts: 0, title: "Image quality" },
    { size: 18, parts: 2, title: "Contrast agents and their safety" },
    { size: 16, parts: 0, title: "Doppler ultrasound" },
    { size: 15, parts: 0, title: "Mammography screening programmes and their statistics" },
    { size: 14, parts: 2, title: "Interventional radiology" },
    { size: 10, parts: 0, title: "Quality assurance" },
  ];
  const names = shape.map((p, i) => {
    const lines = ["---", `title: "${p.title}"`, `id: paper-${i + 1}`, "---", ""];
    const per = p.parts > 0 ? Math.ceil(p.size / p.parts) : p.size;
    for (let k = 0; k < p.size; k++) {
      if (p.parts > 0 && k % per === 0)
        lines.push(`# Part ${k / per + 1} of a long paper {id=part-${k / per + 1}}`, "");
      lines.push(
        `## Question ${k + 1}: which is right? {type=single id=q${k + 1}}`,
        "",
        "- [x] This one",
        "- [ ] That one",
        "",
      );
    }
    writeFileSync(join(dir, `paper-${i + 1}.md`), lines.join("\n"));
    return `paper-${i + 1}.md`;
  });
  writeFileSync(
    join(dir, "large.yaml"),
    `title: Medical imaging, full year\nmode: free\npapers: [${names.join(", ")}]\n`,
  );
  run(dir, "bundle", "build", "large.yaml", "--built-at", BUILT_AT);
  return fileUrl(dir, "large.html");
}

test("a large course: every paper listed, long names cut with the whole name kept, the columns scrolling", async ({
  page,
}) => {
  await page.goto(largeCourse());
  await expect(page.locator(".fm-home-row")).toHaveCount(9);
  const name = row(page, "paper-1").locator("strong.fm-cut");
  await expect(name).toHaveAttribute("title", /^Paper 1 · Diagnostic technology: .*magnetic resonance$/);
  expect(await name.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  // the whole name is in the row's accessible name
  await expect(row(page, "paper-1").locator("input")).toHaveAccessibleName(/magnetic resonance/);
  await expect(detail(page).locator("label.fm-part")).toHaveCount(10);
  const first = await startFromHome(page, "paper-1");
  const side = first.locator(".fm-side");
  await side.locator("[data-action=papers]").click();
  const menu = side.locator(".fm-plist-menu");
  await expect(menu.locator(".fm-plist-option")).toHaveCount(9);
  expect(await menu.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  await page.keyboard.press("Escape");
  // the map is the single quiz's: the paper's nine parts
  await expect(side.locator(".fm-map-part")).toHaveCount(9);
  await noViolations(page);
});

test("axe on the home, the open list and the map, light and dark", async ({ browser }) => {
  const { url } = course("level");
  for (const colorScheme of ["light", "dark"] as const) {
    const context = await browser.newContext({ colorScheme });
    const page = await context.newPage();
    await page.goto(url);
    await expect(home(page)).toBeVisible();
    await noViolations(page);
    const waves = await startFromHome(page, "waves");
    await waves.locator("[data-action=papers]").click();
    await expect(waves.locator(".fm-plist-menu")).toBeVisible();
    await noViolations(page);
    await context.close();
  }
});

test("the same quiz built alone and inside a bundle keeps two saved attempts apart", async ({ browser }) => {
  const { url, alone } = course("free");
  const context = await browser.newContext();
  const open = async (target: string) => {
    const page = await context.newPage();
    await page.goto(target);
    return page;
  };

  // alone: one answer
  const single = await open(alone);
  await single.locator("[data-action=start]").click();
  await card(paper(single, "waves"), "freq").locator("input.fm-text").fill("2");
  await single.close();

  // in the bundle: nothing in progress, though the same quiz was answered; its own answer is another
  const bundled = await open(url);
  await expect(bundled.locator("[data-banner]")).toHaveCount(0);
  const waves = await startFromHome(bundled, "waves");
  await card(waves, "freq").locator("input.fm-text").fill("3");
  await card(waves, "sinusoid").locator(".fm-choice").nth(1).click();
  await bundled.close();

  // each page resumes its own attempt
  const again = await open(alone);
  await expect(paper(again, "waves").locator("[data-resume]")).toContainText("1 of 7");
  await paper(again, "waves").locator("[data-action=continue]").click();
  await expect(card(paper(again, "waves"), "freq").locator("input.fm-text")).toHaveValue("2");
  await again.close();

  const back = await open(url);
  await expect(back.locator("[data-banner]")).toContainText("2 of 7 answered");
  await back.locator("[data-banner] button").click();
  await expect(card(paper(back, "waves"), "freq").locator("input.fm-text")).toHaveValue("3");
  await expect(shown(back)).toHaveCount(1);
  await context.close();
});

test("the exam course opens on its home too, every paper listed, What to take as information", async ({ page }) => {
  const { url } = course("exam");
  await page.goto(url);
  await expect(page.locator(".fm-home-row")).toHaveCount(3);
  await expect(detail(page).locator("input[type=radio]")).toHaveCount(0);
  await expect(detail(page).locator(".fm-home-parts li")).toHaveCount(2);
  await noViolations(page);
});

/** Submits the `exam` sitting from the paper on show: Submit all in the bar, then in the dialog. */
async function submitAll(page: Page): Promise<void> {
  await shown(page).locator(".fm-topbar [data-action=submit-all]").click();
  await page.locator("dialog[data-submit-dialog=sitting] [data-action=confirm-submit]").click();
  await expect(home(page)).toBeVisible();
}

test("exam: Start starts the sitting, one clock across the papers, a rapid paper left and returned to, Submit all", async ({
  page,
}) => {
  const { dir, url } = course("exam");
  const seen = watch(page);
  await page.clock.install({ time: new Date("2026-11-24T09:00:00+07:00") });
  await page.goto(url);
  await expect(home(page).locator(".fm-tile").nth(3)).toContainText("Time limit");
  await expect(home(page).locator(".fm-tile").nth(3)).toContainText("30 min");
  await expect(home(page).locator("section.fm-rules").last()).toContainText("30 minutes for all 3 papers");
  await expect(detail(page)).toContainText("Feedback after the sitting");
  // Start starts every paper at once and opens the first
  await detail(page).locator("[data-action=start]").click();
  const waves = paper(page, "waves");
  await expect(waves).toBeVisible();
  await expect(waves.locator(".fm-topbar [data-action=submit]")).toHaveCount(0);
  await expect(waves.locator(".fm-topbar [data-action=submit-all]")).toHaveText("Submit all");
  await expect(waves.locator(".fm-status [data-seg=time]")).toHaveText("Sitting 30:00 left");
  await answer(waves, WAVES.slice(0, 3));
  await page.clock.runFor(60_000);
  // the home: the running banner, every row on the sitting's clock
  await waves.locator("[data-action=course]").click();
  await expect(home(page).locator("[data-banner=sitting]")).toContainText("The sitting is running");
  await expect(home(page).locator("[data-banner=sitting]")).toContainText(
    /29:\d\d left of 30:00 · 3 of 19 answered across 3 papers/,
  );
  await expect(row(page, "spectra").locator(".fm-home-state")).toHaveText("0 of 6 answered · on the sitting's clock");
  // the rapid paper: no going back inside it; left and returned to, it opens on its current question
  await row(page, "drill").click();
  await detail(page).locator("[data-action=continue]").click();
  const drill = paper(page, "drill");
  await expect(drill.locator(".fm-status [data-seg=time]")).toHaveText(/^Sitting 29:\d\d left$/);
  await answerRapid(drill, DRILL.slice(0, 2));
  await drill.locator("[data-action=course]").click();
  await row(page, "drill").click();
  await detail(page).locator("[data-action=continue]").click();
  await expect(drill.locator(".fm-rapid article.fm-question")).toHaveAttribute("data-qid", "hertz");
  // its last question stays open: only Submit all ends the paper
  await answerRapid(drill, DRILL.slice(2));
  await expect(drill).toHaveAttribute("data-phase", "answering");
  await expect(drill.locator("[data-action=rapid-next]")).toBeDisabled();
  // a reload mid-sitting resumes with the time used
  await page.clock.runFor(30_000);
  await page.reload();
  // the fragment reopens the paper; its clock and the home's are the sitting's, with the time used
  await expect(drill.locator(".fm-status [data-seg=time]")).toHaveText(/^Sitting 28:\d\d left$/);
  await drill.locator("[data-action=course]").click();
  await expect(home(page).locator("[data-banner=sitting]")).toContainText(/2[89]:\d\d left of 30:00/);
  await home(page).locator("[data-banner=sitting] [data-action=continue]").click();
  await expect(shown(page).locator(".fm-status [data-seg=time]")).toHaveText(/^Sitting 28:\d\d left$/);
  // the dialog: each paper's counts and Go to the first, then the time left; Go to the first opens that paper
  await shown(page).locator(".fm-topbar [data-action=submit-all]").click();
  const dialog = page.locator("dialog[data-submit-dialog=sitting]");
  await expect(dialog.locator("h2")).toHaveText("Submit every paper?");
  await expect(dialog.locator("[data-paper=waves]")).toContainText("3 of 7 answered");
  await expect(dialog.locator("[data-paper=spectra]")).toContainText("0 of 6 answered");
  await expect(dialog.locator("[data-line=clock]")).toHaveText(/^2[89]:\d\d left on the clock$/);
  await noViolations(page);
  await dialog.locator("[data-paper=spectra] [data-go=unanswered]").click();
  await expect(paper(page, "spectra")).toBeVisible();
  await answer(paper(page, "spectra"), SPECTRA);
  await submitAll(page);
  // the overall card, Home 3's cards; each paper exported and graded gives its card's score
  const overall = home(page).locator("[data-overall]");
  await expect(overall).toContainText("The sitting is over");
  await expect(overall).toContainText("Overall");
  await expect(overall.locator("[data-cell=time]")).toContainText("/ 30:00");
  await expect(page.locator(".fm-home-card")).toHaveCount(3);
  await expect(page.locator(".fm-home-card [data-action=take-again]")).toHaveCount(0);
  await noViolations(page);
  let earned = 0;
  for (const [id, file] of [
    ["waves", "01-waves.md"],
    ["spectra", "02-spectra.md"],
    ["drill", "03-drill.md"],
  ] as const) {
    await finished(page, id).locator("[data-action=review]").click();
    const section = paper(page, id);
    await expect(section).toHaveAttribute("data-phase", "submitted");
    await expect(section.locator("[data-action=new-attempt]")).toHaveCount(0);
    await gradeMatches(page, section, dir, file);
    earned += Number(await section.locator(".fm-total").getAttribute("data-earned"));
    await section.locator("[data-action=course]").click();
  }
  expect(Number(await overall.locator(".fm-total").getAttribute("data-earned"))).toBeCloseTo(earned, 6);
  // the overall card's Download results writes the sitting file, and `quiz grade` gives each paper's score and, added, the card's
  const download = page.waitForEvent("download");
  await overall.getByRole("button", { name: "Download results" }).click();
  const sitting = await download;
  expect(sitting.suggestedFilename()).toMatch(/^exam-sitting-\d{8}-\d{6}\.json$/);
  await sitting.saveAs(join(dir, sitting.suggestedFilename()));
  const file = JSON.parse(readFileSync(join(dir, sitting.suggestedFilename()), "utf8"));
  expect(file.format).toBe("fullmark-sitting");
  expect(file.version).toBe(1);
  expect(file.results.map((r: { quizHash: string }) => r.quizHash)).toHaveLength(3);
  const graded = run(
    dir,
    "grade",
    sitting.suggestedFilename(),
    "--quiz",
    "01-waves.md",
    "--quiz",
    "02-spectra.md",
    "--quiz",
    "03-drill.md",
    "--json",
  )
    .split("\n")
    .filter((l) => l.startsWith("{"))
    .map((l) => JSON.parse(l));
  const papers = graded.filter((r) => r.status === "written");
  expect(papers).toHaveLength(3);
  expect(papers.reduce((n, r) => n + r.score.earned, 0)).toBeCloseTo(earned, 6);
  // Retry missed after the sitting is practice: the overall card does not change
  await finished(page, "waves").locator("[data-action=review]").click();
  await paper(page, "waves").locator("[data-action=retry-missed]").click();
  await paper(page, "waves").locator("[data-action=confirm-retry]").click();
  await expect(paper(page, "waves").locator(".fm-topbar [data-action=submit]")).toBeVisible();
  await paper(page, "waves").locator("[data-action=course]").click();
  expect(Number(await overall.locator(".fm-total").getAttribute("data-earned"))).toBeCloseTo(earned, 6);
  // Take the sitting again: back on the home with the sitting not started, every paper new; Start begins the clock
  await overall.locator("[data-action=sitting-again]").click();
  await expect(home(page).locator("[data-overall]")).toHaveCount(0);
  await expect(home(page).locator("[data-banner=sitting]")).toHaveCount(0);
  await expect(page.locator("section.fm-quiz:not([hidden])")).toHaveCount(0);
  await expect(detail(page).locator("[data-action=start]")).toBeVisible();
  await detail(page).locator("[data-action=start]").click();
  await expect(waves).toHaveAttribute("data-phase", "answering");
  await expect(card(waves, "freq").locator("input.fm-text")).toHaveValue("");
  expect(seen.problems).toEqual([]);
  expect(seen.requests).toEqual([]);
});

test("exam: when the time runs out every paper is submitted, with the timed-out note", async ({ page }) => {
  const { url } = course("exam");
  await page.clock.install({ time: new Date("2026-11-24T09:00:00+07:00") });
  await page.goto(url);
  await detail(page).locator("[data-action=start]").click();
  await answer(paper(page, "waves"), WAVES.slice(0, 2));
  await page.clock.runFor(30 * 60_000 + 2000);
  for (const id of ["waves", "spectra", "drill"])
    await expect(paper(page, id)).toHaveAttribute("data-phase", "submitted");
  await expect(paper(page, "waves").locator("[data-notice=timed-out]")).toBeVisible();
  await paper(page, "waves").locator("[data-action=course]").click();
  await expect(home(page).locator("[data-overall] [data-cell=time]")).toContainText("30:00 / 30:00");
});

/** A built bundle page without its bundle runtime: the page's second plain script, cut out of the file. */
function withoutBundleRuntime(dir: string, name: string): string {
  const html = readFileSync(join(dir, name), "utf8");
  const scripts = [...html.matchAll(/<script>[\s\S]*?<\/script>/g)];
  const last = scripts.at(-1);
  if (scripts.length !== 2 || last === undefined) throw new Error(`${name}: expected the page and bundle runtimes`);
  const cut = `${html.slice(0, last.index)}${html.slice((last.index ?? 0) + last[0].length)}`;
  writeFileSync(join(dir, `cut-${name}`), cut);
  return fileUrl(dir, `cut-${name}`);
}

test("a bundle page whose bundle runtime is missing says so in one line, in its language, never blank (step 10, G14)", async ({
  page,
}) => {
  const { dir, url } = course("free");
  const seen = watch(page);
  // the page with its runtimes: the home, as always
  await page.goto(url);
  await expect(home(page)).toBeVisible();
  // the same page with the bundle runtime cut out
  await page.goto(withoutBundleRuntime(dir, "free.html"));
  const line = page.locator("main.fm-bundle-missing h1");
  await expect(line).toHaveText("This course's page is incomplete: its runtime is missing. Build the course again.");
  await expect(page.locator("main.fm-bundle-missing h1")).toHaveCount(1);
  await expect(page.locator(".fm-quiz")).toHaveCount(0);
  await noViolations(page);
  // in Vietnamese
  run(dir, "bundle", "build", "free.yaml", "--ui-lang", "vi", "-o", "free-vi.html", "--built-at", BUILT_AT);
  await page.goto(withoutBundleRuntime(dir, "free-vi.html"));
  await expect(page.locator("main.fm-bundle-missing h1")).toHaveText(
    "Trang khóa học này chưa đầy đủ: thiếu phần mã chạy của khóa học. Hãy dựng lại khóa học.",
  );
  expect(seen.problems).toEqual([]);
});

test("exam: a paper's saved attempt gone after a reload, Submit all still ends the sitting whole (step 10, G13)", async ({
  page,
}) => {
  const { url } = course("exam");
  await page.clock.install({ time: new Date("2026-11-24T09:00:00+07:00") });
  await page.goto(url);
  await detail(page).locator("[data-action=start]").click();
  await answer(paper(page, "waves"), WAVES.slice(0, 2));
  await page.clock.runFor(60_000);
  // one paper's key gone when the page opens again, as a browser that dropped it would leave it (the page's own save
  // on leaving would write it back, so the key is removed before the page's scripts run)
  await page.addInitScript(() => {
    for (const key of Object.keys(localStorage)) {
      if (key.endsWith(":attempt") && key.includes("/spectra:")) localStorage.removeItem(key);
    }
  });
  await page.reload();
  // the lost paper is started at the sitting's start, on the one clock; the others keep their answers
  await expect(paper(page, "waves")).toBeVisible();
  await paper(page, "waves").locator("[data-action=course]").click();
  await expect(home(page).locator("[data-banner=sitting]")).toContainText("The sitting is running");
  await expect(row(page, "spectra").locator(".fm-home-state")).toHaveText("0 of 6 answered · on the sitting's clock");
  await expect(row(page, "waves").locator(".fm-home-state")).toHaveText("2 of 7 answered · on the sitting's clock");
  await row(page, "waves").click();
  await detail(page).locator("[data-action=continue]").click();
  await submitAll(page);
  await expect(home(page).locator("[data-overall]")).toContainText("The sitting is over");
  await expect(page.locator(".fm-home-card")).toHaveCount(3);
  for (const id of ["waves", "spectra", "drill"]) await expect(finished(page, id)).toBeVisible();
});

test("axe on the running sitting, its dialog and the finished course, light and dark", async ({ browser }) => {
  const { url } = course("exam");
  for (const colorScheme of ["light", "dark"] as const) {
    const context = await browser.newContext({ colorScheme });
    const page = await context.newPage();
    await page.goto(url);
    await detail(page).locator("[data-action=start]").click();
    await paper(page, "waves").locator("[data-action=course]").click();
    await expect(home(page).locator("[data-banner=sitting]")).toBeVisible();
    await noViolations(page);
    await home(page).locator("[data-banner=sitting] [data-action=submit-all]").click();
    await expect(page.locator("dialog[data-submit-dialog=sitting]")).toBeVisible();
    await noViolations(page);
    await page.locator("dialog[data-submit-dialog=sitting] [data-action=confirm-submit]").click();
    await expect(home(page).locator("[data-overall]")).toBeVisible();
    await noViolations(page);
    await context.close();
  }
});

test.describe("exam on a phone", () => {
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

  test("the sitting's clock in the bar, Submit all, and the finished course", async ({ page }) => {
    const { url } = course("exam");
    await page.goto(url);
    await row(page, "waves").click();
    await expect(page.locator("[data-detail]")).toContainText("One Submit");
    await page.locator("[data-detail] [data-action=start]").click();
    await expect(shown(page).locator("[data-compact]")).toContainText("Sitting 30:00 left");
    await submitAll(page);
    await expect(home(page).locator("[data-overall]")).toBeVisible();
    await expect(page.locator(".fm-home-card")).toHaveCount(3);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(390);
  });
});

test("the large course under exam: Start, the sitting across nine papers, Submit all, Home 3's cards", async ({
  page,
}) => {
  const url = largeExam();
  await page.goto(url);
  await detail(page).locator("[data-action=start]").click();
  await expect(shown(page).locator(".fm-status [data-seg=time]")).toHaveText("Sitting 1:30:00 left");
  await shown(page).locator(".fm-grid [data-cell]").first().click();
  await submitAll(page);
  await expect(page.locator(".fm-home-card")).toHaveCount(9);
  await expect(page.locator('.fm-home-card[data-paper="p9"] [data-cell]')).toHaveCount(72);
  await page.locator('.fm-home-card[data-paper="p9"] [data-cell="q40"]').click();
  await expect(paper(page, "p9")).toBeVisible();
  await expect(card(paper(page, "p9"), "q40")).toBeInViewport();
});

/** The canvas's large course (G20) under `exam`, 90 minutes: nine papers, one of 72 questions in 9 parts. */
function largeExam(): string {
  const dir = mkdtempSync(join(tmpdir(), "fm-bundle-large-exam-"));
  mkdirSync(join(dir, ".git"));
  const shape = [24, 40, 8, 18, 20, 15, 12, 10, 72];
  const parts = [4, 6, 0, 3, 3, 2, 2, 0, 9];
  const names = shape.map((size, i) => {
    const lines = ["---", `title: "Paper number ${i + 1} of the year"`, `id: p${i + 1}`, "profile: exam", "---", ""];
    const n = parts[i] ?? 0;
    const per = n > 0 ? Math.ceil(size / n) : size;
    for (let k = 0; k < size; k++) {
      if (n > 0 && k % per === 0) lines.push(`# Section ${k / per + 1} {id=s${k / per + 1}}`, "");
      lines.push(
        `## Which is right, question ${k + 1}? {type=single id=q${k + 1} tags=all}`,
        "",
        "- [x] This one",
        "- [ ] That one",
        "",
        "::: explanation",
        "This one is right, and the other one names the wrong thing.",
        ":::",
        "",
      );
    }
    writeFileSync(join(dir, `p${i + 1}.md`), lines.join("\n"));
    return `p${i + 1}.md`;
  });
  writeFileSync(
    join(dir, "large.yaml"),
    `title: Medical imaging, the sitting\nmode: exam\ntime_limit: 90m\npapers: [${names.join(", ")}]\n`,
  );
  run(dir, "bundle", "build", "large.yaml", "--built-at", BUILT_AT);
  return fileUrl(dir, "large.html");
}

/**
 * Retry missed across a course (step 11, slice 11c; G8 to G13): the finished course offers Retry N missed on its
 * overall card, each missed square can be left out and put back, and the practice runs, survives a reload and shows
 * its own card, while the overall card and every paper's card stay as they were.
 */
test.describe("Retry missed across a course", () => {
  /** Finishes the course in its mode, with misses: on waves the last four questions left, on drill two wrong. */
  async function finish(page: Page, mode: "free" | "level" | "exam"): Promise<void> {
    if (mode === "exam") {
      await detail(page).locator("[data-action=start]").click();
      await answer(paper(page, "waves"), WAVES.slice(0, 3));
      await paper(page, "waves").locator(".fm-topbar [data-action=submit-all]").click();
      await page.locator("dialog[data-submit-dialog=sitting] [data-action=confirm-submit]").click();
    } else {
      const waves = await startFromHome(page, "waves");
      // `level` opens the next paper at 80%: there, waves is answered whole and drill takes the misses
      await answer(waves, mode === "level" ? WAVES : WAVES.slice(0, 3));
      await submit(waves);
      await waves.locator("[data-action=course]").click();
      const spectra = await startFromHome(page, "spectra");
      await answer(spectra, SPECTRA);
      await submit(spectra);
      await spectra.locator("[data-action=course]").click();
      const drill = await startFromHome(page, "drill");
      await answerRapid(drill, [
        { id: "period", type: "5" },
        DRILL[1] as Step,
        { id: "hertz", type: "volts" },
        ...DRILL.slice(3),
      ]);
      await expect(drill).toHaveAttribute("data-phase", "submitted");
      await drill.locator("[data-action=course]").click();
    }
    await expect(home(page).locator("[data-overall]")).toBeVisible();
  }

  /** What the practice must leave as it was: the overall card and every paper's card, text and states. */
  const snapshot = (page: Page) =>
    page
      .locator(".fm-home [data-overall], .fm-home article.fm-home-card")
      .evaluateAll((els) =>
        els.map((el) => [
          el.querySelector(".fm-home-card-head, .fm-overall-row")?.textContent ?? "",
          [...el.querySelectorAll("[data-cell]")].map((c) => c.getAttribute("data-state")).join(","),
        ]),
      );

  for (const mode of ["free", "level", "exam"] as const) {
    test(`${mode}: finish, leave a square out, practise, reload, submit; the course's cards as before`, async ({
      page,
    }) => {
      const { url } = course(mode);
      await page.goto(url);
      await finish(page, mode);
      const before = await snapshot(page);
      const offer = home(page).locator("[data-action=retry-across]");
      const toggles = home(page).locator("[data-pick]");
      const n = await toggles.count();
      expect(n).toBeGreaterThan(1);
      await expect(offer).toHaveText(`Retry ${n} missed`);
      // a square left out: its mark, its name and the count follow
      const first = toggles.first();
      const left = (await first.getAttribute("data-pick")) ?? "";
      await expect(first).toHaveAccessibleName(/: in the retry$/);
      await first.click();
      await expect(first).toHaveAccessibleName(/: left out of the retry$/);
      await expect(first.locator("svg")).toHaveCount(0);
      await expect(offer).toHaveText(`Retry ${n - 1} missed`);
      await offer.click();
      const practice = paper(page, "_practice");
      await expect(practice).toBeVisible();
      await expect(practice).toHaveAttribute("data-phase", "answering");
      const cards = practice.locator("article.fm-question");
      await expect(cards).toHaveCount(n - 1);
      await expect(practice.locator(`article[data-qid="${left}"]`)).toHaveCount(0);
      await expect(cards.first().locator(".fm-question-number")).toHaveText(/^Paper \d · \d+$/);
      // untimed, no Submit all, no paper list
      await expect(practice.locator(".fm-status [data-seg=time]")).not.toContainText("left");
      await expect(practice.locator(".fm-topbar [data-action=submit-all]")).toHaveCount(0);
      // an answer, then a reload: the practice comes back with it
      const target = cards.first();
      const qid = (await target.getAttribute("data-qid")) ?? "";
      const choice = (await target.locator(".fm-choice").count()) > 0;
      if (choice) await target.locator(".fm-choice").first().click();
      else await target.locator("input.fm-text, input.fm-blank").first().fill("12");
      await page.reload();
      await expect(practice).toBeVisible();
      const again = practice.locator(`article[data-qid="${qid}"]`);
      if (choice) await expect(again.locator("input:checked")).toHaveCount(1);
      else await expect(again.locator("input.fm-text, input.fm-blank").first()).toHaveValue("12");
      await submit(practice);
      await expect(practice.locator(".fm-total-label")).toHaveText(/^Practice · \d+ of \d+ right$/);
      await expect(practice.locator("[data-action=export]")).toHaveCount(0);
      await expect(practice.locator("[data-action=new-attempt]")).toHaveCount(0);
      // by paper as parts, when it holds more than one paper's questions
      for (const title of await practice.locator(".fm-part-title").allTextContents())
        expect(title).toMatch(/^Paper \d · /);
      // back to the home: the practice ends, and the course is as it was
      await practice.locator("[data-action=course]").click();
      await expect(home(page)).toBeVisible();
      await expect(paper(page, "_practice")).toHaveCount(0);
      expect(await snapshot(page)).toEqual(before);
      await expect(offer).toHaveText(`Retry ${n} missed`);
      await page.reload();
      await expect(home(page)).toBeVisible();
      expect(await snapshot(page)).toEqual(before);
    });
  }

  test("the keyboard path through the toggles, and a square still opens its review", async ({ page }) => {
    const { url } = course("free");
    await page.goto(url);
    await finish(page, "free");
    const toggles = home(page).locator("[data-pick]");
    const n = await toggles.count();
    const square = home(page).locator(".fm-pick .fm-cell").first();
    await square.focus();
    await page.keyboard.press("Tab");
    await expect(toggles.first()).toBeFocused();
    await page.keyboard.press("Space");
    await expect(toggles.first()).toHaveAccessibleName(/left out of the retry$/);
    await expect(home(page).locator("[data-action=retry-across]")).toHaveText(`Retry ${n - 1} missed`);
    await page.keyboard.press("Enter");
    await expect(toggles.first()).toHaveAccessibleName(/in the retry$/);
    await page.keyboard.press("Tab");
    await expect(home(page).locator(".fm-pick .fm-cell").nth(1)).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(square).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(paper(page, "waves")).toBeVisible();
    await noViolations(page);
  });

  test("axe on the finished course with a square left out, the practice and its card, light and dark", async ({
    browser,
  }) => {
    const { url } = course("free");
    for (const scheme of ["light", "dark"] as const) {
      const context = await browser.newContext({ colorScheme: scheme });
      const page = await context.newPage();
      await page.goto(url);
      await finish(page, "free");
      await home(page).locator("[data-pick]").first().click();
      await noViolations(page);
      await home(page).locator("[data-action=retry-across]").click();
      await noViolations(page);
      await submit(paper(page, "_practice"));
      await noViolations(page);
      await context.close();
    }
  });

  // G22: a paper's name in the practice card's by-part rows is one line, cut, the whole name kept
  for (const size of [
    { name: "wide", width: 1280, height: 900 },
    { name: "phone", ...PHONE },
  ]) {
    test(`a long paper name on the practice's card is cut to one line, whole in its tooltip (${size.name})`, async ({
      page,
    }) => {
      const long = (md: string, name: string) =>
        writeFileSync(md, readFileSync(md, "utf8").replace(/^title: ".*"$/m, `title: "${name}"`));
      const { url } = course("free", (dir) => {
        long(join(dir, "01-waves.md"), "Waves and signals: periods, frequencies and what a signal looks like in time");
        long(
          join(dir, "02-spectra.md"),
          "Spectra and the Fourier transform, with convolution and the sampling theorem",
        );
      });
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.goto(url);
      await finish(page, "free");
      await home(page).locator("[data-action=retry-across]").click();
      const practice = paper(page, "_practice");
      await submit(practice);
      const titles = practice.locator(".fm-results .fm-part-title");
      expect(await titles.count()).toBeGreaterThan(1);
      for (let i = 0; i < (await titles.count()); i++) {
        const t = titles.nth(i);
        const text = (await t.textContent()) ?? "";
        await expect(t).toHaveAttribute("title", text);
        expect(await t.evaluate((el) => getComputedStyle(el).whiteSpace)).toBe("nowrap");
        expect(await t.evaluate((el) => getComputedStyle(el).textOverflow)).toBe("ellipsis");
        // one line: its height is a line's, not several
        expect(
          await t.evaluate(
            (el) => el.getBoundingClientRect().height < 2 * parseFloat(getComputedStyle(el).lineHeight || "30"),
          ),
        ).toBe(true);
        // cut, but never so short that the papers cannot be told apart: "Paper 1 · " and a word of the title show
        expect(
          await t.evaluate((el) => {
            const probe = el.cloneNode() as HTMLElement;
            probe.removeAttribute("title");
            probe.style.cssText = "position:absolute;visibility:hidden;width:auto;white-space:nowrap";
            probe.textContent = (el.textContent ?? "").slice(0, 16);
            el.parentElement?.appendChild(probe);
            const need = probe.getBoundingClientRect().width;
            probe.remove();
            return el.clientWidth >= need;
          }),
        ).toBe(true);
      }
      expect(await titles.first().evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
      await noViolations(page);
    });
  }
});
