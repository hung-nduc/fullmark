import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { fixScreens, root, run, SCREENS_USE } from "./helpers";

/**
 * The screenshots of slice 11c, Retry missed across a course: the finished course with Retry N missed on its overall
 * card and one square left out (in `en` and `vi`), the practice, and the practice's results card; wide and phone,
 * light and dark. Not part of `npm run check`: run with
 * `FULLMARK_SCREENS=1 npx playwright test e2e/screens-11c.spec.ts --project=chromium`. They land in docs/screens/11c/
 * and show the sample course (examples/course) under `free`.
 */
test.skip(!process.env.FULLMARK_SCREENS, "screenshots are made on request");
test.use(SCREENS_USE);
test.beforeEach(({ page }) => fixScreens(page));

const folder = join(root, "docs", "screens", "11c");
mkdirSync(folder, { recursive: true });
const out = (name: string) => join(folder, `${name}.png`);
const BUILT_AT = "2026-12-01T10:00:00+07:00";

function course(lang: "en" | "vi"): string {
  const dir = mkdtempSync(join(tmpdir(), "fm-screens-11c-"));
  execFileSync(process.execPath, ["-e", `require("fs").mkdirSync(${JSON.stringify(join(dir, ".git"))})`]);
  cpSync(join(root, "examples", "course"), dir, { recursive: true });
  run(dir, "bundle", "build", "free.yaml", "--built-at", BUILT_AT, "--fonts", "all", "--ui-lang", lang);
  return `file:///${join(dir, "free.html").replaceAll("\\", "/")}`;
}

const shown = (page: Page) => page.locator("section.fm-quiz:not([hidden])");
/** Answers the paper on show: the first choice of each choice question, `2` in each box, up to `count` questions. */
async function some(page: Page, count: number): Promise<void> {
  const cards = shown(page).locator("article.fm-question");
  for (let i = 0; i < Math.min(count, await cards.count()); i++) {
    const q = cards.nth(i);
    if ((await q.locator(".fm-choice").count()) > 0) await q.locator(".fm-choice").first().click();
    else await q.locator("input.fm-text, input.fm-blank").first().fill("2");
  }
}
const submit = async (page: Page) => {
  const s = shown(page);
  await s.locator(".fm-topbar [data-action=submit]").click();
  await s.locator("dialog[data-submit-dialog] [data-action=confirm-submit]").click();
  await expect(s).toHaveAttribute("data-phase", "submitted");
};

/** Every paper submitted with a few answers (the rapid drill skipped through), then back on the home. */
async function finish(page: Page): Promise<void> {
  for (const id of ["waves", "spectra"]) {
    await page.locator(`label.fm-home-row[data-paper="${id}"]`).click();
    await page.locator("[data-detail] [data-action=start]").click();
    await some(page, 4);
    await submit(page);
    await shown(page).locator("[data-action=course]").click();
  }
  await page.locator('label.fm-home-row[data-paper="drill"]').click();
  await page.locator("[data-detail] [data-action=start]").click();
  const drill = page.locator('section.fm-quiz[data-quiz="drill"]');
  while ((await drill.getAttribute("data-phase")) === "answering") {
    await drill.locator("[data-action=rapid-skip]").click();
  }
  await drill.locator("[data-action=course]").click();
  await expect(page.locator(".fm-home [data-overall]")).toBeVisible();
}

const SIZES = [
  { name: "wide", viewport: { width: 1280, height: 940 }, touch: false },
  { name: "phone", viewport: { width: 390, height: 844 }, touch: true },
] as const;

for (const size of SIZES) {
  test.describe(size.name, () => {
    test.use({ viewport: size.viewport, hasTouch: size.touch, isMobile: size.touch, deviceScaleFactor: 1 });
    for (const theme of ["light", "dark"] as const) {
      test.describe(theme, () => {
        test.use({ colorScheme: theme });

        for (const lang of ["en", "vi"] as const) {
          test(`${theme}, ${lang}: the finished course with the offer and a square left out`, async ({ page }) => {
            await page.goto(course(lang));
            await finish(page);
            await page.locator(".fm-home [data-pick]").nth(1).click();
            await page
              .locator(".fm-home [data-overall]")
              .screenshot({ path: out(`${size.name}-${theme}-${lang}-offer`) });
            await page
              .locator(".fm-home article.fm-home-card")
              .first()
              .screenshot({ path: out(`${size.name}-${theme}-${lang}-grid`) });
            await page.screenshot({ path: out(`${size.name}-${theme}-${lang}-finished`), fullPage: true });
          });
        }

        test(`${theme}: the practice and its results card`, async ({ page }) => {
          await page.goto(course("en"));
          await finish(page);
          await page.locator(".fm-home [data-action=retry-across]").click();
          const practice = page.locator('section.fm-quiz[data-quiz="_practice"]');
          await expect(practice).toBeVisible();
          await some(page, 3);
          await page.screenshot({ path: out(`${size.name}-${theme}-practice`) });
          await submit(page);
          await practice.locator(".fm-results").screenshot({ path: out(`${size.name}-${theme}-practice-card`) });
          await page.screenshot({ path: out(`${size.name}-${theme}-practice-results`), fullPage: true });
        });
      });
    }
  });
}
