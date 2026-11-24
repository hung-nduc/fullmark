import { h } from "preact";
import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { BundleMissing } from "../../src/page/BundleMissing";
import { bundleParts, bundleReady } from "../../src/page/seam";

/**
 * A bundle page whose bundle runtime is missing when it loads (step 10, G14): the seam's registry is empty, and the
 * page shows one plain line in its language, never a blank page.
 */
describe("a bundle page without its bundle runtime", () => {
  it("the seam is empty, and asking it for the parts says the runtime is missing", () => {
    expect(bundleReady()).toBe(false);
    expect(() => bundleParts()).toThrow("its bundle runtime is missing");
  });

  it("shows one line in English, as the page's heading", () => {
    const html = renderToString(h(BundleMissing, { lang: "en" }));
    expect(html).toContain("<h1>");
    expect(html).toContain("This course's page is incomplete: its runtime is missing. Build the course again.");
    expect(html.match(/<h1/g)).toHaveLength(1);
  });

  it("shows the same line in Vietnamese", () => {
    const html = renderToString(h(BundleMissing, { lang: "vi" }));
    expect(html).toContain("Trang khóa học này chưa đầy đủ: thiếu phần mã chạy của khóa học. Hãy dựng lại khóa học.");
  });
});
