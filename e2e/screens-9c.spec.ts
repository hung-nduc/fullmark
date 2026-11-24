import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { fixScreens, root, run, SCREENS_USE } from "./helpers";

/**
 * Screenshots of slice 9c, the `exam` sitting and the finished course, to compare with the boards BundleHomeSplitExam,
 * BundleExam, BundlePhone (under `mode: exam`) and BundleHome3: light and dark, 1280 x 940 and 390 x 844; and the large
 * course's paper list, whose last row keeps to two lines (9b's review). Not part of `npm run check`: run with
 * FULLMARK_SCREENS=1 npx playwright test e2e/screens-9c.spec.ts --project=chromium. They land in docs/screens/9c/. The boards' course is made up; these show the sample course
 * (examples/course) and a large course of nine papers.
 */
test.skip(!process.env.FULLMARK_SCREENS, "screenshots are made on request");
test.use(SCREENS_USE);
test.beforeEach(({ page }) => fixScreens(page));

const out = (name: string) => join(root, "docs", "screens", "9c", `${name}.png`);
const BUILT_AT = "2026-11-23T10:00:00+07:00";

function course(mode: "free" | "level" | "exam"): string {
  const dir = mkdtempSync(join(tmpdir(), "fm-screens-9c-"));
  execFileSync(process.execPath, ["-e", `require("fs").mkdirSync(${JSON.stringify(join(dir, ".git"))})`]);
  cpSync(join(root, "examples", "course"), dir, { recursive: true });
  run(dir, "bundle", "build", `${mode}.yaml`, "--built-at", BUILT_AT, "--fonts", "all");
  return `file:///${join(dir, `${mode}.html`).replaceAll("\\", "/")}`;
}

function large(mode: "free" | "level" | "exam"): string {
  const dir = mkdtempSync(join(tmpdir(), "fm-screens-9c-large-"));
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
    const lines = [
      "---",
      `title: "${p.title}"`,
      `id: p${i + 1}`,
      ...(mode === "exam" ? ["profile: exam"] : []),
      "---",
      "",
    ];
    const per = p.parts > 0 ? Math.ceil(p.size / p.parts) : p.size;
    for (let k = 0; k < p.size; k++) {
      if (p.parts > 0 && k % per === 0) lines.push(`# Section ${k / per + 1} of this paper {id=s${k / per + 1}}`, "");
      lines.push(
        `## Which is right, question ${k + 1}? {type=single id=q${k + 1} tags=all}`,
        "",
        "- [x] This one",
        "- [ ] That one",
        "",
        "::: explanation",
        "This one is right, and the other one names the wrong thing.",
        ":::",
        "",
      );
    }
    writeFileSync(join(dir, `p${i + 1}.md`), lines.join("\n"));
    return `p${i + 1}.md`;
  });
  const extra = mode === "level" ? "unlock: 80%\n" : mode === "exam" ? "time_limit: 90m\n" : "";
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

        test(`${theme}: the exam home before and during the sitting (BundleHomeSplitExam)`, async ({ page }) => {
          await page.goto(course("exam"));
          await page.screenshot({ path: out(`${size.name}-${theme}-exam-home`), fullPage: phone });
          await sitting(page);
          await some(page, 4);
          await home(page);
          await page.locator('label.fm-home-row[data-paper="spectra"]').click();
          await page.screenshot({ path: out(`${size.name}-${theme}-exam-running`), fullPage: phone });
        });

        test(`${theme}: a paper of the sitting, the paper list, the dialog (BundleExam, BundlePhone)`, async ({
          page,
        }) => {
          await page.goto(course("exam"));
          await sitting(page);
          await some(page, 5);
          const s = page.locator("section.fm-quiz:not([hidden])");
          await page.screenshot({ path: out(`${size.name}-${theme}-exam-paper`) });
          if (phone) await s.locator("[data-action=sidebar]").click();
          await expect(s.locator(".fm-side")).toBeVisible();
          await s.locator("[data-action=papers]").click();
          await page.screenshot({ path: out(`${size.name}-${theme}-exam-list`) });
          if (phone) await s.locator("[data-action=close-sidebar]").click();
          await s.locator(".fm-topbar [data-action=submit-all]").click();
          await expect(page.locator("dialog[data-submit-dialog=sitting]")).toBeVisible();
          await page.screenshot({ path: out(`${size.name}-${theme}-exam-dialog`) });
        });

        test(`${theme}: the finished course under exam and free (BundleHome3)`, async ({ page }) => {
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

        test(`${theme}: the large course: the paper list's last row on two lines, a finished sitting`, async ({
          page,
        }) => {
          await page.goto(large("free"));
          await start(page, "p9");
          const s = page.locator("section.fm-quiz:not([hidden])");
          if (phone) await s.locator("[data-action=sidebar]").click();
          await s.locator("[data-action=papers]").click();
          await page.screenshot({ path: out(`${size.name}-${theme}-large-list`) });
          await page.goto(large("exam"));
          await sitting(page);
          await some(page, 10);
          await submitAll(page);
          await page.screenshot({ path: out(`${size.name}-${theme}-large-finished`), fullPage: true });
        });
      });
    }
  });
}
