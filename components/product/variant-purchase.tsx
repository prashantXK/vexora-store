"use client";

import { useState } from "react";

import { Price } from "@/components/product/price";
import { PurchaseBox } from "@/components/product/purchase";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/catalog";

/**
 * Edition picker + interactive pricing (Phase 9). The base product is the
 * first edition; ProductVariant rows follow. Selection drives the price
 * display and the PurchaseBox add — checkout still re-prices server-side.
 * Products without variants never render this (the page keeps the static
 * server-rendered price).
 */
export function VariantPurchaseArea({
  product,
  wishlisted,
}: {
  product: Product;
  wishlisted: boolean;
}) {
  const editions = [
    { id: null, name: "Standard edition", price: product.price, mrp: product.mrp },
    ...product.variants.map((v) => ({ id: v.id, name: v.name, price: v.price, mrp: v.mrp })),
  ];
  const [selected, setSelected] = useState(0);
  const edition = editions[selected];

  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="text-[13px] font-medium text-fg-muted">Edition</legend>
        <div role="radiogroup" aria-label="Edition" className="mt-2.5 flex flex-wrap gap-2">
          {editions.map((e, i) => (
            <button
              key={e.id ?? "base"}
              type="button"
              role="radio"
              aria-checked={selected === i}
              onClick={() => setSelected(i)}
              className={cn(
                "rounded-md border px-3.5 py-2 text-left text-[13px] transition-colors",
                selected === i
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-line bg-surface-1 text-fg-muted hover:border-accent/50 hover:text-fg",
              )}
            >
              <span className="block font-medium">{e.name}</span>
              <span className="font-mono text-[11px] opacity-80">₹{e.price.toLocaleString("en-IN")}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex items-center gap-4">
        <Price
          price={edition.price}
          mrp={edition.mrp ?? product.mrp}
          size="lg"
        />
      </div>

      <PurchaseBox
        product={product}
        wishlisted={wishlisted}
        variant={{ id: edition.id, name: edition.name, price: edition.price }}
      />
    </div>
  );
}
