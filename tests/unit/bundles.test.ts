import { describe, expect, it } from "vitest";

import { computeBundleMath } from "@/lib/services/bundles";

/**
 * Bundle math — display, admin preview and checkout all derive the same
 * numbers from this function (checkout re-reads the Bundle row, so the
 * client can never talk it out of a different price).
 */
describe("bundle pricing math", () => {
  it("matches the seeded PS5 starter vault", () => {
    // ₹42,489 at 6% → ₹2,549.34 floors to ₹2,549.34 → paise 254,934
    const math = computeBundleMath(4_248_900, 6);
    expect(math.savingsPaise).toBe(254_934);
    expect(math.pricePaise).toBe(3_993_966);
  });

  it("floors instead of rounding up", () => {
    // 333 paise at 5% = 16.65 paise → floor 16
    expect(computeBundleMath(333, 5).savingsPaise).toBe(16);
  });

  it("handles zero discount and empty money", () => {
    expect(computeBundleMath(0, 30)).toEqual({ listPaise: 0, savingsPaise: 0, pricePaise: 0 });
    expect(computeBundleMath(100_000, 0).savingsPaise).toBe(0);
  });

  it("keeps savings + price equal to the list", () => {
    const math = computeBundleMath(987_654, 13);
    expect(math.savingsPaise + math.pricePaise).toBe(987_654);
  });
});
