/**
 * Checkout domain types shared between server services, actions and the
 * client flow. Money crosses this boundary in paise (Int) — the client
 * never computes totals that the server trusts.
 */

export interface CartLine {
  productId: string;
  qty: number;
  /** Set when the line belongs to a bundle — the server prices the group from the Bundle row */
  bundleId?: string | null;
  /** Phase 9: selected edition — the server re-prices it from the ProductVariant row */
  variantId?: string | null;
}

export interface ValidatedLine {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  platform: string | null;
  image: string | null;
  /** Unit price in paise, read from the DB — client prices ignored */
  unitPricePaise: number;
  /** Phase 9: chosen edition, when the line is a variant selection */
  variantId?: string | null;
  variantName?: string | null;
  qty: number;
  stock: number;
  isPreOrder: boolean;
  /** Non-null when this line is part of a bundle group */
  bundleId: string | null;
  /** This line's share of the bundle discount (paise) — allocated server-side */
  bundleDiscountPaise: number;
}

export type ShippingMethodId = "standard" | "express";

export interface ShippingOption {
  id: ShippingMethodId;
  label: string;
  etaText: string;
  pricePaise: number;
}

export interface CouponCheck {
  id: string;
  code: string;
  description: string | null;
  discountPaise: number;
}

export interface CheckoutTotals {
  subtotalPaise: number;
  /** Sum of bundle discounts (paise) */
  bundleDiscountPaise: number;
  couponCode: string | null;
  couponDiscountPaise: number;
  shippingPaise: number;
  totalPaise: number;
}

export interface CheckoutHandle {
  orderId: string;
  orderNumber: string;
  mode: "SANDBOX" | "LIVE";
  providerOrderId: string;
  amountPaise: number;
  /** Sandbox mode pre-computes the gateway callback locally */
  sandbox?: { providerPaymentId: string; signature: string };
}

export interface PaymentConfirmResult {
  ok: boolean;
  error?: string;
  orderId?: string;
  orderNumber?: string;
}
