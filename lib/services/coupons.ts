/**
 * Coupons service — the only place coupon math is allowed. Validation
 * reads the Coupon row from the database (never the client), checks the
 * window/limits against the net subtotal (subtotal minus bundle
 * discounts), and returns a flat discount in paise. Usage is recorded
 * inside the payment-finalization transaction so unpaid drafts never
 * consume a use.
 */

import { prisma } from "@/lib/db/prisma";

export interface CouponCheck {
  id: string;
  code: string;
  description: string | null;
  discountPaise: number;
}

export type CouponResult = CouponCheck | { error: string };

const PERCENT_MIN = 1;
const PERCENT_MAX = 50;

/** Percent discount floored in paise, capped by the coupon's maxPaise. */
function couponDiscount(
  coupon: { kind: string; value: number; maxPaise: number | null },
  netSubtotalPaise: number,
): number {
  let discount: number;
  if (coupon.kind === "PERCENT") {
    discount = Math.floor((netSubtotalPaise * coupon.value) / 100);
    if (coupon.maxPaise !== null) discount = Math.min(discount, coupon.maxPaise);
  } else {
    discount = Math.min(coupon.value, netSubtotalPaise);
  }
  return Math.max(0, Math.min(discount, netSubtotalPaise));
}

/**
 * Validates a code against the DB and the net subtotal. Throws nothing —
 * returns a typed error so checkout UI can render the reason inline.
 */
export async function validateCoupon(
  code: string,
  userId: string | null,
  netSubtotalPaise: number,
): Promise<CouponResult> {
  const normalized = code.trim().toUpperCase();
  if (normalized.length < 3 || normalized.length > 24) {
    return { error: "Enter a valid coupon code." };
  }

  const coupon = await prisma.coupon.findUnique({ where: { code: normalized } });
  if (!coupon || !coupon.active) {
    return { error: "That code isn't valid." };
  }
  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
    return { error: "That code has expired." };
  }
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return { error: "That code has been fully claimed." };
  }
  if (netSubtotalPaise < coupon.minPaise) {
    return {
      error: `This code needs a net subtotal of at least ₹${(coupon.minPaise / 100).toLocaleString("en-IN")}.`,
    };
  }
  if (userId && coupon.perUserLimit > 0) {
    const used = await prisma.couponUsage.count({
      where: { couponId: coupon.id, userId },
    });
    if (used >= coupon.perUserLimit) {
      return { error: "You've already used this code." };
    }
  }

  return {
    id: coupon.id,
    code: coupon.code,
    description: coupon.description,
    discountPaise: couponDiscount(coupon, netSubtotalPaise),
  };
}

/** Same math as validateCoupon for a row already fetched (finalize path). */
export function discountFor(
  coupon: { kind: string; value: number; maxPaise: number | null },
  netSubtotalPaise: number,
): number {
  return couponDiscount(coupon, netSubtotalPaise);
}

export const COUPON_KIND = { PERCENT: "PERCENT", FLAT: "FLAT" } as const;
export const PERCENT_BOUNDS = { min: PERCENT_MIN, max: PERCENT_MAX } as const;
