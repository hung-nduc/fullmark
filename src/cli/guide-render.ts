import type { Token } from "markdown-it";
import MarkdownIt from "markdown-it";

/**
 * The terminal rendering of `quiz guide` and `quiz agent-guide` (COMMANDS.md, `quiz guide`): fullmark's own small
 * renderer over `markdown-it`. Loaded only when a guide is styled. Headings, paragraphs and lists wrapped to the width,
 * emphasis, inline code, tables drawn to the width (a table too wide keeps its rows, one cell per line), block quotes,
 * links as their text with the URL after, and fenced code indented and highlighted by the pages' highlighter, mapped
 * to the terminal's 16 colours. The highlighter (Shiki) is loaded only when a fence names a language it highlights.
 */

export type RenderOptions = {
  /** the line's width in columns */
  width: number;
  /** the 16 ANSI colours and the text styles; false draws the same layout with no escape codes */
  color: boolean;
};

const ESC = "\u001b[";

type StyleName = "bold" | "italic" | "strike" | "code" | "link" | "dim";
const STYLE: Record<StyleName, [string, string]> = {
  bold: ["1", "22"],
  italic: ["3", "23"],
  strike: ["9", "29"],
  code: ["36", "39"],
  link: ["4", "24"],
  dim: ["2", "22"],
};

/** The colour of a token kind of the pages' highlighter (`fm-tk-<kind>`), by the terminal's 16 colours. */
const TOKEN_COLOUR: Record<string, string> = {
  keyword: "35",
  string: "32",
  "string-expression": "32",
  comment: "90",
  constant: "36",
  function: "34",
  parameter: "33",
  link: "34",
};

/** Columns a character takes: combining marks none, East Asian wide and fullwidth two, the rest one. */
function charWidth(cp: number, ch: string): number {
  if (/\p{M}/u.test(ch) || cp === 0x200b || cp === 0x200d) return 0;
  if (
    (cp >= 0x1100 && cp <= 0x115f) ||
    (cp >= 0x2e80 && cp <= 0xa4cf) ||
    (cp >= 0xac00 && cp <= 0xd7a3) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe30 && cp <= 0xfe6f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6) ||
    (cp >= 0x1f300 && cp <= 0x1faff) ||
    (cp >= 0x20000 && cp <= 0x3fffd)
  )
    return 2;
  return 1;
}

/** The columns a text takes on the screen. */
export function visibleWidth(text: string): number {
  let n = 0;
  for (const ch of text) n += charWidth(ch.codePointAt(0) ?? 0, ch);
  return n;
}

type Piece = { text: string; styles: StyleName[] };
/** A run of text with no space in it: pieces of different styles can sit side by side in one word. */
type Word = Piece[];
type Item = Word | "br";

const wordWidth = (w: Word): number => w.reduce((n, p) => n + visibleWidth(p.text), 0);

type Out = {
  /** a style on or off, or the text of the layout (rules, bars) that carries its own colour */
  paint(code: string, text: string): string;
};

function makeOut(color: boolean): Out {
  return { paint: (code, text) => (color ? `${ESC}${code}m${text}${ESC}0m` : text) };
}

class Renderer {
  private pos = 0;
  private readonly out: Out;
  private readonly md = new MarkdownIt();
  private tokens: Token[] = [];

  constructor(
    private readonly opts: RenderOptions,
    private readonly highlight: ((code: string, lang: string) => string | null) | null,
  ) {
    this.out = makeOut(opts.color);
  }

  render(source: string): string {
    this.tokens = this.md.parse(source, {});
    this.pos = 0;
    const lines = this.blocks(this.opts.width, null).lines;
    return `${lines.join("\n")}\n`;
  }

  // ---- text ------------------------------------------------------------------------------------------------------

