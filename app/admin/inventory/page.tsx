import type { Metadata } from "next";

import { StockAdjustForm } from "@/components/admin/stock-adjust-form";
import { Skeleton } from "@/components/ui/skeleton";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { requirePermission } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db/prisma";

export const metadata: Metadata = {
  title: "Admin · Inventory",
  description: "Stock levels and movement ledger.",
};

const LOW_STOCK = 3;

export default function AdminInventoryPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <InventoryContent />
    </Suspense>
  );
}

async function InventoryContent() {
  await requirePermission("admin:access", "/admin/inventory");

  const [inventory, movements] = await Promise.all([
    prisma.inventory.findMany({
      include: { product: { select: { name: true, slug: true, active: true } } },
      orderBy: { quantity: "asc" },
      take: 100,
    }),
    prisma.stockMovement.findMany({
      orderBy: { createdAt: "desc" },
      take: 12,
      include: { product: { select: { name: true } } },
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <section className="overflow-x-auto rounded-lg border border-line bg-surface-1">
        <table className="w-full min-w-[640px] text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-fg-subtle">
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">On hand</th>
              <th className="px-4 py-3 font-medium">Adjust (movement recorded)</th>
            </tr>
          </thead>
          <tbody>
            {inventory.map((inv) => (
              <tr key={inv.id} className="border-b border-line/60 last:border-0">
                <td className="px-4 py-3">
                  <p className="font-medium text-fg">{inv.product.name}</p>
                  {!inv.product.active && <Badge tone="outline">draft</Badge>}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={inv.quantity === 0 ? "danger" : inv.quantity <= LOW_STOCK ? "warning" : "neutral"}>
                    {inv.quantity}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <StockAdjustForm productId={inv.productId} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-lg border border-line bg-surface-1 p-5">
        <h2 className="font-display text-base font-semibold text-fg">Recent movements</h2>
        <ul className="mt-3 flex flex-col gap-1.5 text-[13px]">
          {movements.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate text-fg-muted">
                {m.product.name}{" "}
                <span className="text-fg-subtle">
                  ·{" "}
                  {new Date(m.createdAt).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </span>
              <span className="flex items-center gap-2">
                <Badge tone={m.delta > 0 ? "success" : "neutral"}>{m.reason}</Badge>
                <span className="font-mono text-fg">{m.delta > 0 ? `+${m.delta}` : m.delta}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
