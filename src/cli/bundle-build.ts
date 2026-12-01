import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { languagesUsed, loadHighlighter } from "../build/highlight";
import { type BuildQuiz, buildPage } from "../build/page";
import { katexTools } from "../build/tex";
import { ISO_TIME } from "../core/config/build-file";
import { FONT_CHOICES, FONT_REGISTRY, type FontsChoice } from "../core/fonts";
import type { Quiz } from "../core/ir";
import type { Issue } from "../core/issue";
import type { PageBundle } from "../page/data";
import { type WriteError, writeFileAtomic } from "./atomic";
import { type BuildIo, megabytes, runtimeFolder, runtimeReaders } from "./build";
import { type BundleChecked, checkBundle, describeBundle, exitOf, type PaperResult } from "./bundle-check";
import { humanIssue, issueJson } from "./check";
import { UI_LANGS } from "./choices";
import { loadConfig, realMachine } from "./config";
import { EXIT, type ExitCode } from "./exit-codes";
import { emit, fail } from "./fail";
import { shownPath } from "./paths";

export type BundleBuildOptions = {
  profile: string | null;
  config: string | null;
  strict: boolean;
  output: string | null;
  builtAt: string | null;
  uiLang: string | null;
  fonts: string | null;
  plain: boolean;
  json: boolean;
  /** `--log FILE` (`log-file.ts`) */
  log?: string | null;
  version: string;
};

/** What a paper adds to the page, roughly: its images as `data:` URIs (4/3 of their bytes), its text and its sheets. */
function weightOf(p: PaperResult): number {
  if (p.outcome.status === "error") return 0;
  const l = p.outcome.loaded;
  const images = l.assets.reduce((n, a) => n + Math.ceil((a.bytes.length * 4) / 3), 0);
  return images + l.text.length + l.sheets.reduce((n, s) => n + s.source.length, 0);
}

