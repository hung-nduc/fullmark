import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { noViolations, root, run, watch } from "./helpers";

/**
 * A bundle page (QUIZ_SYNTAX.md, section 11; step 9, slice 9a): the three papers of `examples/course/` in one page, one
 * after another. Each paper is taken and exported on its own, and `quiz grade` on each file gives the score the page
 * showed. The same quiz built alone and inside the bundle keeps two saved attempts apart. Moving between papers, the
 * course's list, the unlocking and the sitting are the next slices'.
 */
const BUILT_AT = "2026-11-23T10:00:00+07:00";

/** The course copied into a folder of its own (with a `.git`, which stops the search for fullmark.toml), built. */
function course(mode: "free" | "level" | "exam" = "free"): { dir: string; url: string; alone: string } {
  const dir = mkdtempSync(join(tmpdir(), "fm-bundle-"));
  execFileSync(process.execPath, ["-e", `require("fs").mkdirSync(${JSON.stringify(join(dir, ".git"))})`]);
  cpSync(join(root, "examples", "course"), dir, { recursive: true });
  run(dir, "bundle", "build", `${mode}.yaml`, "--built-at", BUILT_AT);
  // the first paper alone, as `quiz build` writes it
  run(dir, "build", "01-waves.md", "--built-at", BUILT_AT);
  const file = (name: string) => `file:///${join(dir, name).replaceAll("\\", "/")}`;
  return { dir, url: file(`${mode}.html`), alone: file("01-waves.html") };
}

const paper = (page: Page, id: string): Locator => page.locator(`section.fm-quiz[data-quiz="${id}"]`);
const card = (section: Locator, id: string): Locator => section.locator(`article[data-qid="${id}"]`);

/** One answer of the normal page: choices by place on screen, text to type, or nothing at all. */
type Step = { id: string; pick?: number[]; type?: string };

/** The papers, answered so that each has right and wrong answers, in the order the page shows them. */
const WAVES: Step[] = [
  { id: "freq", type: "2" }, // right
  { id: "sinusoid", pick: [1] }, // right
  { id: "omega", pick: [1] }, // False: wrong
  { id: "first-note", type: "200" }, // right
  { id: "second-note", pick: [0] }, // one of two: partly right
  { id: "second-period", type: "0.0025" }, // right
  { id: "unit", pick: [0] }, // wrong
];
const SPECTRA: Step[] = [
  { id: "strongest", pick: [1] }, // right
  { id: "count", type: "3" }, // wrong
  { id: "meaning", pick: [2] }, // right
  { id: "convolution", pick: [0] }, // True: right
  { id: "which-transform", type: "Fourier" }, // right
  // `wide` is left empty
];
/** The rapid drill: what to press or type for each question, in turn (all but the last go on with Enter). */
const DRILL: Step[] = [
  { id: "period", type: "0.1" }, // right
  { id: "periodic", pick: [3] }, // right
  { id: "hertz", type: "Hz" }, // right
  { id: "lti", pick: [0, 2] }, // right
  { id: "square", pick: [0] }, // True: wrong
  { id: "shift", type: "time shift" }, // right
];

async function answer(section: Locator, steps: Step[]): Promise<void> {
  for (const s of steps) {
    const q = card(section, s.id);
    for (const i of s.pick ?? []) await q.locator(".fm-choice").nth(i).click();
    if (s.type !== undefined) await q.locator("input.fm-text, input.fm-blank").first().fill(s.type);
  }
}

/** Submits a paper as a learner does: Submit in the bar, then in the dialog. */
async function submit(section: Locator): Promise<void> {
  await section.locator(".fm-topbar [data-action=submit]").click();
  await section.locator("dialog[data-submit-dialog] [data-action=confirm-submit]").click();
}

