"use client";

import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { CoverTile } from "@/components/product/cover-tile";
import { CompareButton } from "@/components/product/compare-button";
import { Price, StockIndicator } from "@/components/product/price";
import { WishlistButton } from "@/components/product/wishlist-button";
import { Badge, ConditionBadge, ProductBadgeTag } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCart } from "@/store/cart";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/catalog";

/**
 * Product card — hover lifts the tile and lights the RGB edge only on
 * user intent (hover/focus). Wishlist and quick-view land in Phase 4
 * with their backing features; no dead buttons here.
 */
export function ProductCard({ product, className }: { product: Product; className?: string }) {
  const add = useCart((s) => s.add);
  const open = useCart((s) => s.open);
  const [added, setAdded] = useState(false);

  const outOfStock = product.stock <= 0;

  function handleAdd() {
    const result = add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      condition: product.condition,
      platform: product.platforms[0] ?? null,
      image: product.image ?? null,
      maxQty: product.stock,
    });
    if (result === "added" || result === "increased") {
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1200);
    } else {
      open();
    }
  }

  return (
    <article
      className={cn(
        "rgb-edge group relative flex flex-col rounded-lg border border-line bg-surface-1 p-3",
        "transition-[border-color,box-shadow,transform] duration-300 ease-out",
        "hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card",
        "focus-within:-translate-y-0.5 focus-within:border-line-strong",
        className,
      )}
    >
      {/* Badges overlay */}
      <div className="absolute left-4 top-4 z-[2] flex flex-col items-start gap-1.5">
        {product.badges.map((b) => (
          <ProductBadgeTag key={b} badge={b} />
        ))}
        {product.condition !== "NEW" && <ConditionBadge condition={product.condition} />}
        {product.badges.includes("EXCLUSIVE") && (
          <Badge tone="accent" className="hidden group-hover:inline-flex">
            Vault exclusive
          </Badge>
        )}
      </div>

      <div className="absolute right-4 top-4 z-[2] flex flex-col items-end gap-1.5">
        <WishlistButton productId={product.id} label={product.name} />
        <CompareButton productId={product.id} label={product.name} className="relative" />
      </div>

      <Link
        href={`/p/${product.slug}`}
        className="rounded-md focus-visible:outline-2 focus-visible:outline-accent"
        aria-label={product.name}
      >
        <CoverTile
          product={product}
          className="aspect-[4/3] w-full"
          imgClassName="group-hover:scale-[1.045]"
        />
      </Link>

      <div className="mt-3 flex flex-1 flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-subtle">
            {product.brand}
          </span>
          {product.platforms.length > 0 && (
            <span className="text-[11px] text-fg-subtle">{product.platforms[0]}</span>
          )}
        </div>

        <h3 className="font-display text-sm font-semibold leading-snug tracking-tight text-fg">
          <Link href={`/p/${product.slug}`} className="hover:text-accent">
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto flex flex-col gap-2.5">
          <Price price={product.price} mrp={product.mrp} />
          <div className="flex items-center justify-between gap-2">
            <StockIndicator stock={product.stock} />
            {outOfStock ? (
              <Button variant="secondary" size="sm" disabled>
                Out of stock
              </Button>
            ) : (
              <Button
                size="sm"
                variant={added ? "secondary" : "primary"}
                onClick={handleAdd}
                aria-label={`Add ${product.name} to cart`}
                className={cn(added && "text-success")}
              >
                {added ? (
                  <>
                    <Check className="size-3.5" aria-hidden="true" /> Added
                  </>
                ) : (
                  <>
                    <Plus className="size-3.5" aria-hidden="true" /> Add
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
