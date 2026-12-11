import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PrintButton } from "@/components/checkout/print-button";
import { LogoMark } from "@/components/brand/logo";
import { SantaHat } from "@/components/brand/santa-hat";
import { requireUser } from "@/lib/auth/rbac";
import { formatINR } from "@/lib/format/currency";
import { getOrderDetail } from "@/lib/services/orders";
import { site } from "@/lib/config/site";
import { isHolidayWindow } from "@/lib/holiday-window";

export const metadata: Metadata = {
  title: "Invoice",
  description: "Printable order invoice.",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function InvoicePage({ params }: PageProps) {
  return (
    <div className="container-v py-10 sm:py-14">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-surface-2" />}>
        <InvoiceContent params={params} />
      </Suspense>
    </div>
  );
}

async function InvoiceContent({ params }: PageProps) {
  const { id } = await params;
  const user = await requireUser(`/orders/${id}/invoice`);
  const order = await getOrderDetail(user.id, id);
  if (!order) notFound();
  const payment = order.payment;
  const holiday = isHolidayWindow();

  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-6 flex items-center justify-between">
        <p className="text-[13px] text-fg-muted">
          Invoice for <span className="font-mono font-semibold text-fg">{order.orderNumber}</span>
        </p>
        <PrintButton />
      </div>

      {/* Printable sheet — print CSS strips the store chrome around it.
          printColorAdjust keeps the candy-stripe bar and accents in the PDF. */}
      <article
        className="rounded-lg border border-line bg-white p-8 text-neutral-900 shadow-card print:rounded-none print:border-0 print:shadow-none"
        style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" } as React.CSSProperties}
      >
        {holiday && (
          <div
            aria-hidden="true"
            className="-mx-8 -mt-8 mb-7 h-2.5"
            style={{
              background:
                "repeating-linear-gradient(115deg, #d43a2f 0 14px, #ffffff 14px 28px)",
              borderBottom: "2px solid #2f6f3e",
            }}
          />
        )}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 pb-6">
          <div>
            {/* Brand lockup — the Vexora mark prints with the invoice; a santa
                hat rides the logo inside the holiday window (pure inline SVG,
                so it survives print rendering). */}
            <p className="flex items-center gap-2.5">
              <span className="relative inline-block" aria-hidden="true">
                {/* Print variant: dark tile + solid fills so the full V is
                    visible on white paper (gradients/filters drop in print) */}
                <LogoMark variant="print" className="size-8" />
                {holiday && (
                  <SantaHat className="absolute -top-3 left-3 size-5 rotate-[24deg]" />
                )}
              </span>
              <span className="font-display text-2xl font-bold uppercase tracking-[0.18em]">
                VE<span style={{ color: "#7c3aed" }}>X</span>ORA
              </span>
              {holiday && (
                <span
                  className="ml-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  style={{ background: "#d43a2f", color: "#ffffff" }}
                >
                  Holiday Drop
                </span>
              )}
            </p>
            <p className="mt-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.3em] text-neutral-500">
              Play · Upgrade · Dominate
            </p>
            <p className="mt-1 text-[12px] text-neutral-500">
              India-focused gaming commerce · preview build
            </p>
            <p className="mt-2 text-[11px] text-neutral-500">
              GSTIN: pending business registration
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-500">
              Tax invoice (pro-forma)
            </p>
            <p className="mt-1 font-mono text-sm font-semibold">{order.orderNumber}</p>
            <p className="mt-1 text-[12px] text-neutral-500">
              {new Date(order.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
        </header>

        <section className="grid gap-6 py-6 sm:grid-cols-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-500">
              Billed to
            </p>
            <p className="mt-2 text-[13px] font-semibold">{order.shipToName}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-neutral-600">
              {order.shipToLine1}
              {order.shipToLine2 ? `, ${order.shipToLine2}` : ""}
              <br />
              {order.shipToCity}, {order.shipToState} — {order.shipToPincode}
              <br />
              {order.shipToPhone}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-500">
              Payment
            </p>
            <p className="mt-2 text-[12px] text-neutral-600">
              {payment?.provider} ({payment?.mode})
              <br />
              <span className="font-mono">{payment?.providerOrderId}</span>
              {payment?.providerPaymentId && (
                <>
                  <br />
                  <span className="font-mono">{payment.providerPaymentId}</span>
                </>
              )}
              <br />
              {payment?.signatureVerified ? "Signature verified (HMAC-SHA256)" : "Unverified"}
            </p>
          </div>
        </section>

        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-y border-neutral-200 text-left">
              <th className="py-2 font-medium">Item</th>
              <th className="py-2 text-center font-medium">Qty</th>
              <th className="py-2 text-right font-medium">Unit</th>
              <th className="py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-neutral-100">
                <td className="py-2.5">
                  <span className="font-medium">
                    {item.nameSnapshot}
                    {item.variantNameSnapshot && (
                      <span className="font-normal text-fg-muted"> — {item.variantNameSnapshot}</span>
                    )}
                  </span>
                  {item.platformSnapshot && (
                    <span className="block text-[11px] text-neutral-500">
                      {item.platformSnapshot}
                      {item.isPreOrder ? " · pre-order" : ""}
                    </span>
                  )}
                </td>
                <td className="py-2.5 text-center font-mono">{item.qty}</td>
                <td className="py-2.5 text-right font-mono">
                  {formatINR(item.unitPricePaise / 100)}
                </td>
                <td className="py-2.5 text-right font-mono">
                  {formatINR((item.unitPricePaise * item.qty) / 100)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3} className="pt-3 text-right text-neutral-600">
                Subtotal
              </td>
              <td className="pt-3 text-right font-mono">{formatINR(order.subtotalPaise / 100)}</td>
            </tr>
            {order.bundleDiscountPaise > 0 && (
              <tr>
                <td colSpan={3} className="text-right text-neutral-600">
                  Bundle discount
                </td>
                <td className="text-right font-mono">
                  −{formatINR(order.bundleDiscountPaise / 100)}
                </td>
              </tr>
            )}
            {order.couponDiscountPaise > 0 && (
              <tr>
                <td colSpan={3} className="text-right text-neutral-600">
                  Coupon {order.couponCode}
                </td>
                <td className="text-right font-mono">
                  −{formatINR(order.couponDiscountPaise / 100)}
                </td>
              </tr>
            )}
            <tr>
              <td colSpan={3} className="text-right text-neutral-600">
                Shipping ({order.shippingMethod})
              </td>
              <td className="text-right font-mono">
                {order.shippingPaise === 0 ? "Free" : formatINR(order.shippingPaise / 100)}
              </td>
            </tr>
            <tr>
              <td colSpan={3} className="pt-2 text-right font-semibold">
                Total paid
              </td>
              <td className="pt-2 text-right font-mono font-semibold">
                {formatINR(order.totalPaise / 100)}
              </td>
            </tr>
          </tfoot>
        </table>

        <footer className="mt-8 border-t border-neutral-200 pt-4 text-[11px] leading-relaxed text-neutral-500">
          All amounts in INR. Prices are inclusive of displayed taxes; GST
          breakdown activates with the business tax registration. This invoice
          was generated by {site.name} — payments process through Razorpay with
          server-side signature verification.
          {holiday && (
            <span className="mt-2 block font-medium" style={{ color: "#2f6f3e" }}>
              ❄ Season's greetings from {site.name} — thank you for gaming with
              us this holiday season.
            </span>
          )}
        </footer>
      </article>
    </div>
  );
}
