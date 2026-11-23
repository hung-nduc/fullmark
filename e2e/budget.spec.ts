import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Browser, expect, type TestInfo, test } from "@playwright/test";
import { root, run } from "./helpers";

/**
 * The 300-question budget (TECHNICAL_DESIGN.md, section 7, "Budgets"): a 300-question quiz with images is interactive
 * within 1 s. The quiz is made here, never committed: 300 questions across every type, an image on every tenth. The time
 * runs from the start of the navigation to the first question accepting a click (the Start button, then a choice that
 * stays chosen). Over the limit, it is measured once more before the test fails, as the startup budget is. The number
 * is printed with the machine it ran on.
 */
const LIMIT_MS = 1000;
const COUNT = 300;
const IMAGE_EVERY = 10;

/** One question of each type, numbered `n`; every type the page offers, in turn. */
const KINDS: ((n: number) => string)[] = [
  (n) => `## Pick the prime number, question ${n}. {type=single id=q${n}}\n\n- [ ] Four\n- [x] Seven\n- [ ] Nine\n`,
  (n) => `## Which are even, question ${n}? {type=multi id=q${n} points=2}\n\n- [x] Two\n- [ ] Three\n- [x] Four\n`,
  (n) => `## The sky is green, question ${n}. {type=truefalse id=q${n}}\n\n\`\`\`answer\nvalue: false\n\`\`\`\n`,
  (n) => `## What is ${n} plus one, question ${n}? {type=numeric id=q${n}}\n\n\`\`\`answer\nvalue: ${n + 1}\n\`\`\`\n`,
  (n) =>
    `## Name the colour of grass, question ${n}. {type=short id=q${n}}\n\n\`\`\`answer\naccept: ["green"]\n\`\`\`\n`,
  (n) => `## The [[sun]] rises in the [[east]], question ${n}. {type=blanks id=q${n} points=2}\n`,
  (n) =>
    `## Pulse and name, question ${n} {type=fields id=q${n} points=2}\n\n\`\`\`answer\nfields:\n  - label: "Pulse"\n    value: 60\n    tolerance: 1\n  - label: "Name"\n    accept: ["pat"]\n\`\`\`\n`,
  (n) =>
    `## How sure are you, question ${n}? {type=scale id=q${n}}\n\n\`\`\`answer\nmin: 1\nmax: 5\nlabels:\n  1: Not at all\n  5: Very sure\n\`\`\`\n`,
  (n) =>
    `## Put the steps in order, question ${n}. {type=ordering id=q${n} points=3}\n\n1. Parse\n2. Check\n3. Render\n`,
  (n) =>
    `## Match each tool, question ${n}. {type=matching id=q${n} points=2}\n\n- lint :: finds style problems\n- test :: runs the checks\n`,
  (n) =>
    `## Explain caching, question ${n}. {type=essay id=q${n} points=2}\n\n\`\`\`answer\nmin_words: 3\nrubric:\n  mode: additive\n  criteria:\n    - Names the cost saved (1 pts)\n    - Names the risk (1 pts)\n\`\`\`\n`,
  (n) =>
    `## Write a function, question ${n}. {type=code id=q${n} points=2}\n\n\`\`\`answer\nlanguage: rust\nstarter: |\n  fn f() {}\nrubric:\n  - Works\n  - Is clear\n\`\`\`\n`,
];

/**
 * The quiz source: the first question is a `single`, so the first click has a choice to land on. `parts` splits the
 * questions into that many parts (0: none), as evenly as it can; `n` counts from `first`.
 */
