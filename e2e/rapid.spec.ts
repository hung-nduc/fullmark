import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { buildIn, buildWith, expectGradeMatches, noViolations, root, run, submitAttempt, watch } from "./helpers";

/**
 * The rapid view (`view: rapid`, TECHNICAL_DESIGN.md, section 8, "Rapid view"; step 8, slice 8a): the example played to
 * the end from the keyboard alone and by pointer, under `feedback: end` and `instant`; Skip, the last answer submitting
 * at once, Submit in the bar asking, resume, Retry missed, the time limit, Focus mode and axe.
 */
const SOURCE = "examples/rapid/quiz.md";
const QUESTIONS = ["time-shift", "lti", "diff-cont", "period", "conv-product", "unit", "periodic-pick"];

/** The right answer of each question: choices by place on screen (0-based), or the text to type. */
const RIGHT: { id: string; pick?: number[]; type?: string }[] = [
  { id: "time-shift", pick: [1] },
  { id: "lti", pick: [0, 2] },
  { id: "diff-cont", pick: [0] },
  { id: "period", type: "0.4" },
  { id: "conv-product", type: "Fourier transform" },
  { id: "unit", type: "hertz" },
  { id: "periodic-pick", pick: [1] },
];

const open = (page: Page) => page.locator(".fm-rapid article.fm-question");
const next = (page: Page) => page.locator("[data-action=rapid-next]");
const skip = (page: Page) => page.locator("[data-action=rapid-skip]");

/** Waits for the question `id` to be the one on screen (and the only one). */
async function on(page: Page, id: string): Promise<void> {
  await expect(open(page)).toHaveCount(1);
  await expect(open(page)).toHaveAttribute("data-qid", id);
}

/** Answers the open question as `step` says, from the keyboard (numbers, typing) or by pointer (clicks, fill). */
async function answer(page: Page, step: (typeof RIGHT)[number], how: "keys" | "pointer"): Promise<void> {
  if (how === "keys") {
    for (const i of step.pick ?? []) await page.keyboard.press(String(i + 1));
    if (step.type !== undefined) await page.keyboard.type(step.type);
    return;
  }
  for (const i of step.pick ?? []) await open(page).locator(".fm-choice").nth(i).click();
  if (step.type !== undefined) await open(page).locator("input[type=text]").first().fill(step.type);
}

/** Commits the open question: Enter, or the Next button. */
const commit = (page: Page, how: "keys" | "pointer") =>
  how === "keys" ? page.keyboard.press("Enter") : next(page).click();

/** Plays the whole example, all answers right; under `instant` each question is committed twice (check, then on). */
async function play(page: Page, how: "keys" | "pointer", instant: boolean): Promise<void> {
  for (const step of RIGHT) {
    await on(page, step.id);
    await answer(page, step, how);
    await commit(page, how);
    if (instant) {
      await expect(open(page)).toHaveAttribute("data-checked", "true");
      await expect(open(page).locator(".fm-result")).toContainText("Correct");
      await commit(page, how);
    }
  }
}

/** Starts the attempt from the keyboard: the Start button focused, then Enter. */
async function startByKeys(page: Page): Promise<void> {
  await page.locator("[data-action=start]").focus();
  await page.keyboard.press("Enter");
}

const finished = async (page: Page, quizFile = "quiz.md", dir = ""): Promise<void> => {
  await expect(page.locator(".fm-quiz")).toHaveAttribute("data-phase", "submitted");
  await expect(page.locator(".fm-total")).toHaveAttribute("data-earned", "7");
  await expect(page.locator(".fm-total")).toHaveAttribute("data-points", "7");
  if (dir !== "") await expectGradeMatches(page, dir, quizFile);
};

