/**
 * Razorpay integration, dual-mode.
 *
 * LIVE mode (RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET set): provider orders
 * are created through the Razorpay REST API and checkout.js handles the
 * payment sheet; the returned signature is verified below before an
 * order is marked paid.
 *
 * SANDBOX mode (no keys — this preview): the same HMAC-SHA256 signature
 * scheme is exercised end-to-end with a local dev secret. A sandbox
 * "gateway" response is generated server-side and must pass the identical
 * verifyPaymentSignature() — one verification code path for both modes,
 * so the security logic is real and tested even though no money moves.
 *
 * The sandbox secret is a dev constant, NOT a credential: rotating it
 * only affects local simulated payments. Never ship it to production —
 * set the real Razorpay env vars instead.
 */

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type PaymentMode = "SANDBOX" | "LIVE";

const RAZORPAY_API = "https://api.razorpay.com/v1";

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;
/** Dev-only fallback — see module doc. */
const sandboxSecret = process.env.RAZORPAY_SANDBOX_SECRET ?? "gamevault-sandbox-dev-secret";

export function paymentMode(): PaymentMode {
  return keyId && keySecret ? "LIVE" : "SANDBOX";
}

export function liveKeyId(): string | null {
  return keyId ?? null;
}

const hmac = (order: string, payment: string) =>
  createHmac("sha256", keySecret ?? sandboxSecret).update(`${order}|${payment}`).digest("hex");

export function verifyPaymentSignature(
  providerOrderId: string,
  providerPaymentId: string,
  signature: string,
): boolean {
  const expected = hmac(providerOrderId, providerPaymentId);
  const a = Buffer.from(expected);
  const b = Buffer.from(signature ?? "");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Simulates the Razorpay callback in sandbox mode (same HMAC scheme). */
export function sandboxGatewayResponse(providerOrderId: string): {
  providerPaymentId: string;
  signature: string;
} {
  const providerPaymentId = `pay_sim_${randomBytes(9).toString("hex")}`;
  return { providerPaymentId, signature: hmac(providerOrderId, providerPaymentId) };
}

export interface ProviderOrder {
  id: string;
  mode: PaymentMode;
}

/** Creates the provider order — REST API in LIVE, local id in SANDBOX. */
export async function createProviderOrder(amountPaise: number, receipt: string): Promise<ProviderOrder> {
  if (paymentMode() === "LIVE") {
    const res = await fetch(`${RAZORPAY_API}/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      },
      body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt }),
    });
    if (!res.ok) {
      throw new Error(`Razorpay order creation failed (${res.status})`);
    }
    const data = (await res.json()) as { id: string };
    return { id: data.id, mode: "LIVE" };
  }
  return { id: `order_sim_${randomBytes(9).toString("hex")}`, mode: "SANDBOX" };
}
