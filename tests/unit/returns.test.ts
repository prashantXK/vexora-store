import { describe, expect, it } from "vitest";

import {
  RETURN_WINDOW_DAYS,
  maxRefundablePaise,
  paymentStatusAfterRefund,
  refundedTotalPaise,
  withinReturnWindow,
} from "@/lib/services/returns";

/**
 * The returns/refund accounting helpers — pure math extracted from the
 * service so the transaction code stays thin and the numbers are
 * exhaustively testable. All paise, no floats.
 */
describe("return window", () => {
  it("accepts orders inside 30 days", () => {
    const now = new Date("2026-12-09T12:00:00Z");
    const placed = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
    expect(withinReturnWindow(placed, now)).toBe(true);
    expect(RETURN_WINDOW_DAYS).toBe(30);
  });

  it("rejects orders past the window", () => {
    const now = new Date("2026-12-09T12:00:00Z");
    const placed = new Date(now.getTime() - 31 * 24 * 60 * 60 * 1000);
    expect(withinReturnWindow(placed, now)).toBe(false);
  });
});

describe("refund accounting", () => {
  it("counts only recorded refunds against the payment", () => {
    const refunds = [
      { amountPaise: 50_000, status: "RECORDED_STUB" },
      { amountPaise: 20_000, status: "FAILED" },
    ];
    expect(refundedTotalPaise(refunds)).toBe(50_000);
    expect(refundedTotalPaise([])).toBe(0);
  });

  it("caps refundable at paid minus refunded — never negative", () => {
    expect(maxRefundablePaise(449_900, 100_000)).toBe(349_900);
    expect(maxRefundablePaise(449_900, 449_900)).toBe(0);
    expect(maxRefundablePaise(449_900, 500_000)).toBe(0);
  });

  it("flips payment status to REFUNDED only when fully refunded", () => {
    expect(paymentStatusAfterRefund(449_900, 449_900)).toBe("REFUNDED");
    expect(paymentStatusAfterRefund(449_900, 449_899)).toBe("PARTIALLY_REFUNDED");
    expect(paymentStatusAfterRefund(100_000, 0)).toBe("PARTIALLY_REFUNDED");
  });
});