for (const feedback of ["end", "instant"] as const) {
  const instant = feedback === "instant";
  const build = () => (instant ? buildWith(SOURCE, "quiz.md", ["feedback: instant"]) : buildIn(SOURCE, "quiz.md"));

  test(`feedback ${feedback}: the example played to the end from the keyboard alone`, async ({ page }) => {
    const { dir, url } = build();
    const seen = watch(page);
    await page.goto(url);
    await startByKeys(page);
    await expect(page.locator(".fm-quiz")).toHaveAttribute("data-phase", "answering");
    // the numbers show on the choices, and nothing right or wrong shows before the results under `end`
    await on(page, "time-shift");
    await expect(open(page).locator(".fm-letter")).toHaveText(["1", "2", "3", "4"]);
    await expect(open(page).locator("[data-action=check]")).toHaveCount(0);
    if (!instant) await expect(page.locator(".fm-result")).toHaveCount(0);
    await play(page, "keys", instant);
    // the last answer submitted at once: no dialog, the normal results page
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await finished(page, "quiz.md", dir);
    expect(seen.problems).toEqual([]);
    expect(seen.requests).toEqual([]);
  });

  test(`feedback ${feedback}: the example played to the end by pointer`, async ({ page }) => {
    const { dir, url } = build();
    await page.goto(url);
    await page.locator("[data-action=start]").click();
    await play(page, "pointer", instant);
    await finished(page, "quiz.md", dir);
  });
}

test("a number alone never commits, and Enter on an empty answer does nothing", async ({ page }) => {
  await page.goto(buildIn(SOURCE, "quiz.md").url);
  await startByKeys(page);
  await on(page, "time-shift");
  await page.keyboard.press("Enter");
  await on(page, "time-shift");
  await expect(next(page)).toBeDisabled();
  await page.keyboard.press("2");
  await expect(open(page).locator(".fm-choice").nth(1)).toHaveAttribute("data-picked", "true");
  await on(page, "time-shift");
  // pressing the same key again keeps a single answer; a multi question ticks and unticks
  await page.keyboard.press("Enter");
  await on(page, "lti");
  await page.keyboard.press("1");
  await page.keyboard.press("3");
  await expect(open(page).locator(".fm-choice[data-picked=true]")).toHaveCount(2);
  await page.keyboard.press("1");
  await expect(open(page).locator(".fm-choice[data-picked=true]")).toHaveCount(1);
  await page.keyboard.press("9");
  await expect(open(page).locator(".fm-choice[data-picked=true]")).toHaveCount(1);
});

test("true-false: 1 is True and 2 is False", async ({ page }) => {
  await page.goto(buildIn(SOURCE, "quiz.md").url);
  await startByKeys(page);
  await on(page, "time-shift");
  await page.keyboard.press("2");
  await page.keyboard.press("Enter");
  await on(page, "lti");
  await page.keyboard.press("Enter"); // nothing ticked: stays
  await on(page, "lti");
  await page.keyboard.press("1");
  await page.keyboard.press("Enter");
  await on(page, "diff-cont");
  await expect(open(page).locator(".fm-letter")).toHaveText(["1", "2"]);
  await page.keyboard.press("2");
  await expect(open(page).locator(".fm-choice").nth(1)).toHaveAttribute("data-picked", "true");
  await page.keyboard.press("1");
  await expect(open(page).locator(".fm-choice").nth(0)).toHaveAttribute("data-picked", "true");
});

test("keys do not act in a text field, but Enter does; the focus lands on the new question's field", async ({
  page,
}) => {
  await page.goto(buildIn(SOURCE, "quiz.md").url);
  await startByKeys(page);
  for (const step of RIGHT.slice(0, 3)) {
    await on(page, step.id);
    await answer(page, step, "keys");
    await page.keyboard.press("Enter");
  }
  await on(page, "period");
  // the focus is in the answer box: digits are typed, not taken for choices, and F is not Focus mode
  await expect(open(page).locator("input[type=text]")).toBeFocused();
  await page.keyboard.type("0.4f1");
  await expect(open(page).locator("input[type=text]")).toHaveValue("0.4f1");
  await page.keyboard.press("Enter");
  await on(page, "conv-product");
  await expect(open(page).locator("input[type=text]")).toBeFocused();
});

