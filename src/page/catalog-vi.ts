import type { enBundle, enPage } from "../core/i18n/en";
import { viBundle, viPage } from "../core/i18n/vi";

/** `catalog.ts` in `dist/page.vi.js`: the Vietnamese catalog alone, whatever the language asked for. */
export const pageCatalog = (_lang: string | undefined): typeof enPage => viPage;

/** `catalog.ts` in `dist/bundle.vi.js`: the bundle's Vietnamese texts alone. */
export const bundleCatalog = (_lang: string | undefined): typeof enBundle => viBundle;