  /** A word as text: each piece opens its styles and closes them in reverse, so a word is self-contained. */
  private styled(word: Word): string {
    if (!this.opts.color) return word.map((p) => p.text).join("");
    return word
      .map((p) => {
        if (p.styles.length === 0) return p.text;
        const open = p.styles.map((s) => `${ESC}${STYLE[s][0]}m`).join("");
        const close = [...p.styles]
          .reverse()
          .map((s) => `${ESC}${STYLE[s][1]}m`)
          .join("");
        return `${open}${p.text}${close}`;
      })
      .join("");
  }

  /** The inline tokens of one block as words. */
  private inline(token: Token): Item[] {
    const items: Item[] = [];
    let word: Word = [];
    const flush = () => {
      if (word.length > 0) items.push(word);
      word = [];
    };
    const add = (text: string, styles: StyleName[]) => {
      for (const l of links) l.text += text;
      const parts = text.split(/(\s+)/);
      for (const part of parts) {
        if (part === "") continue;
        if (/^\s+$/.test(part)) flush();
        else word.push({ text: part, styles: [...styles] });
      }
    };
    const stack: StyleName[] = [];
    const links: { href: string; text: string }[] = [];
    for (const child of token.children ?? []) {
      switch (child.type) {
        case "text":
          add(child.content, stack);
          break;
        case "code_inline":
          // a span of code keeps its inner spaces as spaces of its own words, all in the code colour
          add(child.content, [...stack, "code"]);
          break;
        case "softbreak":
          flush();
          break;
        case "hardbreak":
          flush();
          items.push("br");
          break;
        case "em_open":
          stack.push("italic");
          break;
        case "strong_open":
          stack.push("bold");
          break;
        case "s_open":
          stack.push("strike");
          break;
        case "em_close":
        case "strong_close":
        case "s_close":
          stack.pop();
          break;
        case "link_open":
          links.push({ href: String(child.attrGet("href") ?? ""), text: "" });
          stack.push("link");
          break;
        case "link_close": {
          stack.pop();
          const link = links.pop();
          // a link whose text is its address (an autolink) shows the address once; a link inside the page, none
          if (link && link.href !== "" && link.text !== link.href && !link.href.startsWith("#")) {
            flush();
            add(`(${link.href})`, [...stack, "dim"]);
          }
          break;
        }
        case "image":
          add(`[image: ${child.content || (child.attrGet("src") ?? "")}]`, [...stack, "dim"]);
          break;
        default:
          // html_inline and anything else: the text as it is
          if (child.content) add(child.content, stack);
      }
    }
    flush();
    return items;
  }

  /** Words to lines no wider than `width` (a word wider than the line stays whole). */
  private wrap(items: Item[], width: number): string[] {
    const lines: string[] = [];
    let line = "";
    let used = 0;
    for (const item of items) {
      if (item === "br") {
        lines.push(line);
        line = "";
        used = 0;
        continue;
      }
      const w = wordWidth(item);
      if (used > 0 && used + 1 + w > width) {
        lines.push(line);
        line = "";
        used = 0;
      }
      if (used > 0) {
        line += " ";
        used += 1;
      }
      line += this.styled(item);
      used += w;
    }
    if (line !== "" || lines.length === 0) lines.push(line);
    return lines;
  }

  // ---- blocks ----------------------------------------------------------------------------------------------------

  /** The blocks up to the closing token of `until` (or the end), with a blank line between blocks. */
  private blocks(width: number, until: string | null): { lines: string[]; loose: boolean } {
    const lines: string[] = [];
    let loose = false;
    let tight = true;
    let first = true;
    while (this.pos < this.tokens.length) {
      const t = this.tokens[this.pos] as Token;
      if (until !== null && t.type === until) break;
      const block = this.block(t, width);
      if (!block) continue;
      if (!first && !tight) lines.push("");
      if (first) loose = !block.tight;
      lines.push(...block.lines);
      tight = block.tight;
      first = false;
    }
    return { lines, loose };
  }

