"use client";

import { Check, Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useCart } from "@/store/cart";
import type { Product } from "@/types/catalog";

/**
 * Quick add-to-cart for hero/commerce spots outside the product card.
 * Same cart rules as ProductCard: stock-capped quantity, drawer opens
 * when the line already sits at max — no dead buttons.
 */
export function QuickAdd({ product }: { product: Product }) {
  const add = useCart((s) => s.add);
  const open = useCart((s) => s.open);
  const [added, setAdded] = useState(false);

  if (product.stock <= 0) return null;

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
    <Button
      size="sm"
      variant={added ? "secondary" : "primary"}
      onClick={handleAdd}
      aria-label={`Add ${product.name} to cart`}
      className={added ? "text-success" : undefined}
    >
      {added ? (
        <>
          <Check className="size-3.5" aria-hidden="true" /> Added
        </>
      ) : (
        <>
          <Plus className="size-3.5" aria-hidden="true" /> Add to cart
        </>
      )}
    </Button>
  );
}
