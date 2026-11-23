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

  // Review opens a submitted paper's results; Take again leads back to the home, on it, not started
  await drill.locator("[data-action=course]").click();
  await expect(home(page).locator(".fm-home-papers-head")).toContainText("3 of 3 submitted");
  await row(page, "waves").click();
  await detail(page).locator("[data-action=review]").click();
  await expect(paper(page, "waves")).toBeVisible();
  await expect(paper(page, "waves").locator(".fm-total")).toBeVisible();
  await paper(page, "waves").locator("[data-action=course]").click();
  await detail(page).locator("[data-action=take-again]").click();
  await expect(row(page, "waves").locator(".fm-home-state")).toHaveText("Not started");
  await expect(detail(page).locator("[data-action=start]")).toBeVisible();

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
  // a lower retake never relocks
  await drill.locator("[data-action=course]").click();
  await row(page, "waves").click();
  await detail(page).locator("[data-action=take-again]").click();
  const low = await startFromHome(page, "waves");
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
