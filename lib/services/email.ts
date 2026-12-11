/**
 * Transactional email — order confirmation. Renders a branded HTML
 * receipt (logo, line items, totals, ship-to block) and delivers it:
 *
 * - With `RESEND_API_KEY` set (recommended on Vercel): sends through the
 *   Resend REST API — no SDK, just fetch, so it runs on serverless.
 * - Without a key (local sandbox / preview): the rendered email is
 *   written to data/emails/<order-number>.html and the send is logged —
 *   the confirmation flow is fully demonstrable without credentials.
 *
 * Fire-and-forget by design: callers must not await it on the payment
 * critical path, and a failed send never blocks an order.
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { site } from "@/lib/config/site";
import { prisma } from "@/lib/db/prisma";

const FROM = process.env.EMAIL_FROM ?? "Vexora <onboarding@resend.dev>";

function inr(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function receiptHtml(order: {
  orderNumber: string;
  createdAt: Date;
  subtotalPaise: number;
  bundleDiscountPaise: number;
  couponCode: string | null;
  couponDiscountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  shippingMethod: string;
  etaText: string | null;
  shipToName: string;
  shipToLine1: string;
  shipToLine2: string | null;
  shipToCity: string;
  shipToState: string;
  shipToPincode: string;
  items: Array<{
    nameSnapshot: string;
    platformSnapshot: string | null;
    qty: number;
    unitPricePaise: number;
  }>;
}): { subject: string; html: string } {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? site.url;
  const rows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #eceef4;color:#1c1f2a;font-size:14px;">
          ${esc(item.nameSnapshot)}<br>
          <span style="color:#8b8fa3;font-size:12px;">${esc(item.platformSnapshot ?? "Standard edition")} · Qty ${item.qty}</span>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #eceef4;color:#1c1f2a;font-size:14px;text-align:right;white-space:nowrap;">
          ${inr(item.unitPricePaise * item.qty)}
        </td>
      </tr>`,
    )
    .join("");

  const discounts =
    order.bundleDiscountPaise > 0 || order.couponDiscountPaise > 0
      ? `
      <tr>
        <td style="padding:4px 0;color:#8b8fa3;font-size:13px;">Bundle discount${order.couponCode ? ` (${esc(order.couponCode)})` : ""}</td>
        <td style="padding:4px 0;color:#1c1f2a;font-size:13px;text-align:right;">−${inr(order.bundleDiscountPaise + order.couponDiscountPaise)}</td>
      </tr>`
      : "";

  const address = [
    order.shipToName,
    order.shipToLine1,
    order.shipToLine2,
    `${order.shipToCity}, ${order.shipToState} — ${order.shipToPincode}`,
  ]
    .filter(Boolean)
    .map((line) => esc(String(line)))
    .join("<br>");

  return {
    subject: `Vexora order confirmed — ${order.orderNumber}`,
    html: `<!doctype html>
<html><body style="margin:0;padding:24px 12px;background:#f2f3f7;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e6e8ef;">
    <tr>
      <td style="padding:20px 28px;background:#10121a;">
        <img src="${baseUrl}/icon.svg" width="36" height="36" alt="Vexora" style="border-radius:8px;vertical-align:middle;">
        <span style="color:#ffffff;font-size:18px;font-weight:700;letter-spacing:0.18em;vertical-align:middle;margin-left:10px;">VEXORA</span>
      </td>
    </tr>
    <tr><td style="padding:26px 28px 6px;">
      <p style="margin:0;font-size:20px;font-weight:700;color:#1c1f2a;">Order confirmed 🎮</p>
      <p style="margin:8px 0 0;font-size:14px;color:#5c6072;line-height:1.5;">
        Thanks for your order — payment verified successfully. Here is your receipt.
      </p>
    </td></tr>
    <tr><td style="padding:10px 28px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f8fc;border-radius:10px;padding:14px 18px;">
        <tr><td style="color:#8b8fa3;font-size:12px;">Order number</td>
            <td style="color:#1c1f2a;font-size:13px;font-weight:700;text-align:right;">${esc(order.orderNumber)}</td></tr>
        <tr><td style="color:#8b8fa3;font-size:12px;padding-top:4px;">Placed on</td>
            <td style="color:#1c1f2a;font-size:13px;text-align:right;">${order.createdAt.toISOString().slice(0, 10)}</td></tr>
        <tr><td style="color:#8b8fa3;font-size:12px;padding-top:4px;">Delivery estimate</td>
            <td style="color:#1c1f2a;font-size:13px;text-align:right;">${esc(order.etaText ?? "Standard delivery window")}</td></tr>
      </table>
    </td></tr>
    <tr><td style="padding:12px 28px 0;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
    </td></tr>
    <tr><td style="padding:14px 28px 0;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr><td style="padding:4px 0;color:#8b8fa3;font-size:13px;">Subtotal</td>
            <td style="padding:4px 0;color:#1c1f2a;font-size:13px;text-align:right;">${inr(order.subtotalPaise)}</td></tr>
        ${discounts}
        <tr><td style="padding:4px 0;color:#8b8fa3;font-size:13px;">Shipping — ${esc(order.shippingMethod)}</td>
            <td style="padding:4px 0;color:#1c1f2a;font-size:13px;text-align:right;">${order.shippingPaise === 0 ? "Free" : inr(order.shippingPaise)}</td></tr>
        <tr><td style="padding:10px 0;border-top:2px solid #eceef4;color:#1c1f2a;font-size:15px;font-weight:700;">Total paid</td>
            <td style="padding:10px 0;border-top:2px solid #eceef4;color:#1c1f2a;font-size:15px;font-weight:700;text-align:right;">${inr(order.totalPaise)}</td></tr>
      </table>
    </td></tr>
    <tr><td style="padding:14px 28px 0;">
      <p style="margin:0;font-size:13px;color:#8b8fa3;">Delivery address</p>
      <p style="margin:6px 0 0;font-size:14px;color:#1c1f2a;line-height:1.55;">${address}</p>
    </td></tr>
    <tr><td style="padding:22px 28px 26px;">
      <p style="margin:0;font-size:12px;color:#8b8fa3;line-height:1.5;">
        Demo storefront — Razorpay runs in test mode and no real payment is captured.
        Track this order any time from your account page.
      </p>
    </td></tr>
  </table>
</body></html>`,
  };
}

export async function sendOrderConfirmationEmail(orderId: string): Promise<void> {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) return;
  const [payment, user] = await Promise.all([
    prisma.payment.findUnique({ where: { orderId } }),
    prisma.user.findUnique({ where: { id: order.userId }, select: { email: true } }),
  ]);
  if (!user?.email) return;

  const { subject, html } = receiptHtml({ ...order, createdAt: order.createdAt });

  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: user.email, subject, html }),
    });
    if (!res.ok) throw new Error(`resend ${res.status}: ${await res.text()}`);
    return;
  }

  // No credentials — persist the rendered email so the confirmation flow
  // stays inspectable, and log where it landed. On Vercel (read-only FS
  // outside /tmp) the preview lands in /tmp/emails instead of data/.
  const dir = process.env.VERCEL
    ? "/tmp/emails"
    : path.join(process.cwd(), "data", "emails");
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${order.orderNumber}.html`);
  await writeFile(file, html, "utf8");
  console.log(
    `[email] RESEND_API_KEY not set — confirmation for ${order.orderNumber} → ${user.email} saved to ${file}`,
  );
}
