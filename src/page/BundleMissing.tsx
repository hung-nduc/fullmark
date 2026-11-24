import { pageCatalog } from "./catalog";

/**
 * What a bundle page shows when its bundle runtime is missing as the page starts (TECHNICAL_DESIGN.md, section 7,
 * "Bundles, as built in 1.4"): one plain line in the page's language, never a blank page. The page runtime renders it
 * in place of the course; the styles are `bundle.css`'s, which a bundle page carries.
 */
export function BundleMissing({ lang }: { lang: string | undefined }) {
  return (
    <main class="fm-page fm-bundle-missing">
      <h1>{pageCatalog(lang).bundle.runtimeMissing}</h1>
    </main>
  );
}