  /** One block starting at `pos`; moves `pos` past it. Null for a token that draws nothing. */
  private block(t: Token, width: number): { lines: string[]; tight: boolean } | null {
    switch (t.type) {
      case "heading_open":
        return { lines: this.heading(t, width), tight: false };
      case "paragraph_open": {
        const inline = this.tokens[this.pos + 1] as Token;
        this.pos += 3;
        return { lines: this.wrap(this.inline(inline), width), tight: t.hidden };
      }
      case "bullet_list_open":
      case "ordered_list_open":
        return { lines: this.list(t, width), tight: false };
      case "blockquote_open": {
        this.pos += 1;
        const inner = this.blocks(width - 2, "blockquote_close");
        this.pos += 1;
        const bar = this.out.paint("2", "│");
        return { lines: inner.lines.map((l) => (l === "" ? bar : `${bar} ${l}`)), tight: false };
      }
      case "table_open":
        return { lines: this.table(width), tight: false };
      case "fence":
      case "code_block": {
        this.pos += 1;
        return { lines: this.code(t), tight: false };
      }
      case "hr":
        this.pos += 1;
        return { lines: [this.out.paint("2", "─".repeat(width))], tight: false };
      case "html_block":
        this.pos += 1;
        return { lines: t.content.replace(/\n$/, "").split("\n"), tight: false };
      default:
        this.pos += 1;
        return null;
    }
  }

  private heading(t: Token, width: number): string[] {
    const inline = this.tokens[this.pos + 1] as Token;
    this.pos += 3;
    const level = Number(t.tag.slice(1));
    const items = this.inline(inline);
    const text = this.wrap(boldItems(items), width);
    const colour = level === 1 ? "35" : level === 2 ? "36" : level === 3 ? "33" : null;
    const lines = colour === null ? text : text.map((l) => this.tint(colour, l));
    if (level === 1) {
      const longest = Math.max(...text.map((l) => visibleWidth(stripCodes(l))));
      lines.push(this.out.paint("2", "━".repeat(Math.min(width, longest))));
    } else if (level >= 4) {
      lines[0] = `${"#".repeat(level)} ${lines[0]}`;
    }
    return lines;
  }

  /**
   * A whole line in a colour: the codes sit outside, and a style inside the line that ends its own colour (a span of code,
   * a link: both close with `39`, the default) puts the line's colour back for what follows.
   */
  private tint(colour: string, line: string): string {
    if (!this.opts.color) return line;
    return `${ESC}${colour}m${line.replaceAll(`${ESC}39m`, `${ESC}39m${ESC}${colour}m`)}${ESC}39m`;
  }

  private list(open: Token, width: number): string[] {
    const ordered = open.type === "ordered_list_open";
    const closing = ordered ? "ordered_list_close" : "bullet_list_close";
    let n = Number(open.attrGet("start") ?? 1);
    this.pos += 1;
    const lines: string[] = [];
    let loose = false;
    let first = true;
    while ((this.tokens[this.pos] as Token).type !== closing) {
      // list_item_open
      const marker = ordered ? `${n}.` : "•";
      n += 1;
      const hang = visibleWidth(marker) + 1;
      this.pos += 1;
      const item = this.blocks(width - hang, "list_item_close");
      this.pos += 1;
      if (item.loose) loose = true;
      if (!first && loose) lines.push("");
      first = false;
      const pad = " ".repeat(hang);
      const head = `${this.out.paint("2", marker)}${" ".repeat(hang - visibleWidth(marker))}`;
      if (item.lines.length === 0) lines.push(head.trimEnd());
      item.lines.forEach((l, i) => lines.push(i === 0 ? `${head}${l}` : l === "" ? "" : `${pad}${l}`));
    }
    this.pos += 1;
    return lines;
  }

