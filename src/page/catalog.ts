import { enPage } from "../core/i18n/en";
import { viPage } from "../core/i18n/vi";

/**
 * The page's catalog for its interface language. The CLI renders pages in either language, so it has both; the page
 * runtime is built once per language (`dist/page.en.js`, `dist/page.vi.js`) with this module replaced by
 * `catalog-en.ts` or `catalog-vi.ts`, so a page carries only its own catalog (TECHNICAL_DESIGN.md, section 9).
 */
export const pageCatalog = (lang: string | undefined): typeof enPage => (lang === "vi" ? viPage : enPage);
