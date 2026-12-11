import { Pencil, Plus, Power } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { toggleProductActiveAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePermission } from "@/lib/auth/rbac";
import { formatINR } from "@/lib/format/currency";
import { prisma } from "@/lib/db/prisma";

export const metadata: Metadata = {
  title: "Admin · Products",
  description: "Manage the catalog.",
};

export default function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; saved?: string; alerts?: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <ProductsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ProductsContent({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; saved?: string; alerts?: string }>;
}) {
  await requirePermission("admin:access", "/admin/products");
  const { search = "", saved, alerts } = await searchParams;

  const products = await prisma.product.findMany({
    where: search ? { OR: [{ name: { contains: search } }, { slug: { contains: search } }] } : undefined,
    orderBy: { updatedAt: "desc" },
    include: {
      brand: { select: { name: true } },
      inventory: { select: { quantity: true } },
      preOrder: { select: { status: true } },
      images: { where: { role: "primary" }, take: 1 },
    },
    take: 100,
  });

  return (
    <div className="flex flex-col gap-4">
      {saved && (
        <p className="rounded-md border border-success/30 bg-success/10 px-3 py-2 text-[13px] text-success">
          Product saved and the catalog cache was refreshed.
          {alerts && Number(alerts) > 0 && (
            <span className="ml-1 font-medium">
              {alerts} price-drop alert{Number(alerts) === 1 ? "" : "s"} notified in-app.
            </span>
          )}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <form className="flex min-w-[220px] flex-1 gap-2" action="/admin/products">
          <input
            type="search"
            name="search"
            defaultValue={search}
            placeholder="Search name or slug…"
            className="h-10 w-full rounded-md border border-line bg-surface-1 px-3 text-[13px] text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none"
          />
          <Button type="submit" variant="secondary" size="sm">
            Search
          </Button>
        </form>
        <Button asChild>
          <Link href="/admin/products/new">
            <Plus className="size-4" aria-hidden="true" /> New product
          </Link>
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-line bg-surface-1">
        <table className="w-full min-w-[720px] text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-fg-subtle">
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const stock = p.inventory?.quantity ?? 0;
              return (
                <tr key={p.id} className="border-b border-line/60 last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.images[0] && (
                        <Image src={p.images[0].url} alt="" width={36} height={36} className="size-9 rounded-md border border-line object-cover" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-medium text-fg">{p.name}</p>
                        <p className="truncate text-[11px] text-fg-subtle">
                          {p.brand.name} · /{p.slug}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="text-price px-4 py-3">{formatINR(p.pricePaise / 100)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={stock === 0 ? "danger" : stock <= 3 ? "warning" : "neutral"}>{stock}</Badge>
                    {p.preOrder && (
                      <Badge tone="outline" className="ml-1.5">
                        PO·{p.preOrder.status}
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={p.active ? "success" : "outline"}>{p.active ? "Active" : "Draft"}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <form action={toggleProductActiveAction}>
                        <input type="hidden" name="id" value={p.id} />
                        <Button type="submit" variant="ghost" size="sm" aria-label={p.active ? "Set draft" : "Activate"}>
                          <Power className="size-3.5" aria-hidden="true" />
                          {p.active ? "Draft" : "Activate"}
                        </Button>
                      </form>
                      <Button asChild variant="secondary" size="sm">
                        <Link href={`/admin/products/${p.id}`}>
                          <Pencil className="size-3.5" aria-hidden="true" /> Edit
                        </Link>
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {products.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-fg-muted">
                  No products match “{search}”.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
