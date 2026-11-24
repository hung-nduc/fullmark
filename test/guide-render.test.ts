import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { renderGuide, visibleWidth } from "../src/cli/guide-render";

/**
 * The terminal renderer of `quiz guide` (COMMANDS.md, `quiz guide`) on one fixture that holds every element, at two
 * widths, as goldens of its styled text. A golden writes the escape character as `\e`, so a diff can be read;
 * `FULLMARK_GOLDEN_UPDATE=1` rewrites them. The width and the colour level are the renderer's options, so no
 * terminal is involved.
 */
const here = import.meta.dirname;
const fixture = readFileSync(resolve(here, "fixtures", "guide-render.md"), "utf8");
const visible = (text: string): string => text.replaceAll("\u001b", "\\e");

function golden(name: string, text: string): void {
  const file = resolve(here, "golden-fn", name);
  if (process.env.FULLMARK_GOLDEN_UPDATE === "1") writeFileSync(file, visible(text));
  else expect(existsSync(file), name).toBe(true);
  expect(visible(text)).toBe(readFileSync(file, "utf8"));
}

// biome-ignore lint/suspicious/noControlCharactersInRegex: the escape character is what is being matched
const strip = (text: string): string => text.replace(/\u001b\[[0-9;]*m/g, "");

describe("the guide's terminal renderer", () => {
  for (const width of [60, 100]) {
    it(`renders every element at ${width} columns (golden guide-render-${width}.txt)`, async () => {
      const text = await renderGuide(fixture, { width, color: true });
      golden(`guide-render-${width}.txt`, text);
      // no line of text outside a code block wider than the width asked for
      for (const line of strip(text).split("\n")) {
        if (line.startsWith("    ")) continue;
        expect(visibleWidth(line), line).toBeLessThanOrEqual(width);
      }
    });
  }

  it("draws the same layout without colour and writes no escape code", async () => {
    const plain = await renderGuide(fixture, { width: 60, color: false });
    expect(plain).not.toContain("\u001b");
    expect(plain).toBe(strip(await renderGuide(fixture, { width: 60, color: true })));
  });

  it("keeps a table too wide for the line as rows, one cell per line, and draws it as a table when it fits", async () => {
    const narrow = strip(await renderGuide(fixture, { width: 60, color: true }));
    expect(narrow).toContain("Alpha    aaaaaaaaaaaaaaaaaaaa\nBravo    bbbbbbbbbbbbbbbbbbbb");
    expect(narrow).not.toContain("Alpha │ Bravo");
    const wide = strip(await renderGuide(fixture, { width: 100, color: true }));
    expect(wide).toContain("Alpha");
    expect(wide).toContain(" │ ");
    expect(wide).toMatch(/^─+─┼─/m);
  });

  it("shows a link as its text and the address after, an autolink as the address, a link in the page as its text", async () => {
    const text = strip(await renderGuide(fixture, { width: 400, color: false }));
    expect(text).toContain("link to a page (https://example.com/page)");
    expect(text).toContain("autolink https://example.com/auto, a jump");
    expect(text).toContain("a jump inside");
    expect(text).toContain("[image: a chart]");
  });

  it("highlights a fence in a language the pages highlight, and leaves another as it is", async () => {
    const text = await renderGuide(fixture, { width: 80, color: true });
    expect(text).toContain("\u001b[35mdef\u001b[39m");
    expect(text).toContain("\u001b[90m# the sum\u001b[39m");
    expect(text).toContain("    plain text, as it is\n      indented");
  });
});