test("Skip records the question unanswered and moves on; the score is the rest", async ({ page }) => {
  const { dir, url } = buildIn(SOURCE, "quiz.md");
  await page.goto(url);
  await page.locator("[data-action=start]").click();
  await on(page, "time-shift");
  // an answer given and then skipped is unanswered too
  await open(page).locator(".fm-choice").nth(1).click();
  await skip(page).click();
  await on(page, "lti");
  await answer(page, RIGHT[1] as (typeof RIGHT)[number], "pointer");
  await next(page).click();
  for (const step of RIGHT.slice(2)) {
    await on(page, step.id);
    await answer(page, step, "pointer");
    await next(page).click();
  }
  await expect(page.locator(".fm-quiz")).toHaveAttribute("data-phase", "submitted");
  await expect(page.locator(".fm-total")).toHaveAttribute("data-earned", "6");
  const results = await expectGradeMatches(page, dir, "quiz.md");
  expect(results.find((r) => r.id === "time-shift")?.status).toBe("unanswered");
});

test("the last question submits at once; Submit in the bar asks first", async ({ page }) => {
  await page.goto(buildIn(SOURCE, "quiz.md").url);
  await page.locator("[data-action=start]").click();
  await on(page, "time-shift");
  await page.locator(".fm-topbar [data-action=submit]").click();
  const dialog = page.locator("dialog[data-submit-dialog]");
  await expect(dialog).toBeVisible();
  // no going back in the rapid view: the lines say what is left, with no way to a question
  await expect(dialog.locator("[data-line=unanswered]")).toContainText("7 not answered");
  await expect(dialog.locator("[data-go]")).toHaveCount(0);
  await dialog.locator("[data-action=keep-answering]").click();
  await expect(dialog).toHaveCount(0);
  // the focus is back on the question, not on the bar's Submit button
  await expect(open(page).locator("input").first()).toBeFocused();
  // and an early Submit ends the attempt as everywhere
  await submitAttempt(page);
  await expect(page.locator(".fm-quiz")).toHaveAttribute("data-phase", "submitted");
  await expect(page.locator(".fm-total")).toHaveAttribute("data-earned", "0");
});

test("under instant, Check shows the result and the explanation and locks; Enter moves on", async ({ page }) => {
  await page.goto(buildWith(SOURCE, "quiz.md", ["feedback: instant"]).url);
  await page.locator("[data-action=start]").click();
  await on(page, "time-shift");
  await expect(next(page)).toHaveText(/Check/);
  await page.keyboard.press("1"); // a wrong one
  await page.keyboard.press("Enter");
  await expect(open(page).locator(".fm-result")).toContainText("Wrong");
  await expect(open(page).locator(".fm-explanation")).toBeVisible();
  await expect(next(page)).toHaveText(/Next question/);
  await expect(next(page)).toBeFocused();
  await expect(skip(page)).toHaveCount(0);
  // locked: a number does nothing now
  await page.keyboard.press("2");
  await expect(open(page).locator(".fm-choice").nth(1)).toHaveAttribute("data-picked", "false");
  await page.keyboard.press("Enter");
  await on(page, "lti");
});

test("a new question is announced through the polite live region, and gets the focus", async ({ page }) => {
  await page.goto(buildIn(SOURCE, "quiz.md").url);
  await page.locator("[data-action=start]").click();
  await on(page, "time-shift");
  const said = page.locator(".fm-dock [role=status]").first();
  await expect(said).toHaveText(/^Question 1 of 7: .*Which property is that\?/);
  await expect(said).toHaveAttribute("aria-live", "polite");
  await expect(open(page).locator("input").first()).toBeFocused();
  await page.keyboard.press("2");
  await page.keyboard.press("Enter");
  await expect(said).toHaveText(/^Question 2 of 7: Which of these systems/);
});

