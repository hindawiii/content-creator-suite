import { describe, expect, test } from "bun:test";
import { AD_COUNTS, validateAdCount, productPlacement } from "../src/lib/productAds";
describe("product ads", () => {
  test("allows exactly 1, 2 or 4 results", () => {
    expect(AD_COUNTS).toEqual([1, 2, 4]);
    for (const n of [1, 2, 4]) expect(() => validateAdCount(n)).not.toThrow();
    for (const n of [0, 3, 5]) expect(() => validateAdCount(n)).toThrow();
  });
  test("preserves product proportions and fits in design", () => {
    const p = productPlacement(400, 800, 1080, 1350);
    expect(p.width / p.height).toBe(0.5);
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.x + p.width).toBeLessThanOrEqual(1080);
    expect(p.y + p.height).toBeLessThanOrEqual(1350);
  });
});