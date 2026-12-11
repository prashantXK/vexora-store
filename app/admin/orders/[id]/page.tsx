import { Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";

import { transitionOrderAction, updateShipmentAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/rbac";
import { formatINR } from "@/lib/format/currency";
import { prisma } from "@/lib/db/prisma";

export const metadata: Metadata = {
  title: "Admin · Order detail",
  description: "Manage a single order.",
};

export default function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <OrderContent params={params} />
    </Suspense>
  );
}

async function OrderContent({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("admin:access", "/admin/orders");
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      payment: true,
      shipment: true,
      user: { select: { email: true, profile: { select: { name: true } } } },
    },
  });
  if (!order) notFound();

  const nextActions = order.status === "PAID" ? ["SHIPPED", "CANCELLED"] : order.status === "PENDING" ? ["CANCELLED"] : order.status === "SHIPPED" ? ["DELIVERED"] : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[13px] text-fg-muted">
            <Link href="/admin/orders" className="text-accent hover:underline">
              Orders
            </Link>{" "}
            / {order.orderNumber}
          </p>
          <h2 className="text-display mt-1 flex items-center gap-3 text-2xl">
            <span className="font-mono">{order.orderNumber}</span>
            <Badge tone={order.status === "PAID" || order.status === "SHIPPED" ? "accent" : order.status === "DELIVERED" ? "success" : "outline"}>
              {order.status}
            </Badge>
          </h2>
        </div>
        <Link href={`/orders/${order.id}`} className="text-[12px] font-medium text-accent hover:underline">
          Customer view ↗
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Items + totals */}
        <section className="rounded-lg border border-line bg-surface-1 p-5">
          <h3 className="font-display text-base font-semibold text-fg">Items</h3>
          <ul className="mt-3 flex flex-col gap-2 text-[13px]">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate text-fg-muted">
                  {i.nameSnapshot} <span className="text-fg-subtle">×{i.qty}</span>
                  {i.isPreOrder && <span className="ml-1 text-accent">PO</span>}
                </span>
                <span className="text-price">{formatINR((i.unitPricePaise * i.qty) / 100)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 border-t border-line pt-3 text-[13px]">
            <div className="flex justify-between py-1">
              <dt className="text-fg-subtle">Shipping ({order.shippingMethod})</dt>
              <dd className="text-price">{order.shippingPaise === 0 ? "Free" : formatINR(order.shippingPaise / 100)}</dd>
            </div>
            <div className="flex justify-between py-1 font-semibold">
              <dt>Total</dt>
              <dd className="text-price">{formatINR(order.totalPaise / 100)}</dd>
            </div>
          </dl>
        </section>

        {/* Customer + payment + shipment */}
        <div className="flex flex-col gap-4">
          <section className="rounded-lg border border-line bg-surface-1 p-5 text-[13px]">
            <h3 className="font-display text-base font-semibold text-fg">Customer</h3>
            <p className="mt-2 text-fg-muted">
              {order.user.profile?.name || order.user.email} · {order.user.email}
            </p>
            <p className="mt-1 text-fg-muted">
              {order.shipToName}, {order.shipToLine1}, {order.shipToCity}, {order.shipToState} —{" "}
              <span className="font-mono">{order.shipToPincode}</span>
            </p>
          </section>

          {order.payment && (
            <section className="rounded-lg border border-line bg-surface-1 p-5 text-[13px]">
              <h3 className="font-display text-base font-semibold text-fg">Payment</h3>
              <p className="mt-2 text-fg-muted">
                {order.payment.provider} ({order.payment.mode}) · {order.payment.status}
                {order.payment.signatureVerified && <span className="ml-2 text-success">signature ✓</span>}
              </p>
              <p className="mt-1 truncate font-mono text-[11px] text-fg-subtle">
                {order.payment.providerOrderId}
                {order.payment.providerPaymentId ? ` · ${order.payment.providerPaymentId}` : ""}
              </p>
              {order.payment.status === "REFUND_PENDING" && (
                <p className="mt-2 rounded-md bg-surface-2 px-3 py-2 text-[11px] text-fg-subtle">
                  Refund stub — the Razorpay refunds API call lands with live credentials.
                </p>
              )}
            </section>
          )}

          {order.shipment && (
            <section className="rounded-lg border border-line bg-surface-1 p-5">
              <h3 className="font-display text-base font-semibold text-fg">Shipment</h3>
              <p className="mt-2 text-[13px] text-fg-muted">
                <span className="font-mono">{order.shipment.provider}</span> · {order.shipment.status.replace(/_/g, " ")}
                {order.shipment.awb && (
                  <>
                    {" · AWB "}
                    <span className="font-mono">{order.shipment.awb}</span>
                  </>
                )}
              </p>
              {order.shipment.provider === "SHIPROCKET_STUB" && (
                <p className="mt-2 text-[11px] text-fg-subtle">
                  Shiprocket stand-in — AWB updates are recorded locally; live label generation lands with API credentials.
                </p>
              )}
              {order.status === "PAID" && (
                <form action={updateShipmentAction} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="orderId" value={order.id} />
                  <label className="flex flex-col gap-1 text-[12px] text-fg-muted">
                    AWB
                    <Input name="awb" placeholder="tracking number" className="h-9 w-44" />
                  </label>
                  <label className="flex flex-col gap-1 text-[12px] text-fg-muted">
                    Status
                    <select
                      name="status"
                      className="h-9 rounded-md border border-line bg-surface-1 px-2 text-[13px] text-fg focus:border-accent focus:outline-none"
                    >
                      <option value="LABEL_CREATED">LABEL_CREATED</option>
                      <option value="IN_TRANSIT">IN_TRANSIT</option>
                    </select>
                  </label>
                  <Button type="submit" variant="secondary" size="sm">
                    <Truck className="size-3.5" aria-hidden="true" /> Update
                  </Button>
                </form>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Transitions */}
      {nextActions.length > 0 && (
        <section className="rounded-lg border border-line bg-surface-1 p-5">
          <h3 className="font-display text-base font-semibold text-fg">Actions</h3>
          <div className="mt-3 flex flex-wrap gap-3">
            {nextActions.map((to) => (
              <form key={to} action={transitionOrderAction} className="flex items-end gap-2">
                <input type="hidden" name="orderId" value={order.id} />
                <input type="hidden" name="to" value={to} />
                {to === "SHIPPED" && (
                  <label className="flex flex-col gap-1 text-[12px] text-fg-muted">
                    AWB (optional)
                    <Input name="awb" placeholder="tracking number" className="h-9 w-44" />
                  </label>
                )}
                <Button
                  type="submit"
                  variant={to === "CANCELLED" ? "outline" : "primary"}
                  size="sm"
                  className={to === "CANCELLED" ? "text-danger" : ""}
                >
                  Mark {to}
                </Button>
              </form>
            ))}
          </div>
          {order.status === "PAID" && (
            <p className="mt-3 text-[11px] text-fg-subtle">
              Cancelling a paid order restocks every item (movement ledger kept) and flags the payment REFUND_PENDING.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