test("sections: the part, its intro and its passage show above each question", async ({ page }) => {
  await page.goto(buildIn(SOURCE, "quiz.md").url);
  await page.locator("[data-action=start]").click();
  await on(page, "time-shift");
  await expect(page.locator(".fm-rapid-part")).toHaveText("Part 1: Fourier transform");
  await expect(page.locator(".fm-rapid .fm-intro")).toContainText("a question you cannot answer can be left blank");
  await expect(page.locator(".fm-passage-box")).toHaveCount(0);
  for (const step of RIGHT.slice(0, 3)) {
    await on(page, step.id);
    await answer(page, step, "keys");
    await page.keyboard.press("Enter");
  }
  await on(page, "period");
  await expect(page.locator(".fm-rapid-part")).toHaveText("Part 2: Basics");
  await expect(page.locator(".fm-passage-box")).toContainText("repeats every");
  // the status line names the question and the part's time
  await expect(page.locator("[data-seg=question]")).toContainText("Question 4 of 7");
  await expect(page.locator("[data-seg=part]")).toContainText("Part 2 of 2");
  // no map, no flag
  await expect(page.locator("[data-action=flag]")).toHaveCount(0);
  await expect(page.locator("[data-action=sidebar]")).toHaveCount(0);
  await expect(page.locator(".fm-side")).toHaveCount(0);
});

test("resume after a reload opens on the first question not yet answered", async ({ page }) => {
  await page.goto(buildIn(SOURCE, "quiz.md").url);
  await page.locator("[data-action=start]").click();
  for (const step of RIGHT.slice(0, 2)) {
    await on(page, step.id);
    await answer(page, step, "keys");
    await page.keyboard.press("Enter");
  }
  await on(page, "diff-cont");
  // the clock saves every 5 seconds and when the page is left: leaving saves
  await page.reload();
  await page.locator("[data-action=continue]").click();
  await on(page, "diff-cont");
  await expect(page.locator("[data-seg=question]")).toContainText("Question 3 of 7");
  await expect(open(page).locator("input").first()).toBeFocused();
  // the rest can be played to the end, and the score counts the earlier answers
  for (const step of RIGHT.slice(2)) {
    await on(page, step.id);
    await answer(page, step, "keys");
    await page.keyboard.press("Enter");
  }
  await expect(page.locator(".fm-total")).toHaveAttribute("data-earned", "7");
});

test("Retry missed plays the missed questions in the rapid view too", async ({ page }) => {
  await page.goto(buildIn(SOURCE, "quiz.md").url);
  await page.locator("[data-action=start]").click();
  for (const step of RIGHT) {
    await on(page, step.id);
    // time-shift and unit are answered wrongly
    if (step.id === "time-shift") await page.keyboard.press("1");
    else if (step.id === "unit") await page.keyboard.type("kelvin");
    else await answer(page, step, "keys");
    await page.keyboard.press("Enter");
  }
  await expect(page.locator(".fm-total")).toHaveAttribute("data-earned", "5");
  await page.getByRole("button", { name: "Retry missed (2)" }).click();
  await page.locator("[data-action=confirm-retry]").click();
  await on(page, "time-shift");
  await expect(page.locator("[data-seg=question]")).toContainText("Question 1 of 2");
  await expect(page.locator("[data-seg=time]")).toContainText("Time");
  await page.keyboard.press("2");
  await page.keyboard.press("Enter");
  await on(page, "unit");
  await page.keyboard.type("Hz");
  await page.keyboard.press("Enter");
  await expect(page.locator(".fm-quiz")).toHaveAttribute("data-phase", "submitted");
  await expect(page.locator(".fm-total")).toHaveAttribute("data-earned", "2");
});

