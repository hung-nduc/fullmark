import { expect, test } from "@playwright/test";
import { buildIn, noViolations, watch } from "./helpers";

/**
 * A section's `::: passage` (QUIZ_SYNTAX.md, section 3; step 8, fix round, G12) renders on a normal page, above the
 * section's questions, in the box the rapid view uses.
 */
test("a passage shows above its section's questions on a normal page", async ({ page }) => {
  const seen = watch(page);
  await page.goto(buildIn("examples/exam/quiz.md", "exam.md").url);
  await page.locator("[data-action=start]").click();
  const box = page.locator(".fm-passage-box");
  await expect(box).toHaveCount(1);
  await expect(box).toContainText("A teacher records the marks of five students");
  await expect(box).toHaveAccessibleName("Passage");
  // above the first question of its section, after the section's intro
  const order = await page
    .locator("section.fm-section")
    .nth(1)
    .evaluate((el) => {
      const kids = [...el.children].map((c) => c.className);
      return kids.slice(0, 4);
    });
  expect(order.indexOf("fm-passage-box")).toBeGreaterThan(order.indexOf("fm-intro"));
  expect(order.indexOf("fm-passage-box")).toBeLessThan(order.findIndex((c) => String(c).includes("fm-question")));
  await noViolations(page);
  expect(seen.problems).toEqual([]);
  expect(seen.requests).toEqual([]);
});