/** `quiz bundle build BUNDLE.yaml` (COMMANDS.md): the bundle is checked as `bundle check` does, then written as one page. */
export async function runBundleBuild(file: string, opts: BundleBuildOptions, io: BuildIo): Promise<ExitCode> {
  if (opts.log != null) {
    const opened = (await import("./log-file")).openLog(io, opts.log, opts.json);
    if ("exit" in opened) return opened.exit;
    io = opened.io;
  }
  const refuse = (message: string): ExitCode => {
    fail(io, opts.json, message);
    return EXIT.usage;
  };
  if (opts.builtAt !== null && !ISO_TIME.test(opts.builtAt)) {
    return refuse(`--built-at ${opts.builtAt} is not an ISO date and time, such as 2026-10-24T09:00:00+07:00`);
  }
  if (opts.fonts !== null && !(FONT_CHOICES as readonly string[]).includes(opts.fonts)) {
    return refuse(`--fonts ${opts.fonts} is not one of quiz, all, none`);
  }
  if (opts.uiLang !== null && !(UI_LANGS as readonly string[]).includes(opts.uiLang)) {
    return refuse(`--ui-lang ${opts.uiLang} is not one of en, vi`);
  }

  const checked: BundleChecked = checkBundle(file, opts, io);
  if (checked.status === "error") {
    fail(io, opts.json, checked.message, { file: checked.file });
    return EXIT.usage;
  }
  const unreadable = checked.papers.find((p) => p.outcome.status === "error");
  if (unreadable && unreadable.outcome.status === "error") {
    // a paper that cannot be read is an I/O problem (exit 2), as it is for `build`
    const o = unreadable.outcome;
    emit(io, opts.json, { status: "error", file: o.file, message: o.message });
    const { err } = describeBundle(checked, false);
    for (const line of err) io.err(line);
    return EXIT.usage;
  }
  const issues: Issue[] = [
    ...checked.papers.flatMap((p) => (p.outcome.status === "error" ? [] : p.outcome.issues)),
    ...checked.issues,
  ];
  const { def } = checked;
  if (checked.status === "failed" || def === null || checked.hash === null) {
    // nothing is written; the output is `bundle check`'s
    emit(io, opts.json, {
      status: "failed",
      output: null,
      bytes: null,
      errors: issues.filter((i) => i.level === "error").map(issueJson),
      warnings: issues.filter((i) => i.level === "warning").map(issueJson),
    });
    if (!opts.json) {
      const { out, err } = describeBundle(checked, false);
      for (const line of out) io.out(line);
      for (const line of err) io.err(line);
    }
    return exitOf(checked);
  }

  const papers = checked.papers.flatMap((p) => (p.outcome.status === "error" ? [] : [{ p, o: p.outcome }]));
  const out: string[] = [];
  for (const { o } of papers) for (const issue of o.issues) out.push(...humanIssue(issue, false));

  // the page runtime sits next to the program
  const readers = runtimeReaders(io);
  const runtime = readers.runtime();
  // a bundle's own styles, after the page's (`dist/bundle.css`): a single-quiz page carries none of them
  const bundleCss = readers.bundleCss();
  const bundleRuntime = readers.bundleRuntime();
  if (runtime === null || bundleCss === null || bundleRuntime === null) {
    // the refusal names what is missing: the page runtime, the bundle runtime or its styles
    const folder = io.runtimeDir ?? runtimeFolder();
    const absent = (names: string[]): string[] => names.filter((n) => !existsSync(join(folder, n)));
    const groups: [string, string[]][] = [
      ["the page runtime", absent(["page.en.js", "page.vi.js", "page.css"])],
      ["the bundle runtime", absent(["bundle.en.js", "bundle.vi.js"])],
      ["the bundle's styles", absent(["bundle.css"])],
    ];
    const lacking = groups.flatMap(([what, files]) => (files.length > 0 ? [`${what} (${files.join(", ")})`] : []));
    const named = lacking.length > 0 ? lacking : ["the page runtime"];
    return refuse(
      `${named.join(" and ")} ${named.length > 1 ? "are" : "is"} missing next to the program: run \`npm run build\``,
    );
  }

  // `--fonts`, else the machine config's `fonts`, else the papers' shared font
  const machine = io.machine ?? { ...realMachine(), cwd: io.cwd };
  const machineFonts = loadConfig(machine, dirname(resolve(io.cwd, file)), opts.config).layers.user?.fonts ?? null;
  const fonts: FontsChoice = (opts.fonts as FontsChoice | null) ?? machineFonts ?? "quiz";
  const fontsGiven = opts.fonts !== null || machineFonts !== null;
  const firstQuiz = papers[0]?.o.loaded.quiz as Quiz;
  const front = firstQuiz.frontMatter;
  if (fonts === "none" && front.look === "locked" && front.font !== "system") {
    const family = FONT_REGISTRY[front.font].family;
    const issue: Issue = {
      rule: "build.font-not-embedded",
      level: opts.strict ? "error" : "warning",
      file,
      line: 1,
      message: `the papers are locked to the font ${family}, which this page does not embed: the system font will stand in unless ${family} is installed`,
      fix: "build without `--fonts none`, or give the papers `font: system`",
    };
    out.push(...humanIssue(issue, false));
    issues.push(issue);
    if (opts.strict) {
      for (const line of out) io.err(line);
      return EXIT.problems;
    }
  }

  // `--ui-lang` changes the page's language only, after the papers were compared
  const shown: "en" | "vi" | null = opts.uiLang === "vi" ? "vi" : opts.uiLang === "en" ? "en" : null;
  const languages = new Set<string>();
  for (const { o } of papers) for (const l of languagesUsed(o.loaded.quiz, o.loaded.sheets)) languages.add(l);
  const highlight = await loadHighlighter(languages);
  const bundle: PageBundle = {
    id: def.id,
    title: def.title,
    mode: def.mode,
    ...(def.unlock === null ? {} : { unlock: def.unlock }),
    ...(def.timeLimit === null ? {} : { timeLimit: def.timeLimit }),
    hash: checked.hash,
  };
  // the materials are one set for every paper (`bundle.mixed-materials`): the first paper carries them, once (G19)
  const quizzes: BuildQuiz[] = papers.map(({ o }, i) => ({
    quiz: o.loaded.quiz as Quiz,
    ...(shown === null ? {} : { uiLang: shown }),
    hash: o.loaded.hash ?? "",
    assets: o.loaded.assets,
    ...(i === 0 ? { sheets: o.loaded.sheets } : {}),
  }));
  const builtAt = opts.builtAt ?? (io.now?.() ?? new Date()).toISOString();
  const page = new TextEncoder().encode(
    buildPage(quizzes, {
      runtime: runtime.runtime,
      bundleRuntime,
      css: runtime.css + bundleCss,
      builtAt,
      version: opts.version,
      math: katexTools(),
      highlight,
      fonts,
      bundle,
      given: { profile: opts.profile, fonts: fontsGiven ? fonts : null, uiLang: shown, strict: opts.strict },
    }),
  );

  // the page's size as a whole: `build.size`, as the first paper's profile sets it; the heaviest papers are named
  const sizeRule = papers[0]?.o.resolved.rules.get("build.size");
  const warnMb = Number(sizeRule?.options["warn-mb"] ?? 20);
  const maxMb = Number(sizeRule?.options["max-mb"] ?? 100);
  const heaviest = [...papers]
    .sort((a, b) => weightOf(b.p) - weightOf(a.p))
    .slice(0, 3)
    .map(({ p }) => `${p.shown} (about ${megabytes(weightOf(p))})`)
    .join(", ");
  const sized = (limit: string, level: Issue["level"], tail = ""): Issue => ({
    rule: "build.size",
    level,
    file,
    line: 1,
    message: `the page is ${megabytes(page.length)} (1 MB is 1,000,000 bytes), over ${limit}${tail}; the heaviest papers are ${heaviest}`,
    fix: "use smaller or fewer images in those papers, or build with `--fonts quiz` or `--fonts none`",
  });
  const finish = (exit: ExitCode, status: "failed" | "built", output: string | null): ExitCode => {
    emit(io, opts.json, {
      status,
      output,
      bytes: output === null ? null : page.length,
      errors: issues.filter((i) => i.level === "error").map(issueJson),
      warnings: issues.filter((i) => i.level === "warning").map(issueJson),
    });
    if (!opts.json) for (const line of out) io.out(line);
    return exit;
  };
  if (page.length > maxMb * 1e6) {
    const issue = sized(`max-mb ${maxMb} MB`, "error", ", so nothing was written");
    issues.push(issue);
    out.push(...humanIssue(issue, false));
    return finish(EXIT.problems, "failed", null);
  }
  if (page.length > warnMb * 1e6 && sizeRule !== undefined && sizeRule.level !== "off") {
    const level = opts.strict && sizeRule.level === "warning" ? "error" : sizeRule.level;
    const issue = sized(`warn-mb ${warnMb} MB`, level);
    issues.push(issue);
    out.push(...humanIssue(issue, false));
    if (level === "error") return finish(EXIT.problems, "failed", null);
  }

  const target =
    opts.output === null ? join(dirname(resolve(io.cwd, file)), `${def.id}.html`) : resolve(io.cwd, opts.output);
  try {
    await writeFileAtomic(target, page);
  } catch (error) {
    const e = error as WriteError;
    const at = shownPath(e.file ?? target, io.cwd);
    const message = `cannot write the file: ${e.message}`;
    fail(io, opts.json, message, { file: at });
    return EXIT.usage;
  }
  const output = shownPath(target, io.cwd);
  out.push(`${shownPath(resolve(io.cwd, file), io.cwd)}: wrote ${output}`);
  return finish(EXIT.done, "built", output);
}
