import { enBundle, enPage } from "../core/i18n/en";
import { viBundle, viPage } from "../core/i18n/vi";

/**
 * The page's catalog for its interface language. The CLI renders pages in either language, so it has both; the page
 * runtime is built once per language (`dist/page.en.js`, `dist/page.vi.js`) with this module replaced by
 * `catalog-en.ts` or `catalog-vi.ts`, so a page carries only its own catalog (TECHNICAL_DESIGN.md, section 9).
 */
export const pageCatalog = (lang: string | undefined): typeof enPage => (lang === "vi" ? viPage : enPage);

/**
 * A bundle page's texts for its interface language: the bundle runtime's own catalog (`dist/bundle.<lang>.js` is built
 * with this module replaced in the same way), which it registers with its parts (`BundleParts.texts`). The page runtime
 * never imports it, so a single-quiz page carries none of them (TECHNICAL_DESIGN.md, section 7; step 12, G2).
 */
export const bundleCatalog = (lang: string | undefined): typeof enBundle => (lang === "vi" ? viBundle : enBundle);
