import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { buildWith, fixScreens, root, SCREENS_USE } from "./helpers";

/**
 * Screenshots of slice 8a, the rapid view, to compare with the boards Rapid, RapidInstant and RapidPhone: a question
 * while answering and one checked under `feedback: instant`, light and dark, at 1280 x 800 and 390 x 844. Not part of
 * `npm run check`: run with FULLMARK_SCREENS=1 npx playwright test e2e/screens-8a.spec.ts --project=chromium. They land
 * in docs/screens/8a/.
 */
test.skip(!process.env.FULLMARK_SCREENS, "screenshots are made on request");
test.use(SCREENS_USE);
test.beforeEach(({ page }) => fixScreens(page));

const SOURCE = "examples/rapid/quiz.md";
const out = (name: string) => join(root, "docs", "screens", "8a", `${name}.png`);

const SIZES = [
  { name: "wide", viewport: { width: 1280, height: 800 }, touch: false },
  { name: "phone", viewport: { width: 390, height: 844 }, touch: true },
] as const;
const THEMES = ["light", "dark"] as const;

const open = async (page: Page, theme: string, instant: boolean): Promise<void> => {
  const extra = [`theme: ${theme}`, "font: sans"];
  if (instant) extra.push("feedback: instant");
  await page.goto(buildWith(SOURCE, "quiz.md", extra, ["--fonts", "all"]).url);
  await page.locator("[data-action=start]").click();
  await expect(page.locator(".fm-rapid article.fm-question")).toHaveCount(1);
  await page.evaluate(() => document.fonts.ready);
};

for (const size of SIZES) {
  test.describe(size.name, () => {
    test.use({ viewport: size.viewport, hasTouch: size.touch, isMobile: size.touch, deviceScaleFactor: 1 });

    for (const theme of THEMES) {
      test(`${theme}: a question while answering`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await open(page, theme, false);
        await page.locator(".fm-rapid .fm-choice").nth(1).click();
        await page.screenshot({ path: out(`${size.name}-${theme}-answering`) });
      });

      test(`${theme}: a question checked under instant`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await open(page, theme, true);
        await page.locator(".fm-rapid .fm-choice").nth(1).click();
        await page.locator("[data-action=rapid-next]").click();
        await expect(page.locator(".fm-rapid article.fm-question")).toHaveAttribute("data-checked", "true");
        await page.screenshot({ path: out(`${size.name}-${theme}-checked`) });
      });
    }
  });
}
