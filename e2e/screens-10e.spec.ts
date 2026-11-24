import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { fixScreens, root, run, SCREENS_USE } from "./helpers";

/**
 * The screenshots of slice 10e: a paper's home row after its whole paper only, and after a newer one-part attempt
 * (G15), a paper whose only attempt is one part (G18), and the page of a bundle whose bundle runtime is missing (G14), wide and phone, light and dark. Not part of
 * `npm run check`: run with `FULLMARK_SCREENS=1 npx playwright test e2e/screens-10e.spec.ts --project=chromium`. They
 * land in docs/screens/10e/ and show the sample course (examples/course).
 */
test.skip(!process.env.FULLMARK_SCREENS, "screenshots are made on request");
test.use(SCREENS_USE);
test.beforeEach(({ page }) => fixScreens(page));

const folder = join(root, "docs", "screens", "10e");
mkdirSync(folder, { recursive: true });
const out = (name: string) => join(folder, `${name}.png`);
const BUILT_AT = "2026-11-24T10:00:00+07:00";

/** The free course built in a folder of its own: the page, and the same page with its bundle runtime cut out. */
function course(): { page: string; cut: string } {
  const dir = mkdtempSync(join(tmpdir(), "fm-screens-10e-"));
  execFileSync(process.execPath, ["-e", `require("fs").mkdirSync(${JSON.stringify(join(dir, ".git"))})`]);
  cpSync(join(root, "examples", "course"), dir, { recursive: true });
  run(dir, "bundle", "build", "free.yaml", "--built-at", BUILT_AT, "--fonts", "all");
  const html = readFileSync(join(dir, "free.html"), "utf8");
  const last = [...html.matchAll(/<script>[\s\S]*?<\/script>/g)].at(-1);
  if (last === undefined) throw new Error("no bundle runtime in the page");
  writeFileSync(join(dir, "cut.html"), `${html.slice(0, last.index)}${html.slice((last.index ?? 0) + last[0].length)}`);
  const url = (name: string) => `file:///${join(dir, name).replaceAll("\\", "/")}`;
  return { page: url("free.html"), cut: url("cut.html") };
}

const row = (page: Page) => page.locator('label.fm-home-row[data-paper="waves"]');
const waves = (page: Page) => page.locator('section.fm-quiz[data-quiz="waves"]');
const home = async (page: Page) => {
  await waves(page).locator("[data-action=course]").click();
  await expect(page.locator(".fm-home")).toBeVisible();
};
/** Answers the paper on show: the first choice of each choice question, `2` in each box. */
async function some(page: Page, count: number): Promise<void> {
  const cards = waves(page).locator("article.fm-question");
  for (let i = 0; i < count; i++) {
    const q = cards.nth(i);
    if ((await q.locator(".fm-choice").count()) > 0) await q.locator(".fm-choice").first().click();
    else await q.locator("input.fm-text, input.fm-blank").first().fill("2");
  }
}
const submit = async (page: Page) => {
  await waves(page).locator(".fm-topbar [data-action=submit]").click();
  await waves(page).locator("dialog[data-submit-dialog] [data-action=confirm-submit]").click();
  await expect(waves(page)).toHaveAttribute("data-phase", "submitted");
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
        const name = (what: string) => out(`${size.name}-${theme}-${what}`);

        test(`${theme}: a paper's home row, whole only and with a newer part`, async ({ page }) => {
          await page.goto(course().page);
          await row(page).click();
          await page.locator("[data-detail] [data-action=start]").click();
          await expect(waves(page)).toBeVisible();
          await some(page, 7);
          await submit(page);
          await home(page);
          await expect(row(page).locator(".fm-home-state")).toContainText("Submitted");
          await page.screenshot({ path: name("home-row-whole") });
          // Take again, then Part 2 alone with nothing answered
          await page.locator("[data-detail] [data-action=take-again]").click();
          await page.locator("[data-detail] label.fm-part").filter({ hasText: "Part 2" }).click();
          await page.locator("[data-detail] [data-action=start]").click();
          await expect(waves(page)).toBeVisible();
          await submit(page);
          await home(page);
          await expect(row(page).locator(".fm-home-part")).toHaveText("Part 2 · 0%");
          await page.screenshot({ path: name("home-row-whole-and-part") });
        });

        test(`${theme}: a paper's home row with one part only`, async ({ page }) => {
          await page.goto(course().page);
          await row(page).click();
          await page.locator("[data-detail] label.fm-part").filter({ hasText: "Part 2" }).click();
          await page.locator("[data-detail] [data-action=start]").click();
          await expect(waves(page)).toBeVisible();
          await submit(page);
          await home(page);
          await expect(row(page).locator(".fm-home-part")).toHaveText("Part 2 · 0%");
          await page.screenshot({ path: name("home-row-part-only") });
        });

        test(`${theme}: the page of a bundle whose bundle runtime is missing`, async ({ page }) => {
          await page.goto(course().cut);
          await expect(page.locator("main.fm-bundle-missing h1")).toBeVisible();
          await page.screenshot({ path: name("runtime-missing") });
        });
      });
    }
  });
}
