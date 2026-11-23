import { normaliseText } from "../hash";
import type { Issue } from "../issue";
import type { BundleDef } from "./schema";

/** A paper's kind for the bundle's rules: what its profile chain comes down to (`extends` followed). */
export type PaperKind = "default" | "exam" | "survey";

/** What the bundle's rules need to know of one paper, read by `cli/` from the loaded quiz and its resolved profile. */
export type PaperFacts = {
  /** the paper's path as `check` shows it */
  file: string;
  /** the line of its entry in `BUNDLE.yaml` */
  line: number;
  /** the quiz id */
  id: string;
  kind: PaperKind;
  look: string;
  theme: string;
  font: string;
  uiLang: string;
  /** the paper's own `time_limit`, in seconds */
  timeLimit: number | null;
  /** the sheets in the order listed: their names and their text */
  materials: readonly { name: string; source: string }[];
};

/** `kind` of a profile chain such as `signals-exam, exam, default`: `survey` and `exam` win over `default`. */
export function kindOfChain(names: readonly string[], frontMatterKind: "quiz" | "survey"): PaperKind {
  if (frontMatterKind === "survey" || names.includes("survey")) return "survey";
  return names.includes("exam") ? "exam" : "default";
}

export const durationText = (s: number): string => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = s % 60;
  return `${h > 0 ? `${h}h` : ""}${m > 0 ? `${m}m` : ""}${rest > 0 || s === 0 ? `${rest}s` : ""}`;
};

const sheetsOf = (p: PaperFacts): string =>
  p.materials.length === 0 ? "no materials" : `the materials ${p.materials.map((m) => `"${m.name}"`).join(", ")}`;

/**
 * The bundle's rules (QUIZ_SYNTAX.md, section 8a), all fixed: the papers must agree, since the page has one look and one
 * flow. Each finding names the files and the values that differ and is reported at the paper's entry in `BUNDLE.yaml`.
 * A survey is `bundle.survey` only, and under `exam` a paper that is not of kind `exam` is `bundle.exam-kind` only
 * (one mistake, one rule). The papers are compared with the first.
 */
export function bundleFindings(def: Pick<BundleDef, "mode">, papers: readonly PaperFacts[], file: string): Issue[] {
  const out: Issue[] = [];
  const add = (rule: string, p: PaperFacts, message: string, fix: string): void => {
    out.push({ rule, level: "error", file, line: p.line, message, fix });
  };
  const first = papers[0];
  if (first === undefined) return out;

  const surveys = papers.filter((p) => p.kind === "survey");
  for (const p of surveys) {
    add(
      "bundle.survey",
      p,
      `${p.file} is a survey, and a survey has no score for the course's list`,
      "take the survey out of the bundle: build it alone with `quiz build`",
    );
  }

  if (def.mode === "exam") {
    for (const p of papers.filter((x) => x.kind === "default")) {
      add(
        "bundle.exam-kind",
        p,
        `${p.file} is not of kind exam, and an exam bundle holds papers of kind exam only: the kind brings \`feedback: end\`, so no answer shows before the sitting ends`,
        "give the paper `profile: exam` (or a profile that extends it)",
      );
    }
    for (const p of papers.filter((x) => x.timeLimit !== null)) {
      add(
        "bundle.paper-time",
        p,
        `${p.file} has its own \`time_limit\` of ${durationText(p.timeLimit as number)}, and an exam bundle has one clock for the sitting`,
        "remove `time_limit` from the paper; the bundle's `time_limit` is the sitting's",
      );
    }
  } else {
    const rest = papers.filter((p) => p.kind !== "survey");
    const base = rest[0];
    if (base !== undefined) {
      for (const p of rest.slice(1).filter((x) => x.kind !== base.kind)) {
        add(
          "bundle.mixed-kind",
          p,
          `${p.file} is of kind ${p.kind}, but ${base.file} is of kind ${base.kind}: the papers of a bundle must be of one kind`,
          "give every paper the same profile kind (`default` or `exam`)",
        );
      }
    }
  }

  for (const p of papers.slice(1)) {
    if (p.look !== first.look) {
      add(
        "bundle.mixed-look",
        p,
        `${p.file} has look ${p.look}, but ${first.file} has look ${first.look}: the page has one look`,
        "give every paper the same `look`",
      );
    }
    if (p.theme !== first.theme || p.font !== first.font) {
      const differs = [
        ...(p.theme !== first.theme ? [`theme ${p.theme} against ${first.theme}`] : []),
        ...(p.font !== first.font ? [`font ${p.font} against ${first.font}`] : []),
      ].join(", ");
      add(
        "bundle.mixed-theme",
        p,
        `${p.file} differs from ${first.file} in ${differs}: the page has one theme and one font`,
        "give every paper the same `theme` and `font` (a paper that sets nothing has the defaults)",
      );
    }
    if (p.uiLang !== first.uiLang) {
      add(
        "bundle.mixed-lang",
        p,
        `${p.file} has ui_lang ${p.uiLang}, but ${first.file} has ui_lang ${first.uiLang}: the page has one interface language`,
        "give every paper the same `ui_lang` (`lang` may differ)",
      );
    }
    const same =
      p.materials.length === first.materials.length &&
      p.materials.every((m, i) => {
        const o = first.materials[i];
        return o !== undefined && m.name === o.name && normaliseText(m.source) === normaliseText(o.source);
      });
    if (!same) {
      const names = (x: PaperFacts) => x.materials.map((m) => m.name).join("\n");
      const why =
        names(p) === names(first) && p.materials.length > 0
          ? "the sheets have the same names but their content differs"
          : `${p.file} has ${sheetsOf(p)}, and ${first.file} has ${sheetsOf(first)}`;
      add(
        "bundle.mixed-materials",
        p,
        `the materials of ${p.file} and ${first.file} differ (${why}): the bundle has one Materials panel`,
        "list the shared sheets in every paper, with the same content in the same order, or in none",
      );
    }
  }

  const ids = new Map<string, PaperFacts>();
  for (const p of papers) {
    const other = ids.get(p.id);
    if (other === undefined) ids.set(p.id, p);
    else {
      add(
        "bundle.duplicate-id",
        p,
        `${p.file} and ${other.file} have the same id \`${p.id}\`: they would share storage keys and element ids`,
        "give each paper its own `id` in its front matter",
      );
    }
  }
  return out.sort((a, b) => a.line - b.line);
}
