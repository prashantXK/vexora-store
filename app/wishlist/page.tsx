import { Heart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { CoverTile } from "@/components/product/cover-tile";
import { Price, StockIndicator } from "@/components/product/price";
import { QuickAdd } from "@/components/product/quick-add";
import { WishlistButton } from "@/components/product/wishlist-button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/rbac";
import { getWishlistProducts } from "@/lib/services/wishlist";

export const metadata: Metadata = {
  title: "Your wishlist",
  description: "Products you've saved for later.",
};

export default function WishlistPage() {
  return (
    <div className="container-v py-10 sm:py-14">
      {/* Static shell */}
      <header className="max-w-2xl">
        <p className="text-eyebrow">Account</p>
        <h1 className="text-display mt-2 text-4xl sm:text-5xl">Your wishlist</h1>
      </header>
      <Suspense fallback={<WishlistSkeleton />}>
        <WishlistContent />
      </Suspense>
    </div>
  );
}

function WishlistSkeleton() {
  return (
    <div className="mt-8 grid gap-3 sm:gap-4 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-44 rounded-lg" />
      ))}
    </div>
  );
}

async function WishlistContent() {
  const user = await requireUser("/wishlist");
  const items = await getWishlistProducts(user.id);

  if (items.length === 0) {
    return (
      <div className="mt-8 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line bg-surface-1 px-6 py-16 text-center">
        <Heart className="size-8 text-fg-subtle" aria-hidden="true" />
        <p className="font-display text-lg font-semibold text-fg">Nothing saved yet</p>
        <p className="max-w-sm text-[13px] text-fg-muted">
          Tap the heart on any product to keep it here — prices update live from
          the catalog.
        </p>
        <Link href="/c/all" className="mt-2 text-sm font-medium text-accent hover:underline">
          Browse all products
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-fg-subtle">
        {items.length} saved item{items.length === 1 ? "" : "s"}
      </p>
      <div className="mt-6 grid gap-3 sm:gap-4 lg:grid-cols-3">
        {items.map((product) => (
          <article
            key={product.id}
            className="flex gap-3 rounded-lg border border-line bg-surface-1 p-3 sm:gap-4"
          >
            <Link
              href={`/p/${product.slug}`}
              className="w-28 shrink-0 self-start rounded-md focus-visible:outline-2 focus-visible:outline-accent"
              aria-label={product.name}
            >
              <CoverTile product={product} className="aspect-[4/3] w-full" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-sm font-semibold leading-snug text-fg">
                  <Link href={`/p/${product.slug}`} className="hover:text-accent">
                    {product.name}
                  </Link>
                </h2>
                <WishlistButton
                  productId={product.id}
                  initial
                  label={product.name}
                  className="size-8 shrink-0"
                />
              </div>
              <span className="text-[11px] text-fg-subtle">{product.brand}</span>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                <Price price={product.price} mrp={product.mrp} />
                <QuickAdd product={product} />
              </div>
              <StockIndicator stock={product.stock} />
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