function bigQuiz(count = COUNT, o: { id?: string; title?: string; parts?: number; first?: number } = {}): string {
  const { id = "big", title = "Three hundred questions", parts: partCount = 1, first = 1 } = o;
  const parts = ["---", `title: ${title}`, `id: ${id}`, "---", ""];
  const size = partCount > 0 ? Math.ceil(count / partCount) : count;
  for (let i = 0; i < count; i++) {
    const n = first + i;
    if (partCount > 0 && i % size === 0) {
      // one part is the 300-question fixture's own heading
      const k = Math.floor(i / size) + 1;
      parts.push(partCount === 1 ? "# Everything" : `# Part ${k} {id=part-${k}}`, "");
    }
    let q = (KINDS[i % KINDS.length] as (n: number) => string)(n);
    if (n % IMAGE_EVERY === 0) q = q.replace("\n", "\n\n![A cubic curve](cubic.png)\n");
    parts.push(q);
  }
  return parts.join("\n");
}

/**
 * From the start of the navigation until the first choice stays chosen. Each round is a fresh browser context: in
 * one context the second round would find the first round's saved attempt and offer Continue, not Start. `questions`
 * is how many questions the page holds in all, which a bundle page pre-renders for every paper.
 */
async function measureOnce(browser: Browser, url: string, questions: number, images: number): Promise<number> {
  const context = await browser.newContext();
  const fresh = await context.newPage();
  // what the page said, so that a page that never starts says why
  const said: string[] = [];
  fresh.on("pageerror", (e) => said.push(`pageerror: ${e.message}`));
  fresh.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") said.push(`console.${m.type()}: ${m.text()}`);
  });
  try {
    const start = performance.now();
    await fresh.goto(url, { waitUntil: "commit" });
    // a click before the page is interactive does nothing: click again until the question shows, for 30 s at most
    const first = fresh.locator(".fm-question").first();
    while (!(await first.isVisible())) {
      if (performance.now() - start > 30_000) {
        const starts = await fresh.getByRole("button", { name: "Start", exact: true }).count();
        throw new Error(
          `no question showed within 30 s (Start buttons on the page: ${starts}); the page said:\n${said.join("\n") || "(nothing)"}`,
        );
      }
      // a bundle page has a Start for each paper: the first paper's is the one that is timed
      await fresh
        .getByRole("button", { name: "Start", exact: true })
        .first()
        .click({ timeout: 2000 })
        .catch(() => undefined);
    }
    const choice = first.getByRole("radio").first();
    await choice.check({ timeout: 5000 });
    const took = performance.now() - start;
    // the fixture is what it says it is (checked after the clock stopped)
    await expect(fresh.locator(".fm-question")).toHaveCount(questions);
    await expect(fresh.locator(".fm-question img")).toHaveCount(images);
    return took;
  } finally {
    await context.close();
  }
}

/** Measures a page (twice at most, as the startup budget is) and fails when the better time is over the limit. */
async function holdsBudget(
  browser: Browser,
  info: TestInfo,
  label: string,
  url: string,
  questions: number,
  images: number,
): Promise<void> {
  const times: number[] = [];
  for (let round = 0; round < 2; round++) {
    times.push(await measureOnce(browser, url, questions, images));
    console.log(
      `budget: ${label}: ${times.at(-1)?.toFixed(0)} ms (limit ${LIMIT_MS} ms), ${info.project.name} ${browser.version()}, ${process.platform} ${process.arch}`,
    );
    if ((times.at(-1) ?? Number.POSITIVE_INFINITY) < LIMIT_MS) break;
  }
  expect(Math.min(...times)).toBeLessThan(LIMIT_MS);
}

