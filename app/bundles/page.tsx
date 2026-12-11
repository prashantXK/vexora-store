import { Boxes, Layers } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Price } from "@/components/product/price";
import { Skeleton } from "@/components/ui/skeleton";
import { getActiveBundles } from "@/lib/services/bundles";

export const metadata: Metadata = {
  title: "Bundles",
  description: "Curated Vexora bundles — member products priced below their sum.",
  alternates: { canonical: "/bundles" },
};

export default function BundlesPage() {
  return (
    <div className="container-v py-10 sm:py-14">
      <p className="text-eyebrow">Bundles</p>
      <h1 className="text-display mt-1 text-3xl sm:text-4xl">Buy the setup, not the parts</h1>
      <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-fg-muted">
        Operator-curated product groups with a single bundle discount. Every
        rupee of the math is re-derived from the database at checkout — the
        bundle price you see is the price you pay.
      </p>
      <Suspense fallback={<Skeleton className="mt-8 h-64 w-full" />}>
        <BundleList />
      </Suspense>
    </div>
  );
}

async function BundleList() {
  const bundles = await getActiveBundles();

  if (bundles.length === 0) {
    return (
      <div className="mt-8 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line bg-surface-1 px-6 py-16 text-center">
        <Boxes className="size-8 text-fg-subtle" aria-hidden="true" />
        <p className="font-display text-lg font-semibold text-fg">No bundles right now</p>
        <p className="max-w-sm text-[13px] leading-relaxed text-fg-muted">
          Bundles are assembled by the store team — this page fills in as soon
          as one goes live. Nothing here is pre-seeded filler.
        </p>
        <Link href="/c/all" className="mt-1 text-sm font-medium text-accent hover:underline">
          Browse the catalog instead
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 grid gap-4 md:grid-cols-2">
      {bundles.map((b) => (
        <Link
          key={b.id}
          href={`/bundles/${b.slug}`}
          className="rgb-edge group rounded-lg border border-line bg-surface-1 p-5 transition-colors hover:border-line-strong"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-fg group-hover:text-accent">
                {b.name}
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-[12px] text-fg-subtle">
                <Layers className="size-3.5" aria-hidden="true" />
                {b.items.length} products · {b.discountPct}% off the sum
              </p>
            </div>
            <span className="rounded-full border border-accent/40 bg-accent/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-accent">
              Save {Math.round(b.savingsPaise / 100).toLocaleString("en-IN")}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {b.items.slice(0, 4).map((item) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={item.productId}
                src={item.image ?? "/file.svg"}
                alt={item.name}
                className="size-16 rounded-md border border-line object-cover"
              />
            ))}
          </div>

          <div className="mt-4 flex items-end justify-between">
            <Price price={b.pricePaise / 100} mrp={b.listPaise / 100} />
            {b.inStock ? (
              <span className="text-[12px] text-success">All items in stock</span>
            ) : (
              <span className="text-[12px] text-fg-subtle">Some items out of stock</span>
            )}
          </div>
        </Link>
      ))}
    </div>
  );
}
