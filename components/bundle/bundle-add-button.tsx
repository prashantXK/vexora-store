"use client";

import { Check, Loader2, Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useCart } from "@/store/cart";
import type { BundleDisplayItem } from "@/lib/services/bundles";

/**
 * Adds every bundle member as a separate cart line tagged with the bundle
 * id — checkout then prices the group from the Bundle row. Stock is capped
 * per item exactly like single-product adds; an out-of-stock member
 * disables the whole button (the server re-checks everything anyway).
 */
export function BundleAddButton({
  bundleId,
  bundleName,
  items,
}: {
  bundleId: string;
  bundleName: string;
  items: BundleDisplayItem[];
}) {
  const add = useCart((s) => s.add);
  const open = useCart((s) => s.open);
  const [state, setState] = useState<"idle" | "added" | "partial">("idle");
  const [busy, setBusy] = useState(false);

  const inStock = items.length > 0 && items.every((i) => i.stock > 0);

  function handleAdd() {
    setBusy(true);
    let addedCount = 0;
    for (const item of items) {
      const result = add({
        productId: item.productId,
        slug: item.slug,
        name: item.name,
        price: item.pricePaise / 100,
        condition: item.condition,
        platform: item.platform,
        image: item.image,
        maxQty: item.stock,
        bundleId,
      });
      if (result === "added" || result === "increased") addedCount += 1;
    }
    setBusy(false);
    if (addedCount === items.length) {
      setState("added");
      open();
    } else if (addedCount > 0) {
      setState("partial");
      open();
    } else {
      open();
    }
    window.setTimeout(() => setState("idle"), 1600);
  }

  return (
    <Button
      size="lg"
      disabled={!inStock || busy}
      onClick={handleAdd}
      className="w-full sm:w-auto"
      aria-label={`Add all ${bundleName} items to cart`}
    >
      {busy ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Adding bundle…
        </>
      ) : state === "added" ? (
        <>
          <Check className="size-4 text-success" aria-hidden="true" /> Bundle added — {items.length} lines
        </>
      ) : state === "partial" ? (
        <>
          <Check className="size-4 text-success" aria-hidden="true" /> Added what&apos;s in stock
        </>
      ) : (
        <>
          <Plus className="size-4" aria-hidden="true" /> Add all {items.length} to cart
        </>
      )}
    </Button>
  );
}
