import { PackageOpen } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth/rbac";
import { formatINR } from "@/lib/format/currency";
import { getUserOrders } from "@/lib/services/orders";

export const metadata: Metadata = {
  title: "Your orders",
  description: "Order history with payment and shipping status.",
};

const STATUS_TONE: Record<string, "accent" | "success" | "neutral"> = {
  PENDING: "neutral",
  PAID: "accent",
  SHIPPED: "accent",
  DELIVERED: "success",
  CANCELLED: "neutral",
};

export default function OrdersPage() {
  return (
    <div className="container-v py-10 sm:py-14">
      {/* Static shell */}
      <header className="max-w-2xl">
        <p className="text-eyebrow">Account</p>
        <h1 className="text-display mt-2 text-4xl sm:text-5xl">Your orders</h1>
      </header>
      <Suspense fallback={<div className="mt-8 h-48 animate-pulse rounded-lg bg-surface-2" />}>
        <OrdersContent />
      </Suspense>
    </div>
  );
}

async function OrdersContent() {
  const user = await requireUser("/orders");
  const orders = await getUserOrders(user.id);

  if (orders.length === 0) {
    return (
      <div className="mt-8 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line bg-surface-1 px-6 py-16 text-center">
        <PackageOpen className="size-8 text-fg-subtle" aria-hidden="true" />
        <p className="font-display text-lg font-semibold text-fg">No orders yet</p>
        <p className="max-w-sm text-[13px] text-fg-muted">
          Orders appear here the moment a payment signature verifies.
        </p>
        <Link href="/c/all" className="mt-2 text-sm font-medium text-accent hover:underline">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-3">
      {orders.map((order) => (
        <Link
          key={order.id}
          href={`/orders/${order.id}`}
          className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-line bg-surface-1 p-4 transition-colors hover:border-line-strong"
        >
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[13px] font-semibold text-fg">{order.orderNumber}</p>
            <p className="mt-0.5 text-[12px] text-fg-subtle">
              {new Date(order.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}{" "}
              · {order.items.length} item{order.items.length === 1 ? "" : "s"} · {order.shippingMethod}
            </p>
          </div>
          <Badge tone={STATUS_TONE[order.status] ?? "neutral"}>{order.status}</Badge>
          <span className="text-price text-base text-fg">
            {formatINR(order.totalPaise / 100)}
          </span>
        </Link>
      ))}
    </div>
  );
}
