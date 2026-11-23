import { describe, expect, it } from "vitest";
import { bundleHash } from "../../src/core/bundle/hash";

const h1 = "a".repeat(64);
const h2 = "b".repeat(64);

describe("the bundle hash", () => {
  it("is a SHA-256 in lower-case hex, and stable", () => {
    expect(bundleHash("free", [h1, h2])).toMatch(/^[0-9a-f]{64}$/);
    expect(bundleHash("free", [h1, h2])).toBe(bundleHash("free", [h1, h2]));
    // pinned: a change here is a change of the format, and breaks every sitting already filed
    expect(bundleHash("free", [h1, h2])).toBe("3deadfd1945a5bbafec191464b4a1bf53795a33dc5cf797fa8e4040806c98828");
  });

  it("depends on the papers' hashes, their order and the mode", () => {
    const base = bundleHash("free", [h1, h2]);
    expect(bundleHash("free", [h2, h1])).not.toBe(base);
    expect(bundleHash("free", [h1, "c".repeat(64)])).not.toBe(base);
    expect(bundleHash("level", [h1, h2])).not.toBe(base);
    expect(bundleHash("exam", [h1, h2])).not.toBe(bundleHash("level", [h1, h2]));
    expect(bundleHash("free", [h1, h2, h1])).not.toBe(base);
  });
});
