import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { fixScreens, root, run, SCREENS_USE } from "./helpers";

/**
 * Screenshots of slice 9b, the bundle page under `free` and `level`, to compare with the boards BundleHomeSplit,
 * BundleHomeSplitOpen, BundleHomeSplitLevel, BundleHomeExpandPhone, BundleHybrid, BundleHybridListRing,
 * BundleHybridLargeListRing, BundleHybridPhone, BundleLargeHome and BundleLargeLevel: light and dark, 1280 x 940 and
 * 390 x 844. Not part of `npm run check`: run with FULLMARK_SCREENS=1 npx playwright test e2e/screens-9b.spec.ts
 * --project=chromium. They land in docs/screens/9b/. The boards' course is made up; these show the sample course
 * (examples/course) and a large course of nine papers.
 */
test.skip(!process.env.FULLMARK_SCREENS, "screenshots are made on request");
test.use(SCREENS_USE);
test.beforeEach(({ page }) => fixScreens(page));

const out = (name: string) => join(root, "docs", "screens", "9b", `${name}.png`);
const BUILT_AT = "2026-11-23T10:00:00+07:00";

function course(mode: "free" | "level"): string {
  const dir = mkdtempSync(join(tmpdir(), "fm-screens-9b-"));
  execFileSync(process.execPath, ["-e", `require("fs").mkdirSync(${JSON.stringify(join(dir, ".git"))})`]);
  cpSync(join(root, "examples", "course"), dir, { recursive: true });
  run(dir, "bundle", "build", `${mode}.yaml`, "--built-at", BUILT_AT, "--fonts", "all");
  return `file:///${join(dir, `${mode}.html`).replaceAll("\\", "/")}`;
}

function large(mode: "free" | "level"): string {
  const dir = mkdtempSync(join(tmpdir(), "fm-screens-9b-large-"));
  mkdirSync(join(dir, ".git"));
  const shape = [
    { size: 24, parts: 4, title: "Radiation protection and dosimetry in diagnostic radiology" },
    { size: 40, parts: 6, title: "Image quality and processing" },
    { size: 8, parts: 0, title: "Mammography" },
    { size: 18, parts: 3, title: "Fluoroscopy and interventional imaging" },
    { size: 20, parts: 3, title: "Ultrasound basics" },
    { size: 15, parts: 2, title: "X-ray and CT" },
    { size: 12, parts: 2, title: "MRI physics" },
    { size: 10, parts: 0, title: "Nuclear imaging" },
    { size: 72, parts: 9, title: "Final review: every method" },
  ];
  const names = shape.map((p, i) => {
    const lines = ["---", `title: "${p.title}"`, `id: p${i + 1}`, "---", ""];
    const per = p.parts > 0 ? Math.ceil(p.size / p.parts) : p.size;
    for (let k = 0; k < p.size; k++) {
      if (p.parts > 0 && k % per === 0) lines.push(`# Section ${k / per + 1} of this paper {id=s${k / per + 1}}`, "");
      lines.push(
        `## Which is right, question ${k + 1}? {type=single id=q${k + 1}}`,
        "",
        "- [x] This one",
        "- [ ] That one",
        "",
      );
    }
    writeFileSync(join(dir, `p${i + 1}.md`), lines.join("\n"));
    return `p${i + 1}.md`;
  });
  const extra = mode === "level" ? "unlock: 80%\n" : "";
  writeFileSync(
    join(dir, "large.yaml"),
    `title: Medical imaging, full year\nmode: ${mode}\n${extra}papers: [${names.join(", ")}]\n`,
  );
  run(dir, "bundle", "build", "large.yaml", "--built-at", BUILT_AT);
  return `file:///${join(dir, "large.html").replaceAll("\\", "/")}`;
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
    const phone = size.name === "phone";

    for (const theme of ["light", "dark"] as const) {
      test.describe(theme, () => {
        test.use({ colorScheme: theme });

        test(`${theme}: the home, free, a paper open (BundleHomeSplit, BundleHomeSplitOpen, BundleHomeExpandPhone)`, async ({
          page,
        }) => {
          await page.goto(course("free"));
          await start(page, "waves");
          await some(page, 4);
          await home(page);
          await page.screenshot({ path: out(`${size.name}-${theme}-home-free`), fullPage: phone });
          await page.locator('label.fm-home-row[data-paper="drill"]').click();
          await page.screenshot({ path: out(`${size.name}-${theme}-home-free-rapid`), fullPage: phone });
        });

        test(`${theme}: the home, level, one submitted, one locked (BundleHomeSplitLevel)`, async ({ page }) => {
          await page.goto(course("level"));
          await start(page, "waves");
          await some(page, 3);
          await submit(page);
          await home(page);
          await page.locator('label.fm-home-row[data-paper="spectra"]').click();
          await page.screenshot({ path: out(`${size.name}-${theme}-home-level`), fullPage: phone });
        });

        test(`${theme}: a paper and its map, the paper list open (BundleHybrid, BundleHybridListRing, BundleHybridPhone)`, async ({
          page,
        }) => {
          await page.goto(course("free"));
          await start(page, "drill");
          await home(page);
          await start(page, "waves");
          await some(page, 5);
          const s = page.locator("section.fm-quiz:not([hidden])");
          if (phone) await s.locator("[data-action=sidebar]").click();
          await expect(s.locator(".fm-side")).toBeVisible();
          await page.screenshot({ path: out(`${size.name}-${theme}-paper-map`) });
          await s.locator("[data-action=papers]").click();
          await page.screenshot({ path: out(`${size.name}-${theme}-paper-list`) });
        });

        test(`${theme}: a large course, its home and its paper list (BundleLargeHome, BundleHybridLargeListRing)`, async ({
          page,
        }) => {
          await page.goto(large("free"));
          await start(page, "p1");
          await some(page, 10);
          await submit(page);
          await home(page);
          await start(page, "p9");
          await some(page, 30);
          await home(page);
          await page.screenshot({ path: out(`${size.name}-${theme}-large-home`), fullPage: phone });
          await start(page, "p9");
          const s = page.locator("section.fm-quiz:not([hidden])");
          if (phone) await s.locator("[data-action=sidebar]").click();
          await s.locator("[data-action=papers]").click();
          await page.screenshot({ path: out(`${size.name}-${theme}-large-list`) });
        });

        test(`${theme}: a large course in levels, seven papers locked (BundleLargeLevel)`, async ({ page }) => {
          await page.goto(large("level"));
          await start(page, "p1");
          await some(page, 24);
          await submit(page);
          await home(page);
          await start(page, "p2");
          await some(page, 12);
          await home(page);
          await page.screenshot({ path: out(`${size.name}-${theme}-large-level`), fullPage: phone });
        });
      });
    }
  });
}
