import type { enPage } from "../core/i18n/en";
import { viPage } from "../core/i18n/vi";

/** `catalog.ts` in `dist/page.vi.js`: the Vietnamese catalog alone, whatever the language asked for. */
export const pageCatalog = (_lang: string | undefined): typeof enPage => viPage;
