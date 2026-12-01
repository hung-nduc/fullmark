import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A command loads only what it uses (TECHNICAL_DESIGN.md, section 7, "CLI startup"). tsup splits `dist/` into chunks
 * with the commands' lazy `import()` as the boundaries; this reads the chunks' static `import` lines (the ones Node
 * runs at load) and checks that `--version`, `--acknowledgements`, `check`, `rules`, `ids`, `grade`, `inspect`, `new`, `template`, `stats`, `guide`, `agent-guide`, `shell-init` and `__complete` never reach the page builder, the
 * page renderer (Preact and the components) or the Markdown-to-HTML path of `build`, and never reach the library
 * (`src/library/`); `library init`, `status`, `path`, `register`, `list`, `info`, `stats`, `grade` (without `--web`), `rename`, `rm` and `template add` reach neither the page builder, the renderer nor the server; `library take` loads the server only when it serves, never for `--dry-run`; `library share` loads the page builder and no server; `library review` loads the form's server and page builder through `quiz review`'s chunk only; `library publish NAME --on` loads neither, and its sync loads the page builder and no server; `library import` loads neither the page builder nor the server.
 */
const dist = resolve(import.meta.dirname, "..", "dist");
const files = readdirSync(dist).filter((f) => f.endsWith(".js"));

/** esbuild leaves a `// path` comment above each module it bundles. */
const BUILD_ONLY = [
  "// node_modules/preact/",
  "// node_modules/preact-render-to-string/",
  "// node_modules/@preact/signals",
  "// src/page/",
  "// src/build/render.ts",
  "// src/build/page.ts",
  "// src/cli/build.ts",
];

/** The one-shot server (`src/serve/`): only the commands that serve load it. */
const SERVE_ONLY = ["// src/serve/"];

/** The library's store: only the `library` commands load it. */
const LIBRARY_ONLY = ["// src/library/", "// src/cli/library-"];

/** The terminal form's prompts (`@clack/prompts`): only `brief --tui` loads them. */
const CLACK = ["// node_modules/@clack/", "// node_modules/sisteransi/", "// node_modules/fast-wrap-ansi/"];

/** The code blocks highlighter and the maths: loaded from node_modules, only by a command that builds a page. */
const HIGHLIGHT = ["// src/build/highlight.ts", 'from "shiki', 'from "katex', 'from "@shikijs/'];

/** The chunk that holds a source file, found by esbuild's `// path` comment. */
function chunkWith(marker: string): string {
  const name = files.find((f) => readFileSync(join(dist, f), "utf8").includes(marker));
  if (!name) throw new Error(`no chunk of dist/ holds ${marker}: run npm run build`);
  return name;
}

/**
 * A command's chunk, `<prefix>-<HASH>.js`, else `<prefix>.js`. The hash is matched exactly: a prefix match took
 * `grade-web-*.js` for `grade` when the hash sorted after "web" (NTFS lists names case-insensitively).
 */
function entry(prefix: string): string {
  const hashed = new RegExp(`^${prefix}-[A-Z0-9]{8}\\.js$`);
  const name = files.find((f) => hashed.test(f)) ?? files.find((f) => f === `${prefix}.js`);
  if (!name) throw new Error(`dist/${prefix}*.js not found: run npm run build`);
  return name;
}

