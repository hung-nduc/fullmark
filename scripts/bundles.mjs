import { resolve } from "node:path";

// The esbuild options of the two bundles fullmark ships, in one place: tsup.config.ts (the CLI), scripts/build-page.mjs
// (the page runtime) and scripts/notices.mjs (which reads the packages out of the same bundles, so the notices are made
// from what ships) all import them (TECHNICAL_DESIGN.md, section 3, "Licences").

/** The page code is TSX: Preact's JSX runtime (the CLI renders the same components to HTML). */
export const JSX = { jsx: "automatic", jsxImportSource: "preact" };

/** `yaml` is CommonJS and calls require("process"); the bundle is ESM, so give those calls a require. */
export const CLI_BANNER =
  '#!/usr/bin/env node\nimport { createRequire as __fullmarkCreateRequire } from "node:module";\nconst require = __fullmarkCreateRequire(import.meta.url);';

/**
 * Left in node_modules: KaTeX and Shiki load only when a quiz uses them (a bundled copy would be parsed at every start).
 * The same set twice, as tsup and esbuild each spell it.
 */
export const CLI_EXTERNAL_PATTERNS = [/^shiki(\/|$)/, /^@shikijs\//];
export const CLI_EXTERNAL = ["katex", "shiki", "shiki/*", "@shikijs/*"];

/** What the CLI bundle is, for tsup and for esbuild alike. `splitting`: a command imported lazily is its own chunk. */
export const CLI_BUNDLE = {
  format: "esm",
  target: "node22",
  platform: "node",
  splitting: true,
  banner: { js: CLI_BANNER },
  ...JSX,
};

/** The page runtime: one minified IIFE for the browser. */
export const PAGE_BUNDLE = {
  bundle: true,
  minify: true,
  format: "iife",
  platform: "browser",
  target: "es2022",
  legalComments: "none",
  ...JSX,
};

/**
 * The page runtime is built once per interface language: this plugin swaps `src/page/catalog.ts` (both catalogs, as
 * the CLI needs them) for `catalog-<lang>.ts`, so each runtime carries its own catalog alone (TECHNICAL_DESIGN.md,
 * section 9, "Only the chosen catalog is bundled"). The bundle runtime is built with it too, for its own texts
 * (`bundleCatalog`, step 12, G2).
 */
export const pageCatalog = (lang) => ({
  name: "page-catalog",
  setup(build) {
    build.onResolve({ filter: /(^|\/)catalog$/ }, (args) => {
      const target = resolve(args.resolveDir, args.path);
      if (target !== resolve(import.meta.dirname, "../src/page/catalog")) return undefined;
      return { path: `${target}-${lang}.ts` };
    });
  },
});

/**
 * What the bundle runtime does not carry: Preact and the signals are the page runtime's own, which it fills in
 * `globalThis.fullmarkPage` for a bundle page (src/page/main.tsx), since two copies of Preact cannot render one tree.
 * The bundle runtime's imports of these four packages are read from there.
 */
export const SHARED_WITH_PAGE = ["preact", "preact/hooks", "preact/jsx-runtime", "@preact/signals"];
export const sharedWithPage = {
  name: "shared-with-page",
  async setup(build) {
    const names = {};
    for (const spec of SHARED_WITH_PAGE) names[spec] = Object.keys(await import(spec)).filter((k) => k !== "default");
    build.onResolve({ filter: /^(preact|preact\/hooks|preact\/jsx-runtime|@preact\/signals)$/ }, (args) => ({
      path: args.path,
      namespace: "fm-shared",
    }));
    build.onLoad({ filter: /.*/, namespace: "fm-shared" }, (args) => ({
      loader: "js",
      contents: `const m = globalThis.fullmarkPage[${JSON.stringify(args.path)}];\n${names[args.path]
        .map((n) => `export const ${n} = m.${n};`)
        .join("\n")}\n`,
    }));
  },
};

/** The interface languages a page runtime is built for: `dist/page.<lang>.js`. */
export const PAGE_LANGS = ["en", "vi"];

/**
 * The browser half of `src/serve/` (`dist/serve.js`): a second IIFE beside the page runtime, added only to a page built
 * in memory for serving (TECHNICAL_DESIGN.md, section 7, foundation 9). The forms of later slices are their own
 * entries in the same way.
 */
export const SERVE_BUNDLE = { ...PAGE_BUNDLE };

/**
 * The reload code (`dist/reload.js`): its own IIFE, which only the copy of a page that `build --watch --serve` serves
 * carries (G31). It shares nothing with `dist/serve.js`: a reloading page has no submit or autosave code.
 */
export const RELOAD_BUNDLE = { ...PAGE_BUNDLE };

/**
 * The review form (`dist/review.js`): its own IIFE beside `dist/serve.js`, which only the page `quiz review` builds in
 * memory carries. It is the whole form, so it has no page runtime and no server module with it.
 */
export const REVIEW_BUNDLE = { ...PAGE_BUNDLE };

/** The grading form (`dist/grade.js`): its own IIFE beside `dist/review.js`, carried only by the page `quiz grade --web` builds. */
export const GRADE_BUNDLE = { ...PAGE_BUNDLE };

/** The brief form (`dist/brief.js`): its own IIFE beside `dist/grade.js`, carried only by the page `quiz brief --web` builds. */
export const BRIEF_BUNDLE = { ...PAGE_BUNDLE };
