import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { fixScreens, root, run, SCREENS_USE } from "./helpers";

/**
 * The screenshots of step 9 (slice 9d), all from this one spec, to compare with the boards BundleHome*, BundleExam,
 * BundlePhone and BundleHome3: the course's home in each mode, a paper with the paper list open, the exam sitting
 * running, the Submit all dialog and the finished course (exam and free), light and dark, 1280 x 940 and 390 x 844. Not
 * part of `npm run check`: run with FULLMARK_SCREENS=1 npx playwright test e2e/screens-9d.spec.ts --project=chromium.
 * They land in docs/screens/9/ and show the sample course (examples/course).
 */
test.skip(!process.env.FULLMARK_SCREENS, "screenshots are made on request");
test.use(SCREENS_USE);
test.beforeEach(({ page }) => fixScreens(page));

const out = (name: string) => join(root, "docs", "screens", "9", `${name}.png`);
const BUILT_AT = "2026-11-24T10:00:00+07:00";

function course(mode: "free" | "level" | "exam"): string {
  const dir = mkdtempSync(join(tmpdir(), "fm-screens-9d-"));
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
const submitAll = async (page: Page) => {
  await page.locator("section.fm-quiz:not([hidden]) .fm-topbar [data-action=submit-all]").click();
  await page.locator("dialog[data-submit-dialog=sitting] [data-action=confirm-submit]").click();
  await expect(page.locator(".fm-home [data-overall]")).toBeVisible();
};
/** Starts the `exam` sitting from the home's Start. */
const sitting = async (page: Page) => {
  await page.locator("[data-detail] [data-action=start]").click();
  await expect(page.locator("section.fm-quiz:not([hidden])")).toBeVisible();
};

const SIZES = [
  { name: "wide", viewport: { width: 1280, height: 940 }, touch: false },
  { name: "phone", viewport: { width: 390, height: 844 }, touch: true },
] as const;

for (const size of SIZES) {
  test.describe(size.name, () => {
    test.use({ viewport: size.viewport, hasTouch: size.touch, isMobile: size.touch, deviceScaleFactor: 1 });
    const phone = size.name === "phone";

    for (const theme of ["light", "dark"] as const) {
      test.describe(theme, () => {
        test.use({ colorScheme: theme });

        test(`${theme}: the course's home in each mode`, async ({ page }) => {
          for (const mode of ["free", "level", "exam"] as const) {
            await page.goto(course(mode));
            await expect(page.locator(".fm-home")).toBeVisible();
            await page.screenshot({ path: out(`${size.name}-${theme}-home-${mode}`), fullPage: phone });
          }
        });

        test(`${theme}: a paper with the paper list open, free`, async ({ page }) => {
          await page.goto(course("free"));
          await start(page, "waves");
          await some(page, 3);
          const s = page.locator("section.fm-quiz:not([hidden])");
          if (phone) await s.locator("[data-action=sidebar]").click();
          await expect(s.locator(".fm-side")).toBeVisible();
          await s.locator("[data-action=papers]").click();
          await page.screenshot({ path: out(`${size.name}-${theme}-paper-list`) });
        });

        test(`${theme}: the exam sitting running, and the Submit all dialog`, async ({ page }) => {
          await page.goto(course("exam"));
          await sitting(page);
          await some(page, 4);
          await page.screenshot({ path: out(`${size.name}-${theme}-exam-running`) });
          await home(page);
          await page.screenshot({ path: out(`${size.name}-${theme}-exam-home-running`), fullPage: phone });
          await page.locator('label.fm-home-row[data-paper="waves"]').click();
          await page.locator("[data-detail] [data-action=continue]").click();
          await page.locator("section.fm-quiz:not([hidden]) .fm-topbar [data-action=submit-all]").click();
          await expect(page.locator("dialog[data-submit-dialog=sitting]")).toBeVisible();
          await page.screenshot({ path: out(`${size.name}-${theme}-exam-dialog`) });
        });

        test(`${theme}: the finished course under exam and free`, async ({ page }) => {
          await page.goto(course("exam"));
          await sitting(page);
          await some(page, 5);
          await submitAll(page);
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
          await page.screenshot({ path: out(`${size.name}-${theme}-free-finished`), fullPage: true });
        });
      });
    }
  });
}
