import { describe, expect, it } from "vitest";

import { getShippingOptions, zoneForPincode } from "@/lib/services/shipping";
import { roundedRating } from "@/lib/services/reviews";
import { safeRelativePath } from "@/lib/auth/rbac";

/**
 * Domain helpers around the money and trust boundaries.
 */
describe("shipping rates", () => {
  it("prices standard free above the site threshold", () => {
    // freeShippingThreshold is ₹2,999 (lib/config/site)
    const options = getShippingOptions("560001", 299_900);
    expect(options.find((o) => o.id === "standard")?.pricePaise).toBe(0);
    expect(options.find((o) => o.id === "express")?.pricePaise).toBeGreaterThan(0);
  });

  it("charges the base rate below the threshold", () => {
    const options = getShippingOptions("110001", 100_000);
    expect(options.find((o) => o.id === "standard")?.pricePaise).toBe(7900);
  });

  it("notes pre-order windows in the ETA", () => {
    const options = getShippingOptions("560001", 299_900, true);
    expect(options.every((o) => o.etaText.includes("pre-order ship window"))).toBe(true);
  });

  it("zones by the first PIN digit", () => {
    expect(zoneForPincode("560001").region).toContain("South India");
    expect(zoneForPincode("000000").region).toBe("India");
  });
});

describe("review aggregate rounding", () => {
  it("rounds to one decimal", () => {
    expect(roundedRating(4.33333, 3)).toBe(4.3);
    expect(roundedRating(4.66666, 3)).toBe(4.7);
  });

  it("returns null with no approved reviews — no invented defaults", () => {
    expect(roundedRating(null, 0)).toBeNull();
    expect(roundedRating(5, 0)).toBeNull();
  });
});

describe("safe redirect paths", () => {
  it("allows same-site relative paths", () => {
    expect(safeRelativePath("/p/elden-ring-ps5", "/")).toBe("/p/elden-ring-ps5");
    expect(safeRelativePath(undefined, "/account")).toBe("/account");
  });

  it("rejects protocol-relative and absolute URLs", () => {
    expect(safeRelativePath("//evil.example.com", "/")).toBe("/");
    expect(safeRelativePath("https://evil.example.com", "/")).toBe("/");
    expect(safeRelativePath("javascript:alert(1)", "/")).toBe("/");
  });
});