test("a timed rapid quiz times out to the results", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-11-23T10:00:00") });
  await page.goto(buildIn(SOURCE, "quiz.md").url);
  await page.locator("[data-action=start]").click();
  await on(page, "time-shift");
  await page.keyboard.press("2");
  await page.keyboard.press("Enter");
  await on(page, "lti");
  await expect(page.locator("[data-seg=time]")).toContainText("left");
  await page.clock.fastForward("10:05");
  await expect(page.locator(".fm-quiz")).toHaveAttribute("data-phase", "submitted");
  await expect(page.locator("[data-notice=timed-out]")).toBeVisible();
  // the answer given before the clock ran out counts
  await expect(page.locator(".fm-total")).toHaveAttribute("data-earned", "1");
});

/** The example with a materials sheet, built in a folder of its own. */
function withMaterials(): string {
  const dir = mkdtempSync(join(tmpdir(), "fm-rapid-"));
  execFileSync(process.execPath, ["-e", `require("fs").mkdirSync(${JSON.stringify(join(dir, ".git"))})`]);
  cpSync(join(root, "examples", "rapid", "quiz.md"), join(dir, "quiz.md"));
  mkdirSync(join(dir, "materials"));
  writeFileSync(
    join(dir, "materials", "sheet.md"),
    "# Fourier pairs\n\n| Property | Pair |\n|---|---|\n| Shift | phase |\n",
  );
  const text = readFileSync(join(dir, "quiz.md"), "utf8").replace(/^---\n/, "---\nmaterials: [materials/sheet.md]\n");
  writeFileSync(join(dir, "quiz.md"), text);
  run(dir, "build", "quiz.md", "--built-at", "2026-10-28T10:00:00+07:00");
  return `file:///${join(dir, "quiz.html").replaceAll("\\", "/")}`;
}

test("materials: the sidebar holds the sheets alone, M opens it, and Focus mode closes it", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto(withMaterials());
  await page.locator("[data-action=start]").click();
  await on(page, "time-shift");
  // wide enough to start open: no question map, only the sheets
  await expect(page.locator(".fm-side")).toBeVisible();
  await expect(page.locator(".fm-side [data-cell]")).toHaveCount(0);
  await expect(page.locator(".fm-side")).toContainText("Fourier pairs");
  await page.keyboard.press("m");
  await expect(page.locator(".fm-side")).toHaveCount(0);
  await page.keyboard.press("m");
  await expect(page.locator(".fm-side")).toBeVisible();
  // Q has no map to open
  await page.keyboard.press("q");
  await expect(page.locator(".fm-side")).toBeVisible();
  // Focus mode: full screen with the materials closed
  await page.getByRole("button", { name: "Focus mode" }).click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(true);
  await expect(page.locator(".fm-side")).toHaveCount(0);
  await on(page, "time-shift");
  await page.keyboard.press("2");
  await page.keyboard.press("Enter");
  await on(page, "lti");
  await page.keyboard.press("f");
  await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(false);
});

test("a rapid quiz in Focus mode from the start screen's box", async ({ page }) => {
  await page.goto(buildIn(SOURCE, "quiz.md").url);
  await page.getByRole("checkbox", { name: "Focus mode" }).check();
  await page.locator("[data-action=start]").click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(true);
  await on(page, "time-shift");
  await page.keyboard.press("2");
  await page.keyboard.press("Enter");
  await on(page, "lti");
});

test("axe passes on a question, on a checked one and on the results", async ({ page }) => {
  await page.goto(buildWith(SOURCE, "quiz.md", ["feedback: instant"]).url);
  await page.locator("[data-action=start]").click();
  await on(page, "time-shift");
  await noViolations(page);
  await page.keyboard.press("2");
  await page.keyboard.press("Enter");
  await expect(open(page)).toHaveAttribute("data-checked", "true");
  await noViolations(page);
  await page.keyboard.press("Enter");
  for (const step of RIGHT.slice(1)) {
    await on(page, step.id);
    await answer(page, step, "keys");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
  }
  await expect(page.locator(".fm-quiz")).toHaveAttribute("data-phase", "submitted");
  await noViolations(page);
});

