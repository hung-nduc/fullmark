import { type Command, Option } from "commander";
import { FONT_CHOICES } from "../../core/fonts";
import { declared, UI_LANGS } from "../choices";
import { backgroundOption, inBackground } from "./background-flag";
import type { Run } from "./run";

/** Registers `quiz library` and its commands; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io, noColor, version } = run;
  const library = program
    .command("library")
    .description("the library: one folder under git that keeps each quiz's versions, attempts and reports");
  library
    .command("init")
    .description("make PATH (default: here) this machine's library and record it in the config")
    .argument("[path]", "the folder: new, empty or already a library")
    .option("--force", "switch from another library already in the config")
    .option("--no-git", "do not make a git repository (rm then needs --force)")
    .option("--json", "print the outcome as one JSON object")
    .option("--plain", "no colours, even in a terminal")
    .action(async (path: string | undefined, options: Record<string, unknown>) => {
      outcome.exit = await (await import("../library-init")).runLibraryInit(
        path ?? null,
        {
          force: Boolean(options.force),
          noGit: options.git === false,
          json: Boolean(options.json),
          plain: Boolean(options.plain) || noColor(),
        },
        io,
      );
    });
  library
    .command("status")
    .description("the library's config, git state, counts and problems")
    .option("--json", "print the outcome as one JSON object")
    .option("--plain", "no colours, even in a terminal")
    .action(async (options: { json?: boolean; plain?: boolean }) => {
      outcome.exit = await (await import("../library-status")).runLibraryStatus(
        { json: Boolean(options.json), plain: Boolean(options.plain) || noColor() },
        io,
      );
    });
  library
    .command("path")
    .description("print the library's folder, or a quiz's")
    .argument("[name]", "a quiz's name or id")
    .action(async (name: string | undefined) => {
      outcome.exit = (await import("../library-path")).runLibraryPath(name ?? null, io);
    });
  library
    .command("register")
    .description("check quizzes and keep each as a version in the library, with the rules it was checked under")
    .argument("[files...]", "quiz .md files (globs are expanded); with --build-file, only those of its entries")
    .option("-n, --name <name>", "the name of a new quiz (default: the slugged title)")
    .option("--update <name>", "add a version to this existing quiz")
    .option("--build-file <build>", "register the files a build file lists (only files, profile, config and strict)")
    .option("--profile <name>", "the check profile; overrides the quiz's profile")
    .option("--config <toml>", "use this config file instead of the nearest fullmark.toml, or the library's")
    .option("--strict", "warnings count as errors")
    .option("--review <review.json>", "also fail until every question marked fix has changed and every drop is gone")
    .option("--json", "print the outcome as one JSON object")
    .option("--plain", "no colours and no progress line, even in a terminal")
    .action(async (files: string[], options: Record<string, unknown>) => {
      const text = (key: string): string | null => (options[key] as string | undefined) ?? null;
      outcome.exit = await (await import("../library-register")).runLibraryRegister(
        files,
        {
          name: text("name"),
          update: text("update"),
          buildFile: text("buildFile"),
          profile: text("profile"),
          config: text("config"),
          strict: Boolean(options.strict),
          review: text("review"),
          json: Boolean(options.json),
          plain: Boolean(options.plain) || noColor(),
        },
        io,
      );
    });
  library
    .command("list")
    .description("every quiz in the library: versions, attempts, last score, and a note when its source changed")
    .argument("[term...]", "keep the quizzes that match: field:value (AND), -field:value, a word of the name or title")
    // a negated term (`-taken:never`) is a word that starts with a dash: the parser of `library list` reads it
    .allowUnknownOption()
    .option("--sort <field>", "sort by a field (-field for descending); the default is by name")
    .option("--names", "print one name per line and nothing else")
    .option("--json", "print the quizzes as one JSON object")
    .option("--plain", "no colours, even in a terminal")
    .action(async (terms: string[], options: { sort?: string; names?: boolean; json?: boolean; plain?: boolean }) => {
      outcome.exit = (await import("../library-list")).runLibraryList(
        {
          json: Boolean(options.json),
          plain: Boolean(options.plain) || noColor(),
          terms,
          sort: options.sort ?? null,
          names: Boolean(options.names),
        },
        io,
      );
    });
  library
    .command("info")
    .description("everything about one quiz: content, versions, attempts, review and where it lives")
    .argument("<name>", "a quiz's name or id")
    .option("--version <hash>", "show this version's content (a hash, or a prefix of at least 4 characters)")
    .option("--json", "print the quiz's row and more as one JSON object")
    .option("--plain", "no colours, even in a terminal")
    .action(async (name: string, options: { version?: string; json?: boolean; plain?: boolean }) => {
      outcome.exit = (await import("../library-info")).runLibraryInfo(
        name,
        { version: options.version ?? null, json: Boolean(options.json), plain: Boolean(options.plain) || noColor() },
        io,
      );
    });
  library
    .command("take")
    .description("serve a quiz from the library, file the result next to its version and commit")
    .argument("<name>", "a quiz's name or id")
    .option("--section <s>", "only this section (its slug or title)")
    .option("--missed", "only the questions you got wrong or partly right and have not answered right since")
    .option("--focus", "tick Focus mode on the start screen")
    .option("--dry-run", "print the plan the take would serve and serve nothing")
    .addOption(
      declared(new Option("--fonts <which>", "which fonts the page embeds (quiz: the quiz's own)"), FONT_CHOICES),
    )
    .option("--no-open", "do not open the page in the browser")
    .option("--timeout <seconds>", "how long to wait for a submit; 0 waits forever (default 0)")
    .option("--port <n>", "the port on 127.0.0.1 (default: a free one)")
    .option("--json", "print a listening line, then the outcome, as JSON on stdout")
    .option("--plain", "no colours, even in a terminal")
    .addOption(backgroundOption())
    .action(async (name: string, options: Record<string, unknown>, command: Command) => {
      if (await inBackground(command, options, run)) return;
      const text = (key: string): string | null => (options[key] as string | undefined) ?? null;
      outcome.exit = await (await import("../library-take")).runLibraryTake(
        name,
        {
          section: text("section"),
          missed: Boolean(options.missed),
          focus: Boolean(options.focus),
          dryRun: Boolean(options.dryRun),
          open: options.open !== false,
          timeout: text("timeout"),
          port: text("port"),
          fonts: text("fonts"),
          json: Boolean(options.json),
          plain: Boolean(options.plain) || noColor(),
          version,
        },
        io,
      );
    });
  library
    .command("grade")
    .description("grade an attempt against its version and write the report; keeps every grades file")
    .argument("<name>", "a quiz's name or id")
    .option(
      "--attempt <stamp>",
      "the attempt (a stamp or a prefix of 4 or more characters; default: the newest waiting for a grade)",
    )
    .option("--grades <file>", "keep this filled-in grades file and grade with it")
    .option("--json", "write a grades template for an attempt with essays or code, and print JSON")
    .option("--web", "grade by hand in a form on 127.0.0.1, pre-filled from the newest grades kept")
    .option("--name <name>", "with --web: the human grader's name (default: the form asks)")
    .option("--no-open", "with --web: do not open the form in the browser")
    .option(
      "--timeout <seconds>",
      "with --web: give up after this long without Save grades (default 1800; 0 waits forever)",
    )
    .option("--port <n>", "with --web: the port on 127.0.0.1 (default: a free one)")
    .option("--plain", "no colours, even in a terminal")
    .addOption(backgroundOption())
    .action(async (name: string, options: Record<string, unknown>, command: Command) => {
      if (await inBackground(command, options, run, options.web ? undefined : "--web")) return;
      const text = (key: string): string | null => (options[key] as string | undefined) ?? null;
      outcome.exit = await (await import("../library-grade")).runLibraryGrade(
        name,
        {
          attempt: text("attempt"),
          grades: text("grades"),
          web: Boolean(options.web),
          name: text("name"),
          timeout: text("timeout"),
          port: text("port"),
          open: options.open !== false,
          json: Boolean(options.json),
          plain: Boolean(options.plain) || noColor(),
          version,
        },
        io,
      );
    });
  library
    .command("stats")
    .description(
      "progress over every attempt at a quiz, across versions: score by date, tags, weakest, missed, criteria",
    )
    .argument("<name>", "a quiz's name or id")
    .option("--json", "print the summary as one JSON object")
    .action(async (name: string, options: { json?: boolean }) => {
      outcome.exit = (await import("../library-stats")).runLibraryStats(name, { json: Boolean(options.json) }, io);
    });
  library
    .command("review")
    .description(
      "judge every question of a quiz in the library (keep, fix or drop) in a form; Finish files review.json",
    )
    .argument("<name>", "a quiz's name or id")
    .option("--since", "ask only about the questions new or changed since the stored review")
    .option("--timeout <seconds>", "how long to wait for Finish; 0 waits forever (default 1800)")
    .option("--port <n>", "the port on 127.0.0.1 (default: a free one)")
    .option("--no-open", "do not open the form in the browser")
    .option("--json", "print a listening line, then the outcome, as JSON on stdout")
    .option("--plain", "no colours, even in a terminal")
    .addOption(backgroundOption())
    .action(async (name: string, options: Record<string, unknown>, command: Command) => {
      if (await inBackground(command, options, run)) return;
      const text = (key: string): string | null => (options[key] as string | undefined) ?? null;
      outcome.exit = await (await import("../library-review")).runLibraryReview(
        name,
        {
          since: Boolean(options.since),
          timeout: text("timeout"),
          port: text("port"),
          open: options.open !== false,
          json: Boolean(options.json),
          plain: Boolean(options.plain) || noColor(),
          version,
        },
        io,
      );
    });
  library
    .command("share")
    .description("write a quiz's clean offline page, or with --source its editable folder")
    .argument("<name>", "a quiz's name or id")
    .option("-o, --output <dir>", "the folder to write into (default: here)")
    .option("--version <hash>", "this version (a hash, or a prefix of at least 4 characters); default: the current one")
    .option("--source", "write the editable folder NAME/ (the source, its assets and a fullmark.toml when needed)")
    .addOption(
      declared(new Option("--fonts <which>", "which fonts the page embeds (quiz: the quiz's own)"), FONT_CHOICES),
    )
    .option("--json", "print the outcome as one JSON object")
    .option("--plain", "no colours, even in a terminal")
    .action(async (name: string, options: Record<string, unknown>) => {
      const text = (key: string): string | null => (options[key] as string | undefined) ?? null;
      outcome.exit = await (await import("../library-share")).runLibraryShare(
        name,
        {
          output: text("output"),
          version: text("version"),
          source: Boolean(options.source),
          fonts: text("fonts"),
          json: Boolean(options.json),
          plain: Boolean(options.plain) || noColor(),
          program: version,
        },
        io,
      );
    });
  library
    .command("publish")
    .description("mark a quiz for the public shelf (--on, --off), or sync the shelf folder with the library")
    .argument(
      "[target]",
      "a quiz's name or id with --on or --off; else the shelf's folder (default: the remembered one)",
    )
    .option("--on", "put the quiz on the public shelf")
    .option("--off", "take the quiz off the public shelf")
    .option("--with-brief", "copy each quiz's brief.yaml too")
    .option("--no-brief", "copy no brief.yaml (the default)")
    .addOption(declared(new Option("--ui-lang <lang>", "the index page's interface language (default: en)"), UI_LANGS))
    .addOption(
      declared(new Option("--fonts <which>", "which fonts the pages embed (quiz: the quiz's own)"), FONT_CHOICES),
    )
    .option("--dry-run", "print what would be added, updated and removed, and write nothing")
    .option("--json", "print the outcome as one JSON object")
    .option("--log <file>", "also append the --json line to this file, with its time (UTF-8, LF)")
    .option("--plain", "no colours, even in a terminal")
    .action(async (target: string | undefined, options: Record<string, unknown>) => {
      const text = (key: string): string | null => (options[key] as string | undefined) ?? null;
      outcome.exit = await (await import("../library-publish")).runLibraryPublish(
        target ?? null,
        {
          on: Boolean(options.on),
          off: Boolean(options.off),
          withBrief: Boolean(options.withBrief),
          noBrief: options.brief === false,
          uiLang: text("uiLang"),
          fonts: text("fonts"),
          dryRun: Boolean(options.dryRun),
          json: Boolean(options.json),
          log: text("log"),
          plain: Boolean(options.plain) || noColor(),
          program: version,
        },
        io,
      );
    });
  library
    .command("import")
    .description("register the quizzes of a published folder into a library, keeping ids and names")
    .argument("<dir>", "the folder `quiz library publish` wrote (or one with a quiz in each folder)")
    .option("--into <path>", "create a library at this path first (a new, missing or empty folder)")
    .option("--json", "print the outcome as one JSON object")
    .option("--plain", "no colours, even in a terminal")
    .action(async (dir: string, options: Record<string, unknown>) => {
      outcome.exit = await (await import("../library-import")).runLibraryImport(
        dir,
        {
          into: (options.into as string | undefined) ?? null,
          json: Boolean(options.json),
          plain: Boolean(options.plain) || noColor(),
        },
        io,
      );
    });
  const libraryTemplate = library.command("template").description("templates from the library");
  libraryTemplate
    .command("add")
    .description("store a quiz of the library, at one version, as a user template")
    .argument("<name>", "a quiz's name or id")
    .option("--as <template>", "the template's name: a slug (default: the quiz's name)")
    .option("--version <hash>", "this version (a hash, or a prefix of at least 4 characters); default: the current one")
    .option("--skeleton", "store the structure without the content")
    .option("--replace", "overwrite one of your templates of that name")
    .option("--json", "print the outcome as one JSON object")
    .action(async (name: string, options: Record<string, unknown>) => {
      outcome.exit = await (await import("../library-template")).runLibraryTemplateAdd(
        name,
        {
          as: (options.as as string | undefined) ?? null,
          version: (options.version as string | undefined) ?? null,
          skeleton: Boolean(options.skeleton),
          replace: Boolean(options.replace),
          json: Boolean(options.json),
        },
        io,
      );
    });
  library
    .command("rename")
    .description("change a quiz's name; its id and folder stay")
    .argument("<old>", "a quiz's name or id")
    .argument("<new>", "the new name: a slug no other quiz has as a name or an id")
    .option("--json", "print the outcome as one JSON object")
    .option("--plain", "no colours, even in a terminal")
    .action(async (oldName: string, newName: string, options: { json?: boolean; plain?: boolean }) => {
      outcome.exit = await (await import("../library-rename")).runLibraryRename(
        oldName,
        newName,
        { json: Boolean(options.json), plain: Boolean(options.plain) || noColor() },
        io,
      );
    });
  library
    .command("rm")
    .description("delete a quiz with its versions and results, and commit, so git revert brings it back")
    .argument("<name>", "a quiz's name or id")
    .option("--yes", "do not ask first")
    .option(
      "--force",
      "delete even when it could not be undone: no git repository, uncommitted changes, a take is open",
    )
    .option("--json", "print the outcome as one JSON object (never asks: needs --yes)")
    .option("--plain", "no colours, even in a terminal")
    .action(async (name: string, options: Record<string, unknown>) => {
      outcome.exit = await (await import("../library-rm")).runLibraryRm(
        name,
        {
          yes: Boolean(options.yes),
          force: Boolean(options.force),
          json: Boolean(options.json),
          plain: Boolean(options.plain) || noColor(),
        },
        io,
      );
    });
  library
    .command("replay")
    .description("open a past attempt as a page already submitted, with its grades; writes nothing in the library")
    .argument("<name>", "a quiz's name or id")
    .option("--attempt <stamp>", "the attempt (a stamp or a prefix of 4 or more characters; default: the newest)")
    .option("-o, --output <dir>", "write the page into this folder instead of the temp folder")
    .addOption(
      declared(new Option("--fonts <which>", "which fonts the page embeds (quiz: the quiz's own)"), FONT_CHOICES),
    )
    .option("--no-open", "do not open the page in the browser")
    .option("--json", "print the outcome as one JSON object")
    .option("--plain", "no colours, even in a terminal")
    .action(async (name: string, options: Record<string, unknown>) => {
      const text = (key: string): string | null => (options[key] as string | undefined) ?? null;
      outcome.exit = await (await import("../library-replay")).runLibraryReplay(
        name,
        {
          attempt: text("attempt"),
          output: text("output"),
          open: options.open !== false,
          json: Boolean(options.json),
          plain: Boolean(options.plain) || noColor(),
          fonts: text("fonts"),
          version,
        },
        io,
      );
    });
}
