// Builds the page runtime beside the CLI bundle: dist/page.en.js and dist/page.vi.js (one minified IIFE per interface language) and dist/page.css (the page's styles
// in a fixed order). `quiz build` reads both when it runs, so CLI startup does not grow with them.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { build } from "esbuild";
import {
  BRIEF_BUNDLE,
  GRADE_BUNDLE,
  PAGE_BUNDLE,
  PAGE_LANGS,
  pageCatalog,
  RELOAD_BUNDLE,
  REVIEW_BUNDLE,
  SERVE_BUNDLE,
  sharedWithPage,
} from "./bundles.mjs";
import { minifyCss } from "./minify-css.mjs";

const root = resolve(import.meta.dirname, "..");

// One runtime per interface language, each with its own catalog alone; `quiz build` reads the page's.
for (const lang of PAGE_LANGS) {
  await build({
    ...PAGE_BUNDLE,
    entryPoints: [join(root, "src/page/main.tsx")],
    outfile: join(root, `dist/page.${lang}.js`),
    plugins: [pageCatalog(lang)],
    logLevel: "warning",
  });
}

// A bundle's runtime, one per interface language too: the course's home, the paper list and the Submit all dialog, which
// `quiz bundle build` adds after the page runtime (a single-quiz page carries none of them).
for (const lang of PAGE_LANGS) {
  await build({
    ...PAGE_BUNDLE,
    entryPoints: [join(root, "src/page/bundle/register.ts")],
    outfile: join(root, `dist/bundle.${lang}.js`),
    plugins: [pageCatalog(lang), sharedWithPage],
    logLevel: "warning",
  });
}

// The server module for served pages (`quiz serve`): read by src/serve/ only, so `quiz build` never reads it.
await build({
  ...SERVE_BUNDLE,
  entryPoints: [join(root, "src/serve/module.ts")],
  outfile: join(root, "dist/serve.js"),
  logLevel: "warning",
});

// The reload code of `build --watch --serve`: read by src/serve/ only, and added to the served copy alone.
await build({
  ...RELOAD_BUNDLE,
  entryPoints: [join(root, "src/serve/reload.ts")],
  outfile: join(root, "dist/reload.js"),
  logLevel: "warning",
});

// The review form of `quiz review`: its code and the styles it adds to the page's own (dist/page.css comes first).
await build({
  ...REVIEW_BUNDLE,
  entryPoints: [join(root, "src/review/main.tsx")],
  outfile: join(root, "dist/review.js"),
  logLevel: "warning",
});
writeFileSync(
  join(root, "dist/review.css"),
  `${minifyCss(readFileSync(join(root, "src/review/review.css"), "utf8"))}
`,
);

// The grading form of `quiz grade --web`: its code and the styles it adds to the page's own.
await build({
  ...GRADE_BUNDLE,
  entryPoints: [join(root, "src/grade-form/main.tsx")],
  outfile: join(root, "dist/grade.js"),
  logLevel: "warning",
});
writeFileSync(
  join(root, "dist/grade.css"),
  `${minifyCss(readFileSync(join(root, "src/grade-form/grade.css"), "utf8"))}
`,
);

// The brief form of `quiz brief --web`: its code and the styles it adds to the page's own.
await build({
  ...BRIEF_BUNDLE,
  entryPoints: [join(root, "src/brief-form/main.tsx")],
  outfile: join(root, "dist/brief.js"),
  logLevel: "warning",
});
writeFileSync(
  join(root, "dist/brief.css"),
  `${minifyCss(readFileSync(join(root, "src/brief-form/brief.css"), "utf8"))}
`,
);

const styles = join(root, "src/page/styles");
const css = readdirSync(styles)
  .filter((f) => f.endsWith(".css") && f !== "paper.css" && f !== "bundle.css")
  .sort()
  .map((f) => readFileSync(join(styles, f), "utf8"))
  .join("\n");
const small = minifyCss(css);
writeFileSync(join(root, "dist/page.css"), `${small}\n`);

// A bundle's own styles (the course's home, the paper list) are their own file: `quiz bundle build` adds them after the
// page's, so a single-quiz page carries none of them and stays as it was.
writeFileSync(
  join(root, "dist/bundle.css"),
  `${minifyCss(readFileSync(join(styles, "bundle.css"), "utf8"))}
`,
);

// The printed paper's styles are their own file: `quiz build --print` reads it, and the page never carries it.
writeFileSync(join(root, "dist/paper.css"), `${minifyCss(readFileSync(join(styles, "paper.css"), "utf8"))}\n`);