test("a normal quiz has none of it", async ({ page }) => {
  await page.goto(buildIn("test/fixtures/page/mockup.md", "quiz.md").url);
  await page.locator("[data-action=start]").click();
  await expect(page.locator(".fm-rapid")).toHaveCount(0);
  expect(await page.locator("article.fm-question").count()).toBeGreaterThan(1);
  expect(QUESTIONS.length).toBe(7);
});

/** A mixed play: a right answer, a wrong one, a skip, a pick left uncommitted at Submit; every answer as the page scores it. */
for (const feedback of ["end", "instant"] as const) {
  test(`feedback ${feedback}: a mixed play scores the same on the page and in quiz grade`, async ({ page }) => {
    const instant = feedback === "instant";
    const { dir, url } = instant ? buildWith(SOURCE, "quiz.md", ["feedback: instant"]) : buildIn(SOURCE, "quiz.md");
    await page.goto(url);
    await startByKeys(page);
    const step = async (id: string, how: "right" | "wrong" | "skip"): Promise<void> => {
      await on(page, id);
      if (how === "skip") return void (await skip(page).click());
      const spec = RIGHT.find((s) => s.id === id) as (typeof RIGHT)[number];
      if (how === "right") await answer(page, spec, "keys");
      else if (spec.pick !== undefined) await page.keyboard.press(spec.pick[0] === 0 ? "2" : "1");
      else await page.keyboard.type("wrong");
      await page.keyboard.press("Enter");
      if (instant) await page.keyboard.press("Enter");
    };
    await step("time-shift", "right");
    await step("lti", "wrong");
    await step("diff-cont", "skip");
    await step("period", "right");
    await step("conv-product", "wrong");
    await step("unit", "right");
    // the last question: a pick never committed, then Submit in the bar (it asks first)
    await on(page, "periodic-pick");
    await page.keyboard.press("2");
    await submitAttempt(page);
    await expect(page.locator(".fm-quiz")).toHaveAttribute("data-phase", "submitted");
    const shownScore = await expectGradeMatches(page, dir, "quiz.md");
    // the uncommitted pick is still the learner's answer: it is scored
    expect(shownScore.find((r) => r.id === "periodic-pick")?.earned).toBe(1);
    expect(shownScore.find((r) => r.id === "diff-cont")?.status).not.toBe("correct");
  });
}

test("a skip survives a reload, and a pick not committed is not counted as answered", async ({ page }) => {
  await page.goto(buildIn(SOURCE, "quiz.md").url);
  await startByKeys(page);
  await on(page, "time-shift");
  await page.keyboard.press("2");
  await expect(page.locator("[data-seg=progress]")).toContainText("0 of 7");
  await page.keyboard.press("Enter");
  await on(page, "lti");
  await skip(page).click();
  await on(page, "diff-cont");
  await expect(page.locator("[data-seg=progress]")).toContainText("1 of 7");
  await page.reload();
  await page.locator("[data-action=continue]").click();
  // the skipped question is not asked again: Continue opens on the third
  await on(page, "diff-cont");
});

test("on a phone the status line wraps between its segments, never inside one", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(buildIn(SOURCE, "quiz.md").url);
  await page.locator("[data-action=start]").click();
  const segs = page.locator(".fm-phone-seg");
  await expect(segs.first()).toBeVisible();
  const lines = await segs.evaluateAll((els) =>
    els.map((el) => [
      el.textContent,
      el.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(el).lineHeight),
    ]),
  );
  expect(lines.length).toBeGreaterThan(1);
  for (const [text, n] of lines) expect(Number(n), String(text)).toBeLessThan(1.5);
  await expect(page.locator(".fm-phone-line")).toContainText("Question 1 of 7");
});
