import { enBundle, enPage } from "../core/i18n/en";

/** `catalog.ts` in `dist/page.en.js`: the English catalog alone, whatever the language asked for. */
export const pageCatalog = (_lang: string | undefined): typeof enPage => enPage;

/** `catalog.ts` in `dist/bundle.en.js`: the bundle's English texts alone. */
export const bundleCatalog = (_lang: string | undefined): typeof enBundle => enBundle;