  private code(t: Token): string[] {
    const lang = (t.info.trim().split(/\s+/)[0] ?? "").toLowerCase();
    const code = t.content.replace(/\n$/, "");
    const html = lang === "" || !this.highlight ? null : this.highlight(code, lang);
    const indent = "    ";
    if (html === null) return code.split("\n").map((l) => (l === "" ? "" : `${indent}${l}`));
    return fromHighlightHtml(html).map((segments) => {
      if (segments.length === 0) return "";
      return indent + segments.map((s) => this.paintToken(s.kind, s.text)).join("");
    });
  }

  private paintToken(kind: string | null, text: string): string {
    const colour = kind === null ? undefined : TOKEN_COLOUR[kind];
    return colour === undefined || !this.opts.color ? text : `${ESC}${colour}m${text}${ESC}39m`;
  }

  // ---- tables ----------------------------------------------------------------------------------------------------

  private table(width: number): string[] {
    const header: Item[][] = [];
    const rows: Item[][][] = [];
    let current: Item[][] | null = null;
    let inHead = false;
    this.pos += 1;
    while ((this.tokens[this.pos] as Token).type !== "table_close") {
      const t = this.tokens[this.pos] as Token;
      if (t.type === "thead_open") inHead = true;
      else if (t.type === "thead_close") inHead = false;
      else if (t.type === "tr_open") current = [];
      else if (t.type === "tr_close" && current) {
        if (inHead) header.push(...current);
        else rows.push(current);
        current = null;
      } else if (t.type === "th_open" || t.type === "td_open") {
        const inline = this.tokens[this.pos + 1] as Token;
        current?.push(inline.type === "inline" ? this.inline(inline) : []);
        this.pos += 2;
      }
      this.pos += 1;
    }
    this.pos += 1;
    const cols = header.length;
    const natural = header.map((h, c) => Math.max(cellWidth(h), ...rows.map((r) => cellWidth(r[c] ?? []))));
    const longest = header.map((h, c) => Math.max(longestWord(h), ...rows.map((r) => longestWord(r[c] ?? []))));
    const gap = 3;
    const avail = width - gap * (cols - 1);
    let widths: number[] | null = null;
    if (natural.reduce((a, b) => a + b, 0) <= avail) widths = natural;
    else {
      // shrink: a column keeps its longest word (at least 8 columns, never more than it needs) and the rest is shared
      // between the columns that are wider than that, by how much wider
      const floor = natural.map((n, c) => Math.min(n, Math.max(longest[c] ?? 1, 8)));
      const floors = floor.reduce((a, b) => a + b, 0);
      if (floors <= avail) {
        const extra = avail - floors;
        const want = natural.map((n, c) => n - (floor[c] ?? 0));
        const wanted = want.reduce((a, b) => a + b, 0);
        let given = 0;
        widths = floor.map((f, c) => {
          const add = Math.floor((extra * (want[c] ?? 0)) / wanted);
          given += add;
          return f + add;
        });
        // the columns lost to rounding go to the widest wanting column
        let left = extra - given;
        for (let c = 0; left > 0 && c < cols; c++) {
          if ((widths[c] ?? 0) < (natural[c] ?? 0)) {
            widths[c] = (widths[c] ?? 0) + 1;
            left -= 1;
          }
        }
      }
    }
    if (widths === null) return this.tableAsRecords(header, rows, width);
    const sep = this.out.paint("2", " │ ");
    const draw = (cells: Item[][]): string[] => {
      const wrapped = cells.map((c, i) => this.wrap(c, widths?.[i] ?? 1));
      const height = Math.max(1, ...wrapped.map((w) => w.length));
      const lines: string[] = [];
      for (let r = 0; r < height; r++) {
        const cellsOf = wrapped.map((w, i) => {
          const text = w[r] ?? "";
          const padTo = (widths?.[i] ?? 0) - visibleWidth(stripCodes(text));
          return i === cols - 1 ? text : text + " ".repeat(Math.max(0, padTo));
        });
        // the cells after the last one with text on this line are left off, so no bar trails an empty cell
        let end = cellsOf.length;
        while (end > 1 && (wrapped[end - 1]?.[r] ?? "") === "") end -= 1;
        lines.push(cellsOf.slice(0, end).join(sep).trimEnd());
      }
      return lines;
    };
    const out = draw(header.map(boldItems));
    out.push(this.out.paint("2", widths.map((w) => "─".repeat(w)).join("─┼─")));
    rows.forEach((r, i) => {
      out.push(...draw(r));
      // a row that wrapped is set apart from the next
      if (i < rows.length - 1 && r.some((c, k) => cellWidth(c) > (widths?.[k] ?? 0))) out.push("");
    });
    return out;
  }

