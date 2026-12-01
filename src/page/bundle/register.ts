import { bundleCatalog } from "../catalog";
import { registerBundle } from "../seam";
import { Home } from "./Home";
import { PaperList } from "./PaperList";
import { practiceOf } from "./practice";
import { SittingDialog } from "./SittingDialog";

/**
 * The bundle runtime's entry (`dist/bundle.<lang>.js`, built by `scripts/build-page.mjs`): it fills the seam's registry,
 * which the page runtime reads, with the bundle's texts (step 12, G2). The page renderer imports it too, so a bundle
 * page's tree is rendered at build time, in either language.
 */
registerBundle({ Home, PaperList, SittingDialog, practice: practiceOf, texts: bundleCatalog });
