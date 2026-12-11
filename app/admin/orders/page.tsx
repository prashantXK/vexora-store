import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";

import { Badge } from "@/components/ui/badge";
import { requirePermission } from "@/lib/auth/rbac";
import { formatINR } from "@/lib/format/currency";
import { prisma } from "@/lib/db/prisma";

export const metadata: Metadata = {
  title: "Admin · Orders",
  description: "All store orders.",
};

const FILTERS = ["ALL", "PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export default function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <OrdersContent searchParams={searchParams} />
    </Suspense>
  );
}

async function OrdersContent({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePermission("admin:access", "/admin/orders");
  const { status = "ALL" } = await searchParams;
  const active = FILTERS.includes(status as (typeof FILTERS)[number]) ? status : "ALL";

  const orders = await prisma.order.findMany({
    where: active === "ALL" ? undefined : { status: active },
    orderBy: { createdAt: "desc" },
    include: {
      items: true,
      payment: { select: { status: true, mode: true } },
      user: { select: { email: true } },
    },
    take: 100,
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={`/admin/orders?status=${f}`}
            className={`rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
              active === f
                ? "border-accent bg-accent-soft text-accent"
                : "border-line text-fg-muted hover:border-line-strong hover:text-fg"
            }`}
          >
            {f}
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-line bg-surface-1">
        <table className="w-full min-w-[760px] text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-fg-subtle">
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Items</th>
              <th className="px-4 py-3 font-medium">Payment</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-line/60 last:border-0">
                <td className="px-4 py-3">
                  <Link href={`/admin/orders/${o.id}`} className="font-mono text-[12px] font-semibold text-accent hover:underline">
                    {o.orderNumber}
                  </Link>
                  <span className="block text-[11px] text-fg-subtle">
                    {new Date(o.createdAt).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </td>
                <td className="px-4 py-3 text-fg-muted">{o.user.email}</td>
                <td className="px-4 py-3 text-fg-muted">{o.items.length}</td>
                <td className="px-4 py-3">
                  <Badge tone={o.payment?.status === "PAID" ? "accent" : o.payment?.status === "REFUND_PENDING" ? "warning" : "neutral"}>
                    {o.payment?.status ?? "—"}
                  </Badge>
                  {o.payment?.mode === "SANDBOX" && (
                    <span className="ml-1.5 font-mono text-[10px] text-fg-subtle">SBX</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={o.status === "PAID" || o.status === "SHIPPED" ? "accent" : o.status === "DELIVERED" ? "success" : "outline"}>
                    {o.status}
                  </Badge>
                </td>
                <td className="text-price px-4 py-3 text-right">{formatINR(o.totalPaise / 100)}</td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-fg-muted">
                  No {active !== "ALL" ? active : ""} orders.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
