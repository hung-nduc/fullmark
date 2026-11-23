import type { Node } from "yaml";
import type { Issue } from "../issue";
import { readDuration } from "../number";
import { Reporter, unknownKey } from "../parse/report";
import { asMap, asSeq, type Entry, entriesOf, parseYaml, scalarText } from "../parse/yaml-view";
import { ID_FORMAT, slug } from "../slug";

/** `BUNDLE.yaml` (QUIZ_SYNTAX.md, section 11). */
export const BUNDLE_KEYS = ["title", "id", "mode", "unlock", "time_limit", "papers"] as const;
export const BUNDLE_MODES = ["free", "level", "exam"] as const;
export type BundleMode = (typeof BUNDLE_MODES)[number];

/** One paper as the file lists it: the path as written, and the line of its entry. */
export type BundlePaper = { path: string; line: number };

export type BundleDef = {
  title: string;
  /** keys the page's storage and names the output: the file's name without `.yaml`, unless `id` says otherwise */
  id: string;
  mode: BundleMode;
  /** `level` only: `done`, or the percentage of the automatically graded points; null under the other modes */
  unlock: "done" | number | null;
  /** `exam` only: the sitting's one clock, in seconds; null when untimed or not an exam */
  timeLimit: number | null;
  papers: BundlePaper[];
  /** the line of each key as written */
  keyLines: Partial<Record<(typeof BUNDLE_KEYS)[number], number>>;
};

/** The file's name without its folder and its `.yaml` (or `.yml`), for the default id. */
export const baseName = (file: string): string => (file.split(/[\\/]/).pop() ?? file).replace(/\.ya?ml$/i, "");

const UNLOCK = /^(\d+(?:\.\d+)?)%$/;

/**
 * Reads a `BUNDLE.yaml`. Every problem has the line of its key (a paper's, the line of its entry); `bundle` is null when
 * there is any. An unknown key is `syntax.unknown-key`, a bad value `syntax.value`, as in front matter.
 */
export function parseBundle(text: string, file: string): { bundle: BundleDef | null; issues: Issue[] } {
  const r = new Reporter(file);
  const yaml = parseYaml(text.replace(/^﻿/, ""), 1);
  if (yaml.errors.length > 0) {
    for (const e of yaml.errors) r.error("syntax.yaml", e.line, `the bundle file is not valid YAML: ${e.message}`);
    return { bundle: null, issues: r.issues };
  }
  const map = asMap(yaml.node);
  if (!map) {
    r.error(
      "syntax.value",
      1,
      "the bundle file must be a list of keys: `title`, `mode`, `papers`",
      "write `title: …` and `papers: [a.md, b.md]`",
    );
    return { bundle: null, issues: r.issues };
  }

  const seen = new Map<string, Entry>();
  for (const entry of entriesOf(yaml, map)) {
    if (!(BUNDLE_KEYS as readonly string[]).includes(entry.key)) {
      const u = unknownKey("bundle key", entry.key, BUNDLE_KEYS);
      r.error("syntax.unknown-key", entry.line, u.message, u.fix);
    } else seen.set(entry.key, entry);
  }
  const bad = (e: Entry, expected: string): undefined =>
    r.error("syntax.value", e.line, `\`${e.key}\` must be ${expected}`) as undefined;

  let title = "";
  const t = seen.get("title");
  if (!t) r.error("syntax.value", 1, "`title` is required", "add a `title:` line");
  else {
    const v = scalarText(t.value);
    if (v === null || v.trim() === "") bad(t, "text");
    else title = v;
  }

  let mode: BundleMode = "free";
  const m = seen.get("mode");
  if (m) {
    const v = scalarText(m.value);
    if (v !== null && (BUNDLE_MODES as readonly string[]).includes(v)) mode = v as BundleMode;
    else bad(m, `one of ${BUNDLE_MODES.join(", ")}`);
  }

  let id = slug(baseName(file));
  const i = seen.get("id");
  if (i) {
    const v = scalarText(i.value);
    if (v !== null && (ID_FORMAT.test(v) || /^[a-z0-9][a-z0-9-]*$/.test(v))) id = v;
    else bad(i, "a slug: lower-case letters, digits and -");
  } else if (id === "") r.error("syntax.value", 1, "the file's name gives no id", "add an `id:` line");

  let unlock: BundleDef["unlock"] = null;
  const u = seen.get("unlock");
  if (u) {
    const v = scalarText(u.value);
    const percent = v === null ? null : UNLOCK.exec(v.trim());
    if (mode !== "level") {
      r.error("syntax.value", u.line, "`unlock` is for `mode: level` only", "remove `unlock`, or set `mode: level`");
    } else if (v === "done") unlock = "done";
    else if (percent && Number(percent[1]) > 0 && Number(percent[1]) <= 100) unlock = Number(percent[1]);
    else bad(u, "`done` or a percentage from 1% to 100%, such as 80%");
  } else if (mode === "level") unlock = "done";

  let timeLimit: number | null = null;
  const tl = seen.get("time_limit");
  if (tl) {
    if (mode !== "exam") {
      r.error(
        "syntax.value",
        tl.line,
        "`time_limit` is for `mode: exam` only: the other modes use each paper's own",
        "remove `time_limit`, or set `mode: exam`",
      );
    } else {
      const s = readDuration(scalarText(tl.value) ?? "");
      if (s === null) bad(tl, "a duration such as 90s, 45m or 1h30m");
      else timeLimit = s;
    }
  }

  const papers: BundlePaper[] = [];
  const p = seen.get("papers");
  if (!p) r.error("syntax.value", 1, "`papers` is required", "add `papers: [a.md, b.md]`, at least two quiz files");
  else {
    const seq = asSeq(p.value);
    if (!seq) bad(p, "a list of quiz files");
    else {
      for (const item of seq.items) {
        const line = yaml.lineOf(item as Node);
        const path = scalarText(item as Node | null);
        if (path === null || path.trim() === "") {
          r.error(
            "syntax.value",
            line,
            "`papers` lists paths only: the form `- file: … time: …` is not in this version",
            "write each paper as its path, relative to this file",
          );
        } else if (papers.some((x) => x.path === path.trim())) {
          r.error("syntax.value", line, `\`papers\` lists "${path.trim()}" twice`);
        } else papers.push({ path: path.trim(), line });
      }
      if (seq.items.length < 2) bad(p, "at least two quiz files");
    }
  }

  const keyLines: BundleDef["keyLines"] = {};
  for (const [key, e] of seen) keyLines[key as keyof BundleDef["keyLines"]] = e.line;
  const bundle: BundleDef | null = r.hasErrors ? null : { title, id, mode, unlock, timeLimit, papers, keyLines };
  return { bundle, issues: r.issues };
}
