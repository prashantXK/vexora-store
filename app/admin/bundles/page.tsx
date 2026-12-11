import { PackageOpen, Power, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import {
  deleteBundleAction,
  toggleBundleAction,
} from "@/app/actions/admin";
import { BundleForm } from "@/components/admin/bundle-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePermission } from "@/lib/auth/rbac";
import { getAllBundles } from "@/lib/services/bundles";
import { getAllProducts } from "@/lib/services/catalog";

export const metadata: Metadata = {
  title: "Admin · Bundles",
  description: "Create and manage product bundles.",
};

interface PageProps {
  searchParams: Promise<{ edit?: string; saved?: string }>;
}

export default async function AdminBundlesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <BundlesContent searchParams={params} />
    </Suspense>
  );
}

async function BundlesContent({
  searchParams,
}: {
  searchParams: { edit?: string; saved?: string };
}) {
  await requirePermission("admin:access", "/admin/bundles");

  const [bundles, products] = await Promise.all([getAllBundles(), getAllProducts()]);
  const editing = searchParams.edit ? bundles.find((b) => b.id === searchParams.edit) : undefined;
  const options = products.map((p) => ({
    id: p.id,
    name: `${p.name} (${p.brand})`,
    priceRupees: p.price,
    stock: p.stock,
  }));

  return (
    <div className="flex flex-col gap-6">
      {searchParams.saved && (
        <p className="rounded-md border border-success/30 bg-success/10 px-3 py-2 text-[13px] text-success">
          Bundle saved — the storefront list re-reads it immediately.
        </p>
      )}

      <section className="rounded-lg border border-line bg-surface-1 p-5">
        <h2 className="font-display text-base font-semibold text-fg">
          {editing ? `Edit bundle — ${editing.name}` : "New bundle"}
        </h2>
        <p className="mt-1 text-[12px] leading-relaxed text-fg-subtle">
          A bundle prices its members as one: the discount percent applies to
          the sum of the members&apos; current selling prices, recomputed live —
          catalog price edits flow through automatically. Checkout re-validates
          the whole group server-side and refuses to pay if members changed.
        </p>
        <BundleForm
          products={options}
          key={editing?.id ?? "new"}
          initial={
            editing
              ? {
                  id: editing.id,
                  name: editing.name,
                  slug: editing.slug,
                  description: editing.description,
                  discountPct: editing.discountPct,
                  active: editing.active,
                  productIds: editing.items.map((i) => i.productId),
                }
              : undefined
          }
        />
        {editing && (
          <p className="mt-2 text-[12px] text-fg-subtle">
            Editing{" "}
            <span className="font-mono text-fg">{editing.slug}</span> —{" "}
            <a href="/admin/bundles" className="text-accent hover:underline">
              cancel to create a new bundle instead
            </a>
          </p>
        )}
      </section>

      <section className="overflow-x-auto rounded-lg border border-line bg-surface-1">
        <table className="w-full min-w-[720px] text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-fg-subtle">
              <th className="px-4 py-3 font-medium">Bundle</th>
              <th className="px-4 py-3 font-medium">Members</th>
              <th className="px-4 py-3 font-medium">Math</th>
              <th className="px-4 py-3 font-medium">State</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {bundles.map((b) => (
              <tr key={b.id} className="border-b border-line/60 last:border-0">
                <td className="px-4 py-3">
                  <p className="font-medium text-fg">{b.name}</p>
                  <p className="font-mono text-[11px] text-fg-subtle">{b.slug}</p>
                </td>
                <td className="px-4 py-3 text-fg-muted">
                  {b.items.map((i) => i.name).join(", ")}
                </td>
                <td className="px-4 py-3 text-fg-muted">
                  <span className="line-through text-fg-subtle">
                    ₹{(b.listPaise / 100).toLocaleString("en-IN")}
                  </span>{" "}
                  → ₹{(b.pricePaise / 100).toLocaleString("en-IN")}{" "}
                  <span className="text-success">(−{b.discountPct}%)</span>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={b.active ? "success" : "outline"}>{b.active ? "Live" : "Off"}</Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    <Button variant="ghost" size="sm" asChild>
                      <a href={`/admin/bundles?edit=${b.id}`}>Edit</a>
                    </Button>
                    <form action={toggleBundleAction}>
                      <input type="hidden" name="id" value={b.id} />
                      <Button type="submit" variant="ghost" size="sm">
                        <Power className="size-3.5" aria-hidden="true" />
                        {b.active ? "Pause" : "Resume"}
                      </Button>
                    </form>
                    <form action={deleteBundleAction}>
                      <input type="hidden" name="id" value={b.id} />
                      <Button type="submit" variant="ghost" size="sm" className="text-danger">
                        <Trash2 className="size-3.5" aria-hidden="true" /> Delete
                      </Button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {bundles.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-fg-muted">
                  <PackageOpen className="mx-auto mb-2 size-6 text-fg-subtle" aria-hidden="true" />
                  No bundles yet — assemble one above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