/** Exports the paper's results from its card, grades the file with `quiz grade`, and checks every question and the score. */
async function gradeMatches(page: Page, section: Locator, dir: string, quizFile: string): Promise<string> {
  await expect(section).toHaveAttribute("data-phase", "submitted");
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

test("a free bundle of three papers, one of them rapid: each paper is taken and exported, and quiz grade gives the page's score", async ({
  page,
}) => {
  const { dir, url } = course("free");
  const seen = watch(page);
  await page.goto(url);
  expect(await page.title()).toBe("Signals, course 1: free");
  await expect(page.locator("section.fm-quiz")).toHaveCount(3);
  await expect(page.locator("[data-action=start]")).toHaveCount(3);
  await noViolations(page);

  // paper 1, the normal page: seven questions in two parts, a passage
  const waves = paper(page, "waves");
  await waves.locator("[data-action=start]").click();
  await expect(waves).toHaveAttribute("data-phase", "answering");
  // the other papers wait at their start screens
  await expect(paper(page, "spectra")).toHaveAttribute("data-phase", "start");
  await expect(paper(page, "drill")).toHaveAttribute("data-phase", "start");
  await answer(waves, WAVES);
  await submit(waves);
  const wavesFile = await gradeMatches(page, waves, dir, "01-waves.md");
  await noViolations(page);

  // paper 2, no parts: an image and maths
  const spectra = paper(page, "spectra");
  await spectra.locator("[data-action=start]").click();
  await expect(spectra).toHaveAttribute("data-phase", "answering");
  await expect(spectra.locator("img")).toHaveCount(1);
  await answer(spectra, SPECTRA);
  await submit(spectra);
  const spectraFile = await gradeMatches(page, spectra, dir, "02-spectra.md");

  // paper 3, the rapid drill: one question at a time, the last answer submits at once
  const drill = paper(page, "drill");
  await drill.locator("[data-action=start]").click();
  await expect(drill).toHaveAttribute("data-phase", "answering");
  for (const [i, step] of DRILL.entries()) {
    const open = drill.locator(".fm-rapid article.fm-question");
    await expect(open).toHaveAttribute("data-qid", step.id);
    for (const p of step.pick ?? []) await open.locator(".fm-choice").nth(p).click();
    if (step.type !== undefined) await open.locator("input[type=text]").first().fill(step.type);
    await drill.locator("[data-action=rapid-next]").click();
    if (i < DRILL.length - 1) await expect(open).not.toHaveAttribute("data-qid", step.id);
  }
  const drillFile = await gradeMatches(page, drill, dir, "03-drill.md");

  // each export carries the bundle: the one hash, the one sitting
  const stamps = [wavesFile, spectraFile, drillFile].map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")).bundle);
  expect(stamps[0].hash).toMatch(/^[0-9a-f]{64}$/);
  expect(stamps[1]).toEqual(stamps[0]);
  expect(stamps[2]).toEqual(stamps[0]);
  expect(stamps[0].sitting).toMatch(/^[a-z0-9]{16}$/);
  const checked = JSON.parse(run(dir, "bundle", "check", "free.yaml", "--json").trim().split("\n").at(-1) ?? "");
  expect(checked.bundle.hash).toBe(stamps[0].hash);

  await noViolations(page);
  expect(seen.problems).toEqual([]);
  expect(seen.requests).toEqual([]);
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

  // in the bundle: nothing to continue, though the same quiz was answered; its own answer is another
  const bundled = await open(url);
  await expect(paper(bundled, "waves").locator("[data-resume-banner], .fm-resume-banner")).toHaveCount(0);
  await paper(bundled, "waves").locator("[data-action=start]").click();
  await answer(paper(bundled, "waves"), [
    { id: "freq", type: "3" },
    { id: "sinusoid", pick: [1] },
  ]);
  await bundled.close();

  // each page resumes its own attempt
  const again = await open(alone);
  await expect(paper(again, "waves").locator("[data-resume]")).toContainText("1 of 7");
  await paper(again, "waves").locator("[data-action=continue]").click();
  await expect(card(paper(again, "waves"), "freq").locator("input.fm-text")).toHaveValue("2");
  await again.close();

  const back = await open(url);
  await expect(paper(back, "waves").locator("[data-resume]")).toContainText("2 of 7");
  await paper(back, "waves").locator("[data-action=continue]").click();
  await expect(card(paper(back, "waves"), "freq").locator("input.fm-text")).toHaveValue("3");
  // the other papers have nothing saved
  await expect(paper(back, "spectra").locator(".fm-resume-banner")).toHaveCount(0);
  await context.close();
});

test("the level and exam bundles of the course open and show every paper", async ({ page }) => {
  for (const mode of ["level", "exam"] as const) {
    const { url } = course(mode);
    await page.goto(url);
    await expect(page.locator("section.fm-quiz")).toHaveCount(3);
    await noViolations(page);
  }
});
