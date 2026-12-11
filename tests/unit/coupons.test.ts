import { describe, expect, it } from "vitest";

import { discountFor, PERCENT_BOUNDS } from "@/lib/services/coupons";

/**
 * Coupon math — the only place discount arithmetic is allowed. Floors in
 * paise, caps percent coupons, and never returns more than the subtotal.
 */
describe("coupon discount math", () => {
  it("floors a percent discount in paise", () => {
    // 10% of ₹499.99 = 49,999 paise → 4,999.9 → floor 4,999
    expect(discountFor({ kind: "PERCENT", value: 10, maxPaise: null }, 49_999)).toBe(4_999);
  });

  it("caps percent discounts at maxPaise", () => {
    // VAULT10 profile: 10% of ₹39,940 would be ₹3,994 — cap is ₹1,500
    expect(discountFor({ kind: "PERCENT", value: 10, maxPaise: 150_000 }, 3_994_000)).toBe(150_000);
  });

  it("does not cap below the natural discount", () => {
    expect(discountFor({ kind: "PERCENT", value: 10, maxPaise: 150_000 }, 100_000)).toBe(10_000);
  });

  it("reduces a flat coupon to the remaining subtotal", () => {
    expect(discountFor({ kind: "FLAT", value: 50_000, maxPaise: null }, 200_000)).toBe(50_000);
    expect(discountFor({ kind: "FLAT", value: 50_000, maxPaise: null }, 30_000)).toBe(30_000);
  });

  it("never returns a negative discount", () => {
    expect(discountFor({ kind: "FLAT", value: 10_000, maxPaise: null }, 0)).toBe(0);
  });

  it("keeps percent bounds honest", () => {
    expect(PERCENT_BOUNDS.min).toBe(1);
    expect(PERCENT_BOUNDS.max).toBe(50);
  });
});
