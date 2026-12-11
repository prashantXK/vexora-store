import { AlertTriangle, ArrowUpRight, PackageCheck, ReceiptText, Wallet } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePermission } from "@/lib/auth/rbac";
import { formatINR } from "@/lib/format/currency";
import { prisma } from "@/lib/db/prisma";

const LOW_STOCK = 3;

export default function AdminDashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<Skeleton className="h-40 rounded-lg" />}>
        <Kpis />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-72 rounded-lg" />}>
        <RecentOrders />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-40 rounded-lg" />}>
        <LowStock />
      </Suspense>
    </div>
  );
}

async function Kpis() {
  await requirePermission("admin:access", "/admin");

  const [paidAgg, pendingOrders, unitsAgg, lowStock] = await Promise.all([
    prisma.order.aggregate({ where: { status: { in: ["PAID", "SHIPPED", "DELIVERED"] } }, _sum: { totalPaise: true }, _count: true }),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.orderItem.aggregate({ where: { order: { status: { in: ["PAID", "SHIPPED", "DELIVERED"] } } }, _sum: { qty: true } }),
    prisma.inventory.count({ where: { quantity: { lte: LOW_STOCK } } }),
  ]);

  const cards = [
    {
      label: "Confirmed revenue",
      value: formatINR((paidAgg._sum.totalPaise ?? 0) / 100),
      icon: Wallet,
      note: `${paidAgg._count} paid order${paidAgg._count === 1 ? "" : "s"}`,
    },
    {
      label: "Units sold",
      value: String(unitsAgg._sum.qty ?? 0),
      icon: PackageCheck,
      note: "across paid orders",
    },
    {
      label: "Pending payment",
      value: String(pendingOrders),
      icon: ReceiptText,
      note: "created, not yet verified",
    },
    {
      label: "Low stock",
      value: String(lowStock),
      icon: AlertTriangle,
      note: `≤ ${LOW_STOCK} units on hand`,
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="rounded-lg border border-line bg-surface-1 p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] uppercase tracking-[0.14em] text-fg-subtle">{c.label}</p>
            <c.icon className="size-4 text-fg-subtle" aria-hidden="true" />
          </div>
          <p className="text-price mt-2 text-2xl font-semibold text-fg">{c.value}</p>
          <p className="mt-1 text-[11px] text-fg-subtle">{c.note}</p>
        </div>
      ))}
    </div>
  );
}

async function RecentOrders() {
  await requirePermission("admin:access", "/admin");

  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 8,
    include: { payment: true, items: true },
  });

  return (
    <section className="rounded-lg border border-line bg-surface-1 p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-semibold text-fg">Recent orders</h2>
        <Link href="/admin/orders" className="flex items-center gap-1 text-[12px] font-medium text-accent hover:underline">
          All orders <ArrowUpRight className="size-3" aria-hidden="true" />
        </Link>
      </div>
      {orders.length === 0 ? (
        <p className="mt-4 text-[13px] text-fg-muted">No orders yet — they appear here once checkout runs.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-fg-subtle">
                <th className="py-2 font-medium">Order</th>
                <th className="py-2 font-medium">Items</th>
                <th className="py-2 font-medium">Payment</th>
                <th className="py-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-line/60 last:border-0">
                  <td className="py-2.5">
                    <Link href={`/admin/orders/${o.id}`} className="font-mono text-[12px] font-semibold text-accent hover:underline">
                      {o.orderNumber}
                    </Link>
                    <span className="ml-2 text-[11px] text-fg-subtle">
                      {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </span>
                  </td>
                  <td className="py-2.5 text-fg-muted">{o.items.length}</td>
                  <td className="py-2.5">
                    <Badge tone={o.status === "PAID" ? "accent" : o.status === "PENDING" ? "neutral" : "outline"}>
                      {o.payment?.status ?? o.status}
                    </Badge>
                  </td>
                  <td className="text-price py-2.5 text-right">{formatINR(o.totalPaise / 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

async function LowStock() {
  await requirePermission("admin:access", "/admin");

  const rows = await prisma.inventory.findMany({
    where: { quantity: { lte: LOW_STOCK } },
    include: { product: { select: { name: true, slug: true } } },
    orderBy: { quantity: "asc" },
    take: 8,
  });

  return (
    <section className="rounded-lg border border-line bg-surface-1 p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-semibold text-fg">Low stock</h2>
        <Link href="/admin/inventory" className="flex items-center gap-1 text-[12px] font-medium text-accent hover:underline">
          Adjust inventory <ArrowUpRight className="size-3" aria-hidden="true" />
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="mt-4 text-[13px] text-fg-muted">Everything is well stocked.</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {rows.map((inv) => (
            <li key={inv.id} className="flex items-center justify-between text-[13px]">
              <Link href={`/admin/products?search=${encodeURIComponent(inv.product.slug)}`} className="truncate text-fg-muted hover:text-accent">
                {inv.product.name}
              </Link>
              <Badge tone={inv.quantity === 0 ? "danger" : "warning"}>{inv.quantity} left</Badge>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
