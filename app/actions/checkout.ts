"use server";

/**
 * Checkout actions. The client store's lines are submitted at every step
 * and re-validated against the database server-side — the client never
 * supplies prices, and nothing stock-affecting happens until a payment
 * signature verifies (lib/services/orders.ts owns the transaction).
 */

import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { validateCoupon } from "@/lib/services/coupons";
import {
  CheckoutError,
  createOrderDraft,
  finalizePaidOrder,
  validateLines,
} from "@/lib/services/orders";
import { getShippingOptions } from "@/lib/services/shipping";
import type {
  CartLine,
  CheckoutHandle,
  CouponCheck,
  PaymentConfirmResult,
  ShippingOption,
} from "@/types/checkout";

const linesSchema = z.object({
  productId: z.string().min(1),
  qty: z.number().int().min(1).max(10),
  /** Bundle tag — zod strips unknown keys by default, so declare it or the
   *  draft would re-price bundle lines as regular lines (display ≠ charge). */
  bundleId: z.string().min(1).optional().nullable(),
  /** Phase 9: chosen edition — re-priced from the ProductVariant row. */
  variantId: z.string().min(1).optional().nullable(),
});

function parseLines(raw: unknown): CartLine[] {
  const parsed = z.array(linesSchema).safeParse(raw);
  if (!parsed.success || parsed.data.length === 0) {
    throw new CheckoutError("Your cart is empty.");
  }
  return parsed.data;
}

const methodSchema = z.enum(["standard", "express"]);

/** Review step: DB-priced lines for the order summary. */
export async function getValidatedCartAction(
  lines: CartLine[],
): Promise<{
  validated: Awaited<ReturnType<typeof validateLines>>["validated"];
  subtotalPaise: number;
  bundleDiscountPaise: number;
  hasPreOrder: boolean;
} | { error: string }> {
  try {
    const result = await validateLines(lines);
    return result;
  } catch (error) {
    return { error: error instanceof CheckoutError ? error.message : "Cart validation failed." };
  }
}

/** Rate quote for the selected address's PIN — subtotal is DB-truth. */
export async function getShippingOptionsAction(
  pincode: string,
  lines: CartLine[],
): Promise<{ options: ShippingOption[] } | { error: string }> {
  const pin = z.string().regex(/^[1-9]\d{5}$/).safeParse(pincode);
  if (!pin.success) return { error: "The selected address has an invalid PIN." };
  try {
    const { bundleDiscountPaise, hasPreOrder, subtotalPaise } = await validateLines(lines);
    // Rates key off the net subtotal — discounts reduce what ships.
    const net = subtotalPaise - bundleDiscountPaise;
    return { options: getShippingOptions(pin.data, net, hasPreOrder) };
  } catch (error) {
    return { error: error instanceof CheckoutError ? error.message : "Rate lookup failed." };
  }
}

/**
 * Coupon check at the payment step. The subtotal is re-derived server-side
 * from the same lines the totals came from; the returned discount is
 * display-only until startCheckoutAction re-validates and snapshots it.
 */
export async function applyCouponAction(
  code: string,
  lines: CartLine[],
): Promise<CouponCheck | { error: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Sign in to use a coupon." };
  try {
    const { bundleDiscountPaise, subtotalPaise } = await validateLines(lines);
    const net = subtotalPaise - bundleDiscountPaise;
    return await validateCoupon(code, user.id, net);
  } catch (error) {
    return { error: error instanceof CheckoutError ? error.message : "Coupon check failed." };
  }
}

/** Creates the PENDING order + payment. Returns the checkout handle. */
export async function startCheckoutAction(input: {
  lines: CartLine[];
  addressId: string;
  shippingMethod: string;
  couponCode?: string;
}): Promise<{ handle: CheckoutHandle } | { error: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in to check out." };

  const method = methodSchema.safeParse(input.shippingMethod);
  if (!method.success) return { error: "Choose a shipping method." };

  const couponCode =
    typeof input.couponCode === "string" ? input.couponCode.trim().toUpperCase() : undefined;

  try {
    const handle = await createOrderDraft({
      userId: user.id,
      lines: parseLines(input.lines),
      addressId: input.addressId,
      shippingMethod: method.data,
      couponCode: couponCode || undefined,
    });
    return { handle };
  } catch (error) {
    return { error: error instanceof CheckoutError ? error.message : "Checkout could not start." };
  }
}

/** Live-mode callback (checkout.js handler) and sandbox both land here. */
export async function confirmPaymentAction(params: {
  orderId: string;
  providerOrderId: string;
  providerPaymentId: string;
  signature: string;
}): Promise<PaymentConfirmResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Please sign in to check out." };

  // Ownership: only the buyer may confirm this order's payment.
  const owned = await prisma.order.findFirst({
    where: { id: params.orderId, userId: user.id },
    select: { id: true },
  });
  if (!owned) return { ok: false, error: "Order not found." };

  return finalizePaidOrder(params);
}