/** A folder holding the papers, the image beside them and a `BUNDLE.yaml` over them, built as a free bundle. */
function bundleDir(papers: { name: string; text: string }[]): {
  dir: string;
  url: string;
  questions: number;
  images: number;
} {
  const dir = mkdtempSync(join(tmpdir(), "fm-budget-bundle-"));
  // a folder named .git stops the search for fullmark.toml here
  mkdirSync(join(dir, ".git"));
  copyFileSync(join(root, "examples", "calculus", "assets", "cubic.png"), join(dir, "cubic.png"));
  for (const p of papers) writeFileSync(join(dir, `${p.name}.md`), p.text);
  writeFileSync(
    join(dir, "course.yaml"),
    `title: A course of ${papers.length} papers\nmode: free\npapers:\n${papers.map((p) => `  - ${p.name}.md`).join("\n")}\n`,
  );
  run(dir, "bundle", "build", "course.yaml", "--built-at", "2026-10-28T10:00:00+07:00");
  const all = papers.map((p) => p.text).join("\n");
  return {
    dir,
    url: `file:///${join(dir, "course.html").replaceAll("\\", "/")}`,
    questions: (all.match(/^## /gm) ?? []).length,
    images: (all.match(/!\[A cubic curve\]/g) ?? []).length,
  };
}

test("a 300-question quiz with images is interactive within the budget", async ({ browser }, info) => {
  test.setTimeout(120_000);
  const dir = mkdtempSync(join(tmpdir(), "fm-budget-"));
  execFileSync(process.execPath, ["-e", `require("fs").mkdirSync(${JSON.stringify(join(dir, ".git"))})`]);
  mkdirSync(dir, { recursive: true });
  copyFileSync(join(root, "examples", "calculus", "assets", "cubic.png"), join(dir, "cubic.png"));
  writeFileSync(join(dir, "big.md"), bigQuiz());
  run(dir, "build", "big.md", "--built-at", "2026-10-28T10:00:00+07:00");
  const url = `file:///${join(dir, "big.html").replaceAll("\\", "/")}`;
  await holdsBudget(browser, info, "300 questions", url, COUNT, COUNT / IMAGE_EVERY);
});

/**
 * A bundle holds every paper pre-rendered (TECHNICAL_DESIGN.md, section 7, seam 5: only if this fails is the open paper
 * alone rendered). Ten papers of 30 questions, with images as the 300-question fixture has them, are held to the same
 * second.
 */
test("a bundle of ten 30-question papers is interactive within the budget", async ({ browser }, info) => {
  test.setTimeout(180_000);
  const papers = Array.from({ length: 10 }, (_, i) => ({
    name: `paper-${i + 1}`,
    text: bigQuiz(30, { id: `paper-${i + 1}`, title: `Paper ${i + 1}`, parts: i % 2 === 0 ? 0 : 3, first: i * 30 + 1 }),
  }));
  const b = bundleDir(papers);
  expect(b.questions).toBe(300);
  await holdsBudget(browser, info, "bundle of ten papers, 300 questions", b.url, b.questions, b.images);
});

/**
 * The large course of the canvas (STEP9, G20): nine papers and 219 questions, long titles, one paper of 72 questions in
 * 9 parts, papers with and without parts.
 */
test("the large course (nine papers, 219 questions, one of 72 in 9 parts) is interactive within the budget", async ({
  browser,
}, info) => {
  test.setTimeout(180_000);
  const shape: { size: number; parts: number; title: string }[] = [
    {
      size: 72,
      parts: 9,
      title: "Diagnostic technology: ultrasound, X-ray, computed tomography and magnetic resonance",
    },
    { size: 30, parts: 0, title: "Radiation protection and the ALARA principle in clinical practice" },
    { size: 24, parts: 3, title: "Nuclear medicine: radiopharmaceuticals" },
    { size: 20, parts: 0, title: "Image quality" },
    { size: 18, parts: 2, title: "Contrast agents and their safety" },
    { size: 16, parts: 0, title: "Doppler ultrasound" },
    { size: 15, parts: 0, title: "Mammography screening programmes and their statistics" },
    { size: 14, parts: 2, title: "Interventional radiology" },
    { size: 10, parts: 0, title: "Quality assurance" },
  ];
  let next = 1;
  const papers = shape.map((p, i) => {
    const text = bigQuiz(p.size, { id: `paper-${i + 1}`, title: `"${p.title}"`, parts: p.parts, first: next });
    next += p.size;
    return { name: `paper-${i + 1}`, text };
  });
  const b = bundleDir(papers);
  expect(b.questions).toBe(219);
  await holdsBudget(browser, info, "large course, 9 papers, 219 questions", b.url, b.questions, b.images);
});