/** The file and every file it imports statically, however deep. Dynamic `import()` is not followed. */
function closure(start: string): string[] {
  const seen = new Set<string>();
  const queue = [start];
  while (queue.length > 0) {
    const file = queue.pop() as string;
    if (seen.has(file)) continue;
    seen.add(file);
    const text = readFileSync(join(dist, file), "utf8");
    for (const m of text.matchAll(
      /^(?:import|export)\b[^"';]*?\bfrom\s*"\.\/([^"]+\.js)"|^import\s*"\.\/([^"]+\.js)"/gm,
    )) {
      queue.push((m[1] ?? m[2]) as string);
    }
  }
  return [...seen];
}

function textOf(list: string[]): string {
  return list.map((f) => readFileSync(join(dist, f), "utf8")).join("\n");
}

describe("what each command loads", () => {
  it("the build command does hold the page builder (so the check below is not empty)", () => {
    const text = textOf(closure(entry("build")));
    for (const marker of BUILD_ONLY) expect(text, marker).toContain(marker);
  });

  it("the replay command holds the page builder, and `replay --help` (main) does not", () => {
    const text = textOf(closure(entry("replay-command")));
    for (const marker of BUILD_ONLY) expect(text, marker).toContain(marker);
  });

  it("the serve command holds the page builder and the server (so the checks below are not empty)", () => {
    const text = textOf(closure(entry("serve")));
    for (const marker of [...BUILD_ONLY, ...SERVE_ONLY]) expect(text, marker).toContain(marker);
  });

  it("the review command holds the page builder and the server, and the form is not in its chunks (dist/review.js is a bundle of its own)", () => {
    const review = chunkWith("// src/cli/review.ts");
    const text = textOf(closure(review));
    for (const marker of [...BUILD_ONLY, ...SERVE_ONLY]) {
      expect(text, marker).toContain(marker);
    }
    // the form's code and its words belong to the browser bundle, never to the CLI
    expect(text).not.toContain("// src/review/");
    expect(text).not.toContain("// src/core/i18n/review.ts");
    // a command of its own: `main` and `check` reach it by no static import
    expect(closure(entry("main"))).not.toContain(review);
    expect(closure(entry("check"))).not.toContain(review);
    expect(readFileSync(join(dist, entry("main")), "utf8")).toContain(`import("./${review}")`);
    for (const marker of CLACK) expect(text, marker).not.toContain(marker);
  });

  it("grade --web is a chunk of its own with the page builder and the server, and the form is not in it (dist/grade.js)", () => {
    const web = chunkWith("// src/cli/grade-web.ts");
    const text = textOf(closure(web));
    for (const marker of [...BUILD_ONLY, ...SERVE_ONLY]) expect(text, marker).toContain(marker);
    expect(text).not.toContain("// src/grade-form/");
    expect(text).not.toContain("// src/core/i18n/grade.ts");
    // `grade` without --web reaches it by a dynamic import only: it loads neither the server nor the form
    expect(closure(entry("main"))).not.toContain(web);
    expect(closure(entry("grade"))).not.toContain(web);
    expect(closure(entry("check"))).not.toContain(web);
    expect(readFileSync(join(dist, entry("grade")), "utf8")).toContain(`import("./${web}")`);
    for (const marker of CLACK) expect(text, marker).not.toContain(marker);
  });

  it("grade reads a sitting file through a lazy import: a plain results file loads nothing new (step 9)", () => {
    const sitting = chunkWith("// src/core/attempt/sitting.ts");
    const grade = closure(entry("grade"));
    expect(grade).not.toContain(sitting);
    expect(closure(entry("main"))).not.toContain(sitting);
    expect(closure(entry("check"))).not.toContain(sitting);
    expect(readFileSync(join(dist, entry("grade")), "utf8")).toContain(`import("./${sitting}")`);
    // the sitting reader is not the page builder: a sitting file is graded with neither it nor the bundle's code
    const text = textOf(closure(sitting));
    for (const marker of [...BUILD_ONLY, ...SERVE_ONLY]) expect(text, marker).not.toContain(marker);
    expect(textOf(grade)).not.toContain("// src/core/bundle/");
  });

  it("--log's writer is a chunk of its own: no command loads it unless the flag is given (step 11)", () => {
    const writer = chunkWith("// src/cli/log-file.ts");
    for (const name of ["main", "check", "build", "bundle-build", "library-publish", "library-sync", "grade"]) {
      expect(closure(entry(name)), name).not.toContain(writer);
    }
    for (const name of ["build", "bundle-build", "library-publish"]) {
      expect(textOf(closure(entry(name))), name).toContain(`import("./${writer}")`);
    }
    // and it is small: the time, the paths and the file system, nothing of the page builder or the server
    const text = textOf(closure(writer));
    for (const marker of [...BUILD_ONLY, ...SERVE_ONLY, ...LIBRARY_ONLY]) expect(text, marker).not.toContain(marker);
  });

  it("the build and replay commands never load the server", () => {
    for (const name of ["build", "replay-command"]) {
      const text = textOf(closure(entry(name)));
      for (const marker of SERVE_ONLY) expect(text, `${name}: ${marker}`).not.toContain(marker);
    }
  });

  it("the watcher and the reload server are a chunk of their own, loaded by a dynamic import() for `--watch`", () => {
    const watch = chunkWith("// src/cli/build-watch.ts");
    const text = textOf(closure(watch));
    for (const marker of ["// src/cli/watcher.ts", "// src/serve/reload-server.ts", "// src/build/reload.ts"]) {
      expect(text, marker).toContain(marker);
    }
    expect(readFileSync(join(dist, chunkWith("// src/cli/build.ts")), "utf8")).toContain(`import("./${watch}")`);
    // a plain build, and `check`, never load it or the server
    expect(closure(entry("build"))).not.toContain(watch);
    expect(closure(entry("check"))).not.toContain(watch);
    expect(textOf(closure(entry("check")))).not.toContain("// src/serve/");
  });

  it("the prompts are a chunk of their own, loaded by a dynamic import() when the form starts", () => {
    const prompts = chunkWith("// node_modules/@clack/prompts/");
    const text = textOf(closure(prompts));
    for (const marker of CLACK) expect(text, marker).toContain(marker);
    const form = chunkWith("// src/cli/brief-tui.ts");
    expect(readFileSync(join(dist, form), "utf8")).toContain(`import("./${prompts}")`);
    expect(closure(form)).not.toContain(prompts);
    expect(closure(chunkWith("// src/cli/brief.ts"))).not.toContain(prompts);
  });

  it("--background is a chunk of its own, loaded by a dynamic import() from the one-shot servers' registrations and nowhere else", () => {
    const background = chunkWith("// src/cli/background.ts");
    const flag = chunkWith("// src/cli/commands/background-flag.ts");
    expect(readFileSync(join(dist, flag), "utf8")).toContain(`import("./${background}")`);
    expect(closure(flag)).not.toContain(background);
    // the spawning code is in no command's static closure, the commands that serve included
    for (const start of [entry("main"), entry("check"), entry("serve"), entry("build"), entry("grade")]) {
      expect(closure(start), start).not.toContain(background);
      expect(textOf(closure(start)), start).not.toContain("// src/cli/background.ts");
    }
    // the chunk holds neither the server nor the page builder, nor the library
    const text = textOf(closure(background));
    for (const marker of [...SERVE_ONLY, ...BUILD_ONLY, ...LIBRARY_ONLY]) expect(text, marker).not.toContain(marker);
  });

  it("brief --web is a chunk of its own with the server, and the form is not in it (dist/brief.js)", () => {
    const web = chunkWith("// src/cli/brief-web.ts");
    const text = textOf(closure(web));
    for (const marker of [...SERVE_ONLY, "// src/build/brief-form.ts"]) expect(text, marker).toContain(marker);
    // the form's code and its words belong to the browser bundle, never to the CLI; it needs no page builder either
    expect(text).not.toContain("// src/brief-form/");
    expect(text).not.toContain("// src/core/i18n/brief.ts");
    expect(text).not.toContain("// src/page/");
    expect(text).not.toContain("// src/build/page.ts");
    for (const marker of CLACK) expect(text, marker).not.toContain(marker);
    // `brief` through flags and `--tui` reach it by a dynamic import only: they load neither the server nor the form
    const brief = chunkWith("// src/cli/brief.ts");
    expect(readFileSync(join(dist, brief), "utf8")).toContain(`import("./${web}")`);
    expect(closure(brief)).not.toContain(web);
    expect(textOf(closure(brief))).not.toContain("// src/serve/");
    const tui = chunkWith("// src/cli/brief-tui.ts");
    expect(closure(tui)).not.toContain(web);
    expect(textOf(closure(tui))).not.toContain("// src/serve/");
    expect(closure(entry("main"))).not.toContain(web);
    expect(closure(entry("check"))).not.toContain(web);
    expect(textOf(closure(entry("check")))).not.toContain("// src/serve/");
  });

  for (const [name, start] of [
    ["main", entry("main")],
    ["check", entry("check")],
    ["brief through flags", chunkWith("// src/cli/brief.ts")],
    ["brief --web", chunkWith("// src/cli/brief-web.ts")],
    ["build", entry("build")],
    ["serve", entry("serve")],
  ] as const) {
    it(`${name} never loads @clack/prompts`, () => {
      const text = textOf(closure(start));
      for (const marker of CLACK) expect(text, marker).not.toContain(marker);
    });
  }

  for (const name of [
    "main",
    "check",
    "rules",
    "ids",
    "grade",
    "acknowledgements",
    "inspect",
    "new",
    "template",
    "stats",
    "guide",
    "bundle-check",
  ]) {
    it(`${name} never loads the one-shot server`, () => {
      const text = textOf(closure(entry(name)));
      for (const marker of SERVE_ONLY) expect(text, marker).not.toContain(marker);
    });

    it(`${name} never loads the library`, () => {
      const text = textOf(closure(entry(name)));
      for (const marker of LIBRARY_ONLY) expect(text, marker).not.toContain(marker);
    });

    it(`${name} never reaches the page builder, the renderer or the build's Markdown-to-HTML path`, () => {
      const list = closure(entry(name));
      expect(list.some((f) => f.startsWith("build-"))).toBe(false);
      const text = textOf(list);
      for (const marker of BUILD_ONLY) expect(text, marker).not.toContain(marker);
    });
  }

  it("bundle check and bundle build are chunks of their own: only the build holds the page builder, neither the server, the library or the prompts, and no other command reaches them", () => {
    const check = entry("bundle-check");
    const build = entry("bundle-build");
    expect(build).not.toBe(check);
    const built = textOf(closure(build));
    for (const marker of BUILD_ONLY) expect(built, marker).toContain(marker);
    for (const marker of [...SERVE_ONLY, ...LIBRARY_ONLY, ...CLACK]) expect(built, marker).not.toContain(marker);
    // `bundle check` is `check` and the bundle's rules, no more
    const checked = textOf(closure(check));
    expect(checked).toContain("// src/core/bundle/rules.ts");
    expect(checked).toContain("// src/core/bundle/schema.ts");
    for (const marker of [...BUILD_ONLY, ...SERVE_ONLY, ...LIBRARY_ONLY, ...CLACK, ...HIGHLIGHT])
      expect(checked, marker).not.toContain(marker);
    expect(closure(check).some((f) => f.startsWith("build-"))).toBe(false);
    // `bundle build` reaches the page builder through `build`'s chunk, and `bundle check` does not reach `bundle build`
    expect(closure(check)).not.toContain(build);
    // main reaches both by a dynamic import() only; no other command loads them
    for (const chunk of [check, build]) {
      expect(readFileSync(join(dist, entry("main")), "utf8")).toContain(`import("./${chunk}")`);
      for (const name of ["main", "check", "build", "grade", "rules", "inspect", "stats"]) {
        expect(closure(entry(name)), `${name} -> ${chunk}`).not.toContain(chunk);
      }
    }
  });

  it("bundle grade is a chunk of its own: it grades with quiz grade's chunk and loads neither the page builder, the server, the library nor the prompts, and no other command reaches it", () => {
    const chunk = entry("bundle-grade");
    const text = textOf(closure(chunk));
    for (const marker of [...BUILD_ONLY, ...SERVE_ONLY, ...LIBRARY_ONLY, ...CLACK, ...HIGHLIGHT])
      expect(text, marker).not.toContain(marker);
    expect(closure(chunk).some((f) => f.startsWith("build-"))).toBe(false);
    // no second grader: it loads `quiz grade`'s own chunk when it runs (a dynamic import), and `grade --web` stays out
    expect(readFileSync(join(dist, chunk), "utf8")).toContain(`import("./${entry("grade")}")`);
    expect(closure(chunk)).not.toContain(entry("grade"));
    expect(text).not.toContain("// src/cli/grade-web.ts");
    expect(readFileSync(join(dist, entry("main")), "utf8")).toContain(`import("./${chunk}")`);
    for (const name of [
      "main",
      "check",
      "build",
      "grade",
      "bundle-check",
      "bundle-build",
      "rules",
      "inspect",
      "stats",
    ]) {
      expect(closure(entry(name)), `${name} -> ${chunk}`).not.toContain(chunk);
    }
  });

  it("no other command loads the bundle's core: check, build, grade and the rest never reach src/core/bundle", () => {
    for (const name of [
      "main",
      "check",
      "build",
      "grade",
      "rules",
      "ids",
      "inspect",
      "stats",
      "new",
      "template",
      "guide",
    ]) {
      expect(textOf(closure(entry(name))), name).not.toContain("// src/core/bundle/");
    }
  });

  it("guide and agent-guide are one chunk of their own, reached by a dynamic import() from main, and load no page builder, server, library or prompts (they read a file of the package)", () => {
    const chunk = chunkWith("// src/cli/guide.ts");
    const text = textOf(closure(chunk));
    for (const m of [...BUILD_ONLY, ...SERVE_ONLY, ...LIBRARY_ONLY, ...CLACK]) expect(text, m).not.toContain(m);
    expect(closure(chunk).some((f) => f.startsWith("build-"))).toBe(false);
    expect(closure(entry("main"))).not.toContain(chunk);
    expect(readFileSync(join(dist, entry("main")), "utf8")).toContain(`import("./${chunk}")`);
    // and the commands that do not print a guide never reach it
    for (const name of ["check", "grade", "inspect", "stats", "build"])
      expect(closure(entry(name))).not.toContain(chunk);
  });

  it("plain guide loads nothing new: the styled renderer is a chunk of its own, reached from guide by a dynamic import() alone, and so is the highlighter, which loads Shiki only when a block needs it", () => {
    const guide = chunkWith("// src/cli/guide.ts");
    const render = chunkWith("// src/cli/guide-render.ts");
    const highlight = chunkWith("// src/build/highlight.ts");
    expect(render).not.toBe(guide);
    // the guide's own closure (what `quiz guide --plain` loads) holds no Markdown parser, no renderer, no highlighter
    const plain = closure(guide);
    expect(plain).not.toContain(render);
    expect(plain).not.toContain(highlight);
    const plainText = textOf(plain);
    for (const m of ["// src/cli/guide-render.ts", "// node_modules/markdown-it/", ...HIGHLIGHT])
      expect(plainText, m).not.toContain(m);
    expect(readFileSync(join(dist, guide), "utf8")).toContain(`import("./${render}")`);
    // the renderer is the parser and the renderer: no page builder, server, library or prompts, and no Shiki yet
    const styled = closure(render);
    expect(styled).not.toContain(highlight);
    const styledText = textOf(styled);
    expect(styledText).toContain("// node_modules/markdown-it/");
    for (const m of [...BUILD_ONLY, ...SERVE_ONLY, ...LIBRARY_ONLY, ...CLACK, ...HIGHLIGHT])
      expect(styledText, m).not.toContain(m);
    expect(styled.some((f) => f.startsWith("build-"))).toBe(false);
    // the highlighter is reached by a dynamic import() of the renderer, and it loads Shiki by one of its own
    expect(readFileSync(join(dist, render), "utf8")).toMatch(/import\("\.\/highlight-[A-Z0-9]+\.js"\)/);
    expect(readFileSync(join(dist, highlight), "utf8")).toContain('import("shiki/core")');
    expect(readFileSync(join(dist, highlight), "utf8")).not.toMatch(/^import\b[^\n]*from "shiki/m);
    // no other command reaches the renderer
    for (const name of ["main", "check", "grade", "inspect", "stats", "build"])
      expect(closure(entry(name)), name).not.toContain(render);
  });

  it("__complete is a chunk of its own, reached by a dynamic import() from main, and loads nothing but the command tree: its sources are a second chunk, loaded only for a value, and neither reaches the page builder, the renderer, the server, the highlighter or the prompts", () => {
    const chunk = chunkWith("// src/cli/complete.ts");
    const sources = chunkWith("// src/cli/complete-sources.ts");
    expect(sources).not.toBe(chunk);
    // the walk itself reads no file of the user's and loads no parser: only a value does
    const walk = textOf(closure(chunk));
    for (const m of [...BUILD_ONLY, ...SERVE_ONLY, ...LIBRARY_ONLY, ...CLACK, ...HIGHLIGHT])
      expect(walk, m).not.toContain(m);
    for (const m of ["// src/core/rules/", "// src/core/parse/", "// node_modules/zod/", "// node_modules/smol-toml/"])
      expect(walk, m).not.toContain(m);
    expect(closure(chunk)).not.toContain(sources);
    expect(readFileSync(join(dist, chunk), "utf8")).toContain(`import("./${sources}")`);
    // the sources read the library's index, the config, the templates, the rules and one quiz: no page, no server
    const values = textOf(closure(sources));
    for (const m of [...BUILD_ONLY, ...SERVE_ONLY, ...CLACK, ...HIGHLIGHT]) expect(values, m).not.toContain(m);
    expect(values).toContain("// src/library/index-file.ts");
    expect(closure(sources).some((f) => f.startsWith("build-"))).toBe(false);
    // the brief flags' values come from the question file through a dynamic import() of brief's help chunk
    const help = chunkWith("// src/cli/brief-help.ts");
    expect(closure(chunk)).not.toContain(help);
    expect(readFileSync(join(dist, chunk), "utf8")).toContain(`import("./${help}")`);
    // main reaches it by a dynamic import() only, and the commands that do not complete never reach it
    expect(closure(entry("main"))).not.toContain(chunk);
    expect(closure(entry("main"))).not.toContain(sources);
    expect(readFileSync(join(dist, entry("main")), "utf8")).toContain(`import("./${chunk}")`);
    for (const name of ["check", "grade", "inspect", "stats", "build"]) {
      expect(closure(entry(name))).not.toContain(chunk);
      expect(closure(entry(name))).not.toContain(sources);
    }
  });

  it("shell-init is a chunk of its own, reached by a dynamic import() from main, and loads no page builder, server, library or prompts (it prints a file of the package)", () => {
    const chunk = chunkWith("// src/cli/shell-init.ts");
    const text = textOf(closure(chunk));
    for (const m of [...BUILD_ONLY, ...SERVE_ONLY, ...LIBRARY_ONLY, ...CLACK, ...HIGHLIGHT])
      expect(text, m).not.toContain(m);
    expect(closure(chunk).some((f) => f.startsWith("build-"))).toBe(false);
    expect(closure(entry("main"))).not.toContain(chunk);
    expect(readFileSync(join(dist, entry("main")), "utf8")).toContain(`import("./${chunk}")`);
    for (const name of ["check", "grade", "inspect", "stats", "build"])
      expect(closure(entry(name))).not.toContain(chunk);
  });

  it("library take is a chunk of its own with the library, reached by a dynamic import() from main, and loads the server and the page builder only by a dynamic import() when it serves (so --dry-run never loads them)", () => {
    const chunk = chunkWith("// src/cli/library-take.ts");
    const text = textOf(closure(chunk));
    expect(text).toContain("// src/library/");
    for (const m of [...BUILD_ONLY, ...SERVE_ONLY, ...CLACK]) expect(text, m).not.toContain(m);
    // the server and the page builder are `serve`'s chunk, which `take` imports when it is about to serve
    const serve = chunkWith("// src/cli/serve.ts");
    expect(serve).not.toBe(chunk);
    expect(closure(chunk)).not.toContain(serve);
    expect(readFileSync(join(dist, chunk), "utf8")).toContain(`import("./${serve}")`);
    const served = textOf(closure(serve));
    for (const m of [...BUILD_ONLY, ...SERVE_ONLY]) expect(served, m).toContain(m);
    expect(closure(entry("main"))).not.toContain(chunk);
    expect(readFileSync(join(dist, entry("main")), "utf8")).toContain(`import("./${chunk}")`);
    // the commands that only read the library never reach it
    for (const marker of ["// src/cli/library-list.ts", "// src/cli/library-info.ts", "// src/cli/library-status.ts"])
      expect(closure(chunkWith(marker))).not.toContain(chunk);
  });

  it("the filters of `library list` (the query parser) load for `library list` and for Tab on its terms, and for nothing else (step 10)", () => {
    const marker = "// src/cli/library-query.ts";
    const query = chunkWith(marker);
    const list = chunkWith("// src/cli/library-list.ts");
    const complete = chunkWith("// src/cli/complete.ts");
    // `library list` reaches it, by a static import: it is the command's own
    expect(closure(list)).toContain(query);
    // `__complete` loads it only through a dynamic import(), for a term or `--sort` (the walk itself never holds it)
    expect(closure(complete)).not.toContain(query);
    expect(readFileSync(join(dist, complete), "utf8")).toMatch(/import\("\.\/library-query-[A-Z0-9]{8}\.js"\)/);
    // no other command's chunk holds it, and neither do `main` and the commands that are not the library's
    for (const name of ["main", "check", "rules", "ids", "grade", "inspect", "new", "template", "stats", "guide"]) {
      expect(textOf(closure(entry(name))), name).not.toContain(marker);
    }
    for (const other of [
      "// src/cli/library-info.ts",
      "// src/cli/library-status.ts",
      "// src/cli/library-stats.ts",
      "// src/cli/library-register.ts",
      "// src/cli/library-rm.ts",
      "// src/cli/library-rename.ts",
      "// src/cli/library-grade.ts",
      "// src/cli/library-init.ts",
    ]) {
      expect(textOf(closure(chunkWith(other))), other).not.toContain(marker);
    }
  });

  it("library replay is a chunk of its own with the page builder and the library but not the server, reached by a dynamic import() from main", () => {
    const chunk = chunkWith("// src/cli/library-replay.ts");
    const text = textOf(closure(chunk));
    for (const m of [...BUILD_ONLY, "// src/library/"]) expect(text, m).toContain(m);
    for (const m of [...SERVE_ONLY, ...CLACK]) expect(text, m).not.toContain(m);
    expect(closure(entry("main"))).not.toContain(chunk);
    expect(readFileSync(join(dist, entry("main")), "utf8")).toContain(`import("./${chunk}")`);
  });

  it("library grade --web is a chunk of its own, reached by a dynamic import() from library grade, and loads the form's server and page builder through quiz grade --web's chunk", () => {
    const grade = chunkWith("// src/cli/library-grade.ts");
    const web = chunkWith("// src/cli/library-grade-web.ts");
    const form = chunkWith("// src/cli/grade-web.ts");
    expect(web).not.toBe(grade);
    // `library grade` without --web reaches neither by a static import, and `main` reaches none of the three
    expect(closure(grade)).not.toContain(web);
    expect(closure(grade)).not.toContain(form);
    expect(readFileSync(join(dist, grade), "utf8")).toContain(`import("./${web}")`);
    expect(closure(entry("main"))).not.toContain(web);
    // the server and the page builder are `quiz grade --web`'s own chunk, a dynamic import from the web chunk
    expect(closure(web)).not.toContain(form);
    expect(readFileSync(join(dist, web), "utf8")).toContain(`import("./${form}")`);
    const text = textOf(closure(form));
    for (const m of [...BUILD_ONLY, ...SERVE_ONLY]) expect(text, m).toContain(m);
    for (const m of CLACK) expect(text, m).not.toContain(m);
  });

  it("library share is a chunk of its own with the page builder and the library but not the server, reached by a dynamic import() from main", () => {
    const chunk = chunkWith("// src/cli/library-share.ts");
    const text = textOf(closure(chunk));
    for (const m of [...BUILD_ONLY, "// src/library/"]) expect(text, m).toContain(m);
    for (const m of [...SERVE_ONLY, ...CLACK]) expect(text, m).not.toContain(m);
    expect(closure(entry("main"))).not.toContain(chunk);
    expect(readFileSync(join(dist, entry("main")), "utf8")).toContain(`import("./${chunk}")`);
  });

  it("the sync of library publish is a chunk of its own with the page builder and the library but not the server, reached by a dynamic import() from library publish, which loads neither", () => {
    const publish = chunkWith("// src/cli/library-publish.ts");
    const sync = chunkWith("// src/cli/library-sync.ts");
    expect(sync).not.toBe(publish);
    const text = textOf(closure(sync));
    for (const m of [...BUILD_ONLY, "// src/library/", "// src/build/shelf-index.ts"]) expect(text, m).toContain(m);
    for (const m of [...SERVE_ONLY, ...CLACK]) expect(text, m).not.toContain(m);
    // `publish NAME --on` reaches it by a dynamic import only: no page builder, no server
    expect(closure(publish)).not.toContain(sync);
    expect(readFileSync(join(dist, publish), "utf8")).toContain(`import("./${sync}")`);
    expect(closure(entry("main"))).not.toContain(sync);
    expect(closure(entry("main"))).not.toContain(publish);
    expect(readFileSync(join(dist, entry("main")), "utf8")).toContain(`import("./${publish}")`);
    // `check` and the core commands never reach the shelf's code
    for (const name of ["check", "grade", "inspect", "stats"])
      expect(textOf(closure(entry(name))), name).not.toContain("// src/build/shelf-index.ts");
  });

  it("library review is a chunk of its own, reached by a dynamic import() from main, and loads the form's server and page builder through quiz review's chunk by a dynamic import() only", () => {
    const chunk = chunkWith("// src/cli/library-review.ts");
    const form = chunkWith("// src/cli/review.ts");
    expect(chunk).not.toBe(form);
    // the chunk reaches the library, and neither the server nor the page builder by a static import
    const text = textOf(closure(chunk));
    expect(text).toContain("// src/library/");
    for (const m of [...BUILD_ONLY, ...SERVE_ONLY, ...CLACK]) expect(text, m).not.toContain(m);
    expect(closure(chunk)).not.toContain(form);
    expect(readFileSync(join(dist, chunk), "utf8")).toContain(`import("./${form}")`);
    expect(closure(entry("main"))).not.toContain(chunk);
    expect(readFileSync(join(dist, entry("main")), "utf8")).toContain(`import("./${chunk}")`);
    // `quiz review` and `check` never reach the library
    expect(textOf(closure(form))).not.toContain("// src/library/");
    expect(textOf(closure(entry("check")))).not.toContain("// src/library/");
  });

  it("library template add reaches neither the page builder, the renderer nor the server, and `quiz template` reaches no library", () => {
    const chunk = chunkWith("// src/cli/library-template.ts");
    const text = textOf(closure(chunk));
    for (const m of [...BUILD_ONLY, ...SERVE_ONLY, ...CLACK]) expect(text, m).not.toContain(m);
    expect(closure(chunk).some((f) => f.startsWith("build-"))).toBe(false);
    expect(text).toContain("// src/library/");
    expect(closure(entry("main"))).not.toContain(chunk);
    expect(readFileSync(join(dist, entry("main")), "utf8")).toContain(`import("./${chunk}")`);
    expect(textOf(closure(entry("template")))).not.toContain("// src/library/");
  });

  it("`check` and the core commands load nothing from src/library/, and publish and import load nothing from src/serve/ (import no page builder either)", () => {
    for (const name of ["check", "grade", "inspect", "stats"])
      expect(textOf(closure(entry(name))), name).not.toContain("// src/library/");
    for (const marker of [
      "// src/cli/library-publish.ts",
      "// src/cli/library-sync.ts",
      "// src/cli/library-import.ts",
    ])
      expect(textOf(closure(chunkWith(marker))), marker).not.toContain("// src/serve/");
    // import loads no page builder (the BUILD_ONLY files), as the loop below also shows
    for (const m of BUILD_ONLY) expect(textOf(closure(chunkWith("// src/cli/library-import.ts"))), m).not.toContain(m);
  });

  for (const [command, marker] of [
    ["init", "// src/cli/library-init.ts"],
    ["status", "// src/cli/library-status.ts"],
    ["path", "// src/cli/library-path.ts"],
    ["register", "// src/cli/library-register.ts"],
    ["list", "// src/cli/library-list.ts"],
    ["info", "// src/cli/library-info.ts"],
    ["stats", "// src/cli/library-stats.ts"],
    ["grade", "// src/cli/library-grade.ts"],
    ["rename", "// src/cli/library-rename.ts"],
    ["rm", "// src/cli/library-rm.ts"],
    ["publish NAME --on | --off", "// src/cli/library-publish.ts"],
    ["import", "// src/cli/library-import.ts"],
  ] as const) {
    it(`library ${command} is a chunk of its own, reached by a dynamic import() from main, and never loads the page builder, the renderer or the server`, () => {
      const chunk = chunkWith(marker);
      const list = closure(chunk);
      const text = textOf(list);
      for (const m of [...BUILD_ONLY, ...SERVE_ONLY, ...CLACK]) expect(text, m).not.toContain(m);
      expect(list.some((f) => f.startsWith("build-"))).toBe(false);
      expect(text).toContain("// src/library/");
      expect(closure(entry("main"))).not.toContain(chunk);
      expect(readFileSync(join(dist, entry("main")), "utf8")).toContain(`import("./${chunk}")`);
    });
  }
});
