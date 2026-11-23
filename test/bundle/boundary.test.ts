import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const src = resolve(import.meta.dirname, "..", "..", "src");

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sources(path) : /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

const specifier = /(?:from\s*|import\s*\(\s*|import\s+)["']([^"']+)["']/g;

describe("who imports core/bundle", () => {
  it("only cli/, the page's bundle code and core/bundle itself: build/ and serve/ stay bundle-agnostic", () => {
    const outside: string[] = [];
    for (const file of sources(src)) {
      const rel = relative(src, file).replaceAll("\\", "/");
      if (rel.startsWith("cli/") || rel.startsWith("page/bundle/") || rel.startsWith("core/bundle/")) continue;
      for (const m of readFileSync(file, "utf8").matchAll(specifier)) {
        if (/(^|\/)core\/bundle(\/|$)/.test(m[1] ?? "")) outside.push(`${rel}: ${m[1]}`);
        // inside core, the same folder is reached as ../bundle or ./bundle
        if (rel.startsWith("core/") && /^(\.\.?)\/bundle(\/|$)|^\.\.\/bundle\//.test(m[1] ?? ""))
          outside.push(`${rel}: ${m[1]}`);
      }
    }
    expect(outside).toEqual([]);
  });

  it("build/ and serve/ name no bundle code at all", () => {
    for (const dir of ["build", "serve"]) {
      for (const file of sources(join(src, dir))) {
        const text = readFileSync(file, "utf8");
        // `PageBundle` (the page data's own type, which `buildPage` passes through) is the one thing build/ knows of bundles
        const names = text.replaceAll("PageBundle", "").match(/\b(bundleHash|bundleFindings|parseBundle|BundleDef)\b/);
        expect(names, relative(src, file)).toBeNull();
      }
    }
  });
});
