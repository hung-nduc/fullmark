import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { fixScreens, root, run, SCREENS_USE } from "./helpers";

/**
 * The screenshots of slice 11d: the practice's results card with long paper names, each cut to one line (step 11, G22);
 * wide and phone, light and dark. Not part of `npm run check`: run with
 * `FULLMARK_SCREENS=1 npx playwright test e2e/screens-11d.spec.ts --project=chromium`. They land in docs/screens/11d/.
 */
test.skip(!process.env.FULLMARK_SCREENS, "screenshots are made on request");
test.use(SCREENS_USE);
test.beforeEach(({ page }) => fixScreens(page));

const folder = join(root, "docs", "screens", "11d");
mkdirSync(folder, { recursive: true });
const out = (name: string) => join(folder, `${name}.png`);
const BUILT_AT = "2026-12-01T10:00:00+07:00";

/** The sample course (examples/course) with two of its papers given long names, built under `free`. */
function course(): string {
  const dir = mkdtempSync(join(tmpdir(), "fm-screens-11d-"));
  execFileSync(process.execPath, ["-e", `require("fs").mkdirSync(${JSON.stringify(join(dir, ".git"))})`]);
  cpSync(join(root, "examples", "course"), dir, { recursive: true });
  for (const [file, name] of [
    ["01-waves.md", "Waves and signals: periods, frequencies and what a signal looks like in time"],
    ["02-spectra.md", "Spectra and the Fourier transform, with convolution and the sampling theorem"],
  ] as const) {
    const path = join(dir, file);
    writeFileSync(path, readFileSync(path, "utf8").replace(/^title: ".*"$/m, `title: "${name}"`));
  }
  run(dir, "bundle", "build", "free.yaml", "--built-at", BUILT_AT, "--fonts", "all");
  return `file:///${join(dir, "free.html").replaceAll("\\", "/")}`;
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
        test("the practice's results card with long paper names", async ({ page }) => {
          await page.goto(course());
          for (const id of ["waves", "spectra"]) {
            await page.locator(`label.fm-home-row[data-paper="${id}"]`).click();
            await page.locator("[data-detail] [data-action=start]").click();
            const paper = page.locator(`section.fm-quiz[data-quiz="${id}"]`);
            await paper.locator(".fm-topbar [data-action=submit]").click();
            await paper.locator("dialog[data-submit-dialog] [data-action=confirm-submit]").click();
            await expect(paper).toHaveAttribute("data-phase", "submitted");
            await paper.locator("[data-action=course]").click();
          }
          await page.locator('label.fm-home-row[data-paper="drill"]').click();
          await page.locator("[data-detail] [data-action=start]").click();
          const drill = page.locator('section.fm-quiz[data-quiz="drill"]');
          while ((await drill.getAttribute("data-phase")) === "answering") {
            await drill.locator("[data-action=rapid-skip]").click();
          }
          await drill.locator("[data-action=course]").click();
          await page.locator(".fm-home [data-action=retry-across]").click();
          const practice = page.locator('section.fm-quiz[data-quiz="_practice"]');
          await practice.locator(".fm-topbar [data-action=submit]").click();
          await practice.locator("dialog[data-submit-dialog] [data-action=confirm-submit]").click();
          await expect(practice).toHaveAttribute("data-phase", "submitted");
          await practice.locator(".fm-results").screenshot({ path: out(`${size.name}-${theme}-practice-card`) });
        });
      });
    }
  });
}
