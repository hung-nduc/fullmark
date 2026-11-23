import { enPage } from "../core/i18n/en";

/** `catalog.ts` in `dist/page.en.js`: the English catalog alone, whatever the language asked for. */
export const pageCatalog = (_lang: string | undefined): typeof enPage => enPage;