  /** A table too wide to draw: every row stays whole, one cell per line, headed by its column's name. */
  private tableAsRecords(header: Item[][], rows: Item[][][], width: number): string[] {
    const names = header.map((h) => this.wrap(boldItems(h), Number.MAX_SAFE_INTEGER)[0] ?? "");
    const labelWidth = Math.max(...header.map((h) => cellWidth(h)));
    const lines: string[] = [];
    rows.forEach((row, i) => {
      if (i > 0) lines.push("");
      row.forEach((cell, c) => {
        const label = `${names[c] ?? ""}${" ".repeat(labelWidth - cellWidth(header[c] ?? []))}  `;
        const body = this.wrap(cell, Math.max(10, width - labelWidth - 2));
        body.forEach((l, k) => lines.push(k === 0 ? `${label}${l}` : `${" ".repeat(labelWidth + 2)}${l}`));
      });
    });
    return lines;
  }
}

const boldItems = (items: Item[]): Item[] =>
  items.map((w) => (w === "br" ? w : w.map((p) => ({ ...p, styles: ["bold" as StyleName, ...p.styles] }))));

const cellWidth = (cell: Item[]): number => {
  let n = 0;
  let any = false;
  for (const w of cell) {
    if (w === "br") continue;
    n += (any ? 1 : 0) + wordWidth(w);
    any = true;
  }
  return n;
};
const longestWord = (cell: Item[]): number => Math.max(1, ...cell.map((w) => (w === "br" ? 0 : wordWidth(w))));

/** A text without its escape codes. */
function stripCodes(text: string): string {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: the escape character is what is being matched
  return text.replace(/\u001b\[[0-9;]*m/g, "");
}

const unescapeHtml = (s: string): string =>
  s.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&amp;", "&");

/** The lines of the pages' highlighter's `<pre>`, as runs of text with the kind of token each is (null: plain). */
function fromHighlightHtml(html: string): { kind: string | null; text: string }[][] {
  const inner = html.replace(/^<pre[^>]*><code[^>]*>/, "").replace(/\n?<\/code><\/pre>\n?$/, "");
  return inner.split("\n").map((line) => {
    const segments: { kind: string | null; text: string }[] = [];
    for (const m of line.matchAll(/<span class="fm-tk-([a-z-]+)">([^<]*)<\/span>|([^<]+)/g)) {
      if (m[1] !== undefined) segments.push({ kind: m[1], text: unescapeHtml(m[2] ?? "") });
      else segments.push({ kind: null, text: unescapeHtml(m[3] ?? "") });
    }
    return segments;
  });
}

/** The languages of the fences in a Markdown text, for the highlighter to load. */
function fenceLanguages(tokens: Token[]): string[] {
  return tokens
    .filter((t) => t.type === "fence")
    .map((t) => (t.info.trim().split(/\s+/)[0] ?? "").toLowerCase())
    .filter((l) => l !== "");
}

/**
 * The Markdown as styled terminal text, ending with a newline. Shiki is loaded only when a fenced block names a
 * language the pages highlight.
 */
export async function renderGuide(source: string, opts: RenderOptions): Promise<string> {
  const languages = fenceLanguages(new MarkdownIt().parse(source, {}));
  const highlight =
    opts.color && languages.length > 0 ? await (await import("../build/highlight")).loadHighlighter(languages) : null;
  return new Renderer(opts, highlight).render(source);
}
