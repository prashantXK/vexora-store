import { CheckCircle2, FileText, Info, Truck, Undo2, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { cancelReturnAction } from "@/app/actions/returns";
import { ReturnRequestForm } from "@/components/order/return-request-form";
import { requireUser } from "@/lib/auth/rbac";
import { formatINR } from "@/lib/format/currency";
import { getOrderDetail } from "@/lib/services/orders";
import { getReturnForOrder, withinReturnWindow, RETURN_WINDOW_DAYS } from "@/lib/services/returns";

export const metadata: Metadata = {
  title: "Order details",
  description: "Payment, shipping and items for this order.",
};

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ paid?: string }>;
}

const TIMELINE = ["PENDING", "PAID", "SHIPPED", "DELIVERED"] as const;

export default function OrderDetailPage({ params, searchParams }: PageProps) {
  return (
    <div className="container-v py-10 sm:py-14">
      {/* Static shell */}
      <header className="max-w-2xl">
        <p className="text-eyebrow">Account</p>
        <h1 className="text-display mt-2 text-4xl sm:text-5xl">Order details</h1>
      </header>
      <Suspense fallback={<Skeleton className="mt-8 h-96 rounded-lg" />}>
        <OrderContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function OrderContent({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { paid } = await searchParams;
  const user = await requireUser(`/orders/${id}`);
  const order = await getOrderDetail(user.id, id);
  if (!order) notFound();
  const returnRequest = await getReturnForOrder(order.id);
  const returnEligible =
    order.status === "DELIVERED" && !returnRequest && withinReturnWindow(order.createdAt);

  const stepIndex = TIMELINE.indexOf(order.status as (typeof TIMELINE)[number]);
  const payment = order.payment;

  return (
    <>
      {paid === "1" && (
        <p className="mt-6 flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-3.5 py-2.5 text-[13px] text-success">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          Payment signature verified — order confirmed.
        </p>
      )}

      <div className="mt-8 grid gap-4 lg:grid-cols-5">
        <div className="flex flex-col gap-4 lg:col-span-3">
          {/* Header block */}
          <section className="rounded-lg border border-line bg-surface-1 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[15px] font-semibold text-fg">{order.orderNumber}</p>
                <p className="mt-0.5 text-[12px] text-fg-subtle">
                  Placed{" "}
                  {new Date(order.createdAt).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <Badge tone={order.status === "PAID" ? "accent" : order.status === "DELIVERED" ? "success" : "neutral"}>
                {order.status}
              </Badge>
            </div>

            {/* Timeline */}
            <ol className="mt-5 flex items-center">
              {TIMELINE.map((step, i) => (
                <li key={step} className="flex flex-1 items-center last:flex-none">
                  <div className="flex flex-col items-center gap-1.5">
                    <span
                      className={`inline-flex size-6 items-center justify-center rounded-full border font-mono text-[10px] ${
                        i <= stepIndex
                          ? "border-accent bg-accent/15 text-accent"
                          : "border-line text-fg-subtle"
                      }`}
                    >
                      {i < stepIndex ? "✓" : i + 1}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.1em] text-fg-subtle">
                      {step}
                    </span>
                  </div>
                  {i < TIMELINE.length - 1 && (
                    <span
                      className={`mx-2 mb-5 h-px flex-1 ${i < stepIndex ? "bg-accent/50" : "bg-line"}`}
                      aria-hidden="true"
                    />
                  )}
                </li>
              ))}
            </ol>
          </section>

          {/* Items */}
          <section className="rounded-lg border border-line bg-surface-1 p-5">
            <h2 className="font-display text-base font-semibold text-fg">Items</h2>
            <ul className="mt-4 flex flex-col gap-3">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageSnapshot ?? "/file.svg"}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-md border border-line object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-fg">{item.nameSnapshot}</p>
                    <p className="text-[11px] text-fg-subtle">
                      {item.platformSnapshot ? `${item.platformSnapshot} · ` : ""}
                      {item.variantNameSnapshot ? `${item.variantNameSnapshot} · ` : ""}Qty {item.qty}
                      {item.isPreOrder ? " · pre-order" : ""}
                    </p>
                  </div>
                  <span className="text-price text-sm text-fg">
                    {formatINR((item.unitPricePaise * item.qty) / 100)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 border-t border-line pt-4 text-[13px]">
              <div className="flex justify-between py-1">
                <dt className="text-fg-muted">Subtotal</dt>
                <dd className="text-price">{formatINR(order.subtotalPaise / 100)}</dd>
              </div>
              {order.bundleDiscountPaise > 0 && (
                <div className="flex justify-between py-1">
                  <dt className="text-fg-muted">Bundle discount</dt>
                  <dd className="text-price text-success">
                    −{formatINR(order.bundleDiscountPaise / 100)}
                  </dd>
                </div>
              )}
              {order.couponDiscountPaise > 0 && (
                <div className="flex justify-between py-1">
                  <dt className="text-fg-muted">Coupon {order.couponCode}</dt>
                  <dd className="text-price text-success">
                    −{formatINR(order.couponDiscountPaise / 100)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between py-1">
                <dt className="text-fg-muted">Shipping ({order.shippingMethod})</dt>
                <dd className="text-price">
                  {order.shippingPaise === 0 ? "Free" : formatINR(order.shippingPaise / 100)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-line py-2 font-semibold">
                <dt className="text-fg">Total</dt>
                <dd className="text-price text-base">{formatINR(order.totalPaise / 100)}</dd>
              </div>
            </dl>
          </section>

          {/* Returns (Phase 9) */}
          {returnRequest && (
            <section className="rounded-lg border border-line bg-surface-1 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-semibold text-fg">
                  Return of {order.orderNumber}
                </h2>
                <Badge
                  tone={
                    returnRequest.status === "REFUNDED"
                      ? "success"
                      : returnRequest.status === "REJECTED" || returnRequest.status === "CANCELLED"
                        ? "outline"
                        : "accent"
                  }
                >
                  {returnRequest.status}
                </Badge>
              </div>
              <dl className="mt-3 grid gap-1.5 text-[13px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-fg-subtle">Reason</dt>
                  <dd className="text-fg-muted">{returnRequest.reason.replace(/_/g, " ")}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-fg-subtle">Requested</dt>
                  <dd className="text-fg-muted">
                    {new Date(returnRequest.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </dd>
                </div>
              </dl>
              <ul className="mt-3 flex flex-col gap-1.5 text-[13px]">
                {returnRequest.items.map((ri) => (
                  <li key={ri.id} className="flex justify-between gap-3 rounded-md bg-surface-2 px-3 py-2">
                    <span className="truncate text-fg">{ri.orderItem.nameSnapshot}</span>
                    <span className="font-mono text-[12px] text-fg-muted">× {ri.qty}</span>
                  </li>
                ))}
              </ul>
              {returnRequest.detail && (
                <p className="mt-3 rounded-md bg-surface-2 px-3 py-2 text-[12px] leading-relaxed text-fg-muted">
                  “{returnRequest.detail}”
                </p>
              )}
              {returnRequest.adminNote && (
                <p className="mt-3 flex items-start gap-2 rounded-md border border-line px-3 py-2 text-[12px] leading-relaxed text-fg-muted">
                  <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Store team: {returnRequest.adminNote}
                  </span>
                </p>
              )}
              {returnRequest.refunds.map((r) => (
                <p
                  key={r.id}
                  className="mt-3 flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-3 py-2 text-[12px] text-success"
                >
                  <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                  Refund {formatINR(r.amountPaise / 100)} recorded ({r.provider}, {r.status.replace(/_/g, " ").toLowerCase()})
                </p>
              ))}
              {returnRequest.status === "REQUESTED" && (
                <form action={cancelReturnAction} className="mt-3">
                  <input type="hidden" name="returnId" value={returnRequest.id} />
                  <input type="hidden" name="orderId" value={order.id} />
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 text-[12px] font-medium text-fg-subtle transition-colors hover:text-danger"
                  >
                    <XCircle className="size-3.5" aria-hidden="true" /> Cancel this return request
                  </button>
                </form>
              )}
            </section>
          )}
          {returnEligible && (
            <section className="rounded-lg border border-line bg-surface-1 p-5">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-fg">
                <Undo2 className="size-4 text-accent" aria-hidden="true" /> Return this order
              </h2>
              <p className="mt-1 text-[12px] leading-relaxed text-fg-subtle">
                Delivered orders can be returned within {RETURN_WINDOW_DAYS} days of placement.
                Approvals restock the shelf; refunds are recorded against the original payment.
              </p>
              <div className="mt-4">
                <ReturnRequestForm
                  orderId={order.id}
                  orderNumber={order.orderNumber}
                  items={order.items.map((i) => ({
                    id: i.id,
                    name: i.nameSnapshot,
                    variantName: i.variantNameSnapshot,
                    qty: i.qty,
                    unitPricePaise: i.unitPricePaise,
                  }))}
                />
              </div>
            </section>
          )}

          {/* Payment */}
          {payment && (
            <section className="rounded-lg border border-line bg-surface-1 p-5">
              <h2 className="font-display text-base font-semibold text-fg">Payment</h2>
              <dl className="mt-3 grid gap-2 text-[13px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-fg-subtle">Provider</dt>
                  <dd className="text-fg-muted">
                    {payment.provider}{" "}
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em]">
                      ({payment.mode})
                    </span>
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-fg-subtle">Provider order</dt>
                  <dd className="truncate font-mono text-[12px] text-fg-muted">{payment.providerOrderId}</dd>
                </div>
                {payment.providerPaymentId && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-fg-subtle">Payment id</dt>
                    <dd className="truncate font-mono text-[12px] text-fg-muted">{payment.providerPaymentId}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <dt className="text-fg-subtle">Signature verified</dt>
                  <dd className={payment.signatureVerified ? "text-success" : "text-fg-muted"}>
                    {payment.signatureVerified ? "Yes (HMAC-SHA256)" : "No"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-fg-subtle">Status</dt>
                  <dd className="text-fg-muted">{payment.status}</dd>
                </div>
              </dl>
              {payment.mode === "SANDBOX" && (
                <p className="mt-3 flex items-start gap-2 rounded-md bg-surface-2 px-3 py-2 text-[11px] leading-relaxed text-fg-subtle">
                  <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  Sandbox payment — the simulated gateway response passed the same
                  HMAC verification used with live Razorpay keys. No money moved.
                </p>
              )}
            </section>
          )}
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <section className="rounded-lg border border-line bg-surface-1 p-5">
            <h2 className="font-display text-base font-semibold text-fg">Shipping to</h2>
            <address className="mt-3 text-[13px] not-italic leading-relaxed text-fg-muted">
              <span className="font-medium text-fg">{order.shipToName}</span>
              <br />
              {order.shipToLine1}
              {order.shipToLine2 ? `, ${order.shipToLine2}` : ""}
              <br />
              {order.shipToCity}, {order.shipToState} — {order.shipToPincode}
              <br />
              {order.shipToPhone}
            </address>
            {order.etaText && (
              <p className="mt-3 flex items-center gap-2 text-[12px] text-fg-subtle">
                <Truck className="size-3.5" aria-hidden="true" /> {order.etaText}
              </p>
            )}
          </section>

          <section className="rounded-lg border border-line bg-surface-1 p-5">
            <h2 className="font-display text-base font-semibold text-fg">Shipment</h2>
            {order.shipment ? (
              <div className="mt-3 text-[13px]">
                <p className="text-fg-muted">
                  Provider: <span className="font-mono text-[12px]">{order.shipment.provider}</span>
                </p>
                <p className="mt-1 text-fg-muted">Status: {order.shipment.status.replace(/_/g, " ")}</p>
                <p className="mt-3 text-[11px] leading-relaxed text-fg-subtle">
                  Shiprocket stub — label generation and AWB tracking activate when
                  API credentials are configured (Phase 8 hardening / deployment).
                </p>
              </div>
            ) : (
              <p className="mt-3 text-[13px] text-fg-muted">Awaiting payment.</p>
            )}
          </section>

          <Link
            href={`/orders/${order.id}/invoice`}
            className="flex items-center justify-center gap-2 rounded-lg border border-line bg-surface-1 px-4 py-3 text-[13px] font-medium text-fg-muted transition-colors hover:border-accent hover:text-accent"
          >
            <FileText className="size-4" aria-hidden="true" /> View invoice
          </Link>
          <Link href="/orders" className="text-center text-[13px] font-medium text-accent hover:underline">
            All orders
          </Link>
        </div>
      </div>
    </>
  );
}
