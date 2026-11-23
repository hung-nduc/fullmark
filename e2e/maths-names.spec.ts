import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { noViolations, run, submitAttempt } from "./helpers";

/**
 * Maths-only choices (TECHNICAL_DESIGN.md, section 8, "Maths-only choices"; step 8, fix round, G14): a choice, an item or
 * a label whose text is only maths has an accessible name, on every view, so axe's `label` check passes.
 */
const CHOICES = [
  "## Which is the derivative of $x^2$? {type=single id=d}",
  "",
  "- [ ] $x$",
  "- [x] $2x$",
  "- [ ] $x^3$",
  "",
];
const MULTI = ["## Which are even? {type=multi id=e}", "", "- [x] $2$", "- [ ] $3$", "- [x] $4$", ""];

const ORDERING = [
  "## Put in order. {type=ordering id=o points=2}",
  "",
  "1. $\\alpha$",
  "2. $\\beta$",
  "3. $\\gamma$",
  "",
];
const MATCHING = ["## Match. {type=matching id=m points=2}", "", "- $\\sin$ :: $\\cos$", "- $\\ln$ :: $\\exp$", ""];

function pageOf(front: string[], body: string[]): string {
  const dir = mkdtempSync(join(tmpdir(), "fm-e2e-"));
  mkdirSync(join(dir, ".git"));
  writeFileSync(
    join(dir, "quiz.md"),
    ["---", "title: Maths names", "id: maths-names", ...front, "---", "", "# Part", "", ...body].join("\n"),
  );
  run(dir, "build", "quiz.md", "--built-at", "2026-10-28T10:00:00+07:00");
  return `file:///${join(dir, "quiz.html").replaceAll("\\", "/")}`;
}

test("a normal page: maths-only choices, items and labels have names, answering and at the results", async ({
  page,
}) => {
  await page.goto(pageOf([], [...CHOICES, ...MULTI, ...ORDERING, ...MATCHING]));
  await page.locator("[data-action=start]").click();
  await noViolations(page);
  await page.locator("article[data-qid=d] .fm-choice").nth(1).click();
  await submitAttempt(page);
  await noViolations(page);
});

test("the rapid view: a maths-only choice has a name, answering, checked and at the results", async ({ page }) => {
  await page.goto(pageOf(["view: rapid", "feedback: instant"], [...CHOICES, ...MULTI]));
  await page.locator("[data-action=start]").click();
  await noViolations(page);
  await page.keyboard.press("2");
  await page.keyboard.press("Enter");
  await expect(page.locator(".fm-rapid article.fm-question")).toHaveAttribute("data-checked", "true");
  await noViolations(page);
});

test("a choice that is only maths is named by the maths' own text", async ({ page }) => {
  await page.goto(pageOf([], CHOICES));
  await page.locator("[data-action=start]").click();
  await expect(page.locator("article[data-qid=d] input[type=radio]").nth(1)).toHaveAccessibleName(/2x/);
});
