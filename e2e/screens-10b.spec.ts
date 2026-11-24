import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { fixScreens, root, run, SCREENS_USE } from "./helpers";

/**
 * The screenshots of slice 10b: the finished course's overall card under `exam` and `free`, wide and phone, light and
 * dark, to compare the card before and after its title block and facts were put side by side (names start with the
 * value of `FULLMARK_SHOT`, `before` or `after`). Not part of `npm run check`: run with
 * `FULLMARK_SCREENS=1 FULLMARK_SHOT=after npx playwright test e2e/screens-10b.spec.ts --project=chromium`. They land in
 * docs/screens/10b/ and show the sample course (examples/course).
 */
test.skip(!process.env.FULLMARK_SCREENS, "screenshots are made on request");
test.use(SCREENS_USE);
test.beforeEach(({ page }) => fixScreens(page));

const shot = process.env.FULLMARK_SHOT ?? "after";
const folder = join(root, "docs", "screens", "10b");
mkdirSync(folder, { recursive: true });
const out = (name: string) => join(folder, `${shot}-${name}.png`);
const BUILT_AT = "2026-11-24T10:00:00+07:00";

function course(mode: "free" | "exam"): string {
  const dir = mkdtempSync(join(tmpdir(), "fm-screens-10b-"));
  execFileSync(process.execPath, ["-e", `require("fs").mkdirSync(${JSON.stringify(join(dir, ".git"))})`]);
  cpSync(join(root, "examples", "course"), dir, { recursive: true });
  run(dir, "bundle", "build", `${mode}.yaml`, "--built-at", BUILT_AT, "--fonts", "all");
  return `file:///${join(dir, `${mode}.html`).replaceAll("\\", "/")}`;
}

const start = async (page: Page, id: string) => {
  await page.locator(`label.fm-home-row[data-paper="${id}"]`).click();
  await page.locator("[data-detail] :is([data-action=start], [data-action=continue])").click();
  await expect(page.locator(`section.fm-quiz[data-quiz="${id}"]`)).toBeVisible();
};
const home = async (page: Page) => {
  await page.locator("section.fm-quiz:not([hidden]) [data-action=course]").click();
  await expect(page.locator(".fm-home")).toBeVisible();
};
/** Answers the paper on show: the first choice of each choice question, `2` in each box, up to `count` questions. */
async function some(page: Page, count: number): Promise<void> {
  const cards = page.locator("section.fm-quiz:not([hidden]) article.fm-question");
  for (let i = 0; i < count; i++) {
    const q = cards.nth(i);
    if ((await q.locator(".fm-choice").count()) > 0) await q.locator(".fm-choice").first().click();
    else await q.locator("input.fm-text, input.fm-blank").first().fill("2");
  }
}
const submit = async (page: Page) => {
  const s = page.locator("section.fm-quiz:not([hidden])");
  await s.locator(".fm-topbar [data-action=submit]").click();
  await s.locator("dialog[data-submit-dialog] [data-action=confirm-submit]").click();
  await expect(s).toHaveAttribute("data-phase", "submitted");
};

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

        test(`${theme}: the overall card of the finished course, exam and free`, async ({ page }) => {
          await page.goto(course("exam"));
          await page.locator("[data-detail] [data-action=start]").click();
          await expect(page.locator("section.fm-quiz:not([hidden])")).toBeVisible();
          await some(page, 5);
          await page.locator("section.fm-quiz:not([hidden]) .fm-topbar [data-action=submit-all]").click();
          await page.locator("dialog[data-submit-dialog=sitting] [data-action=confirm-submit]").click();
          await expect(page.locator(".fm-home [data-overall]")).toBeVisible();
          await page.locator(".fm-home [data-overall]").screenshot({ path: out(`${size.name}-${theme}-exam-overall`) });
          await page.screenshot({ path: out(`${size.name}-${theme}-exam-finished`), fullPage: true });
          await page.goto(course("free"));
          for (const id of ["waves", "spectra"]) {
            await start(page, id);
            await some(page, 4);
            await submit(page);
            await home(page);
          }
          await start(page, "drill");
          const drill = page.locator("section.fm-quiz:not([hidden])");
          while ((await drill.getAttribute("data-phase")) === "answering") {
            await drill.locator("[data-action=rapid-skip]").click();
          }
          await home(page);
          await page.locator(".fm-home [data-overall]").screenshot({ path: out(`${size.name}-${theme}-free-overall`) });
        });
      });
    }
  });
}
