"use client";

import { Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { PlatformMonogram } from "@/components/product/cover-tile";
import type { Platform } from "@/types/catalog";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { formatINR } from "@/lib/format/currency";
import { freeShippingThreshold } from "@/lib/config/site";
import { cartCount, cartSubtotal, useCart } from "@/store/cart";

/**
 * Cart drawer backed by the persisted zustand store — every mutation is
 * real. Checkout itself activates in Phase 5 with payment verification;
 * until then the CTA is disabled with an explicit notice (never a fake
 * success path).
 */
export function CartDrawer() {
  const { lines, isOpen, close, setQty, remove } = useCart();
  const count = cartCount(lines);
  const subtotal = cartSubtotal(lines);

  // The drawer must never linger over a new page: any route change closes it.
  // Only the pathname is a dependency — including `isOpen` here would fire
  // the effect on open and slam the drawer shut immediately.
  const pathname = usePathname();
  useEffect(() => {
    close();
  }, [pathname, close]);

  // MRP savings across lines, computed from catalog-truth prices in the line snapshot.
  const remaining = Math.max(0, freeShippingThreshold - subtotal);
  const progress = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));

  return (
    <Sheet open={isOpen} onOpenChange={(o) => (o ? undefined : close())}>
      <SheetContent side="right" label="Shopping cart" className="w-full max-w-md">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <SheetTitle>Your cart</SheetTitle>
            <SheetDescription>
              {count === 0 ? "No items yet" : `${count} item${count === 1 ? "" : "s"}`}
            </SheetDescription>
          </div>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <span className="inline-flex size-14 items-center justify-center rounded-full bg-surface-2 text-fg-subtle">
              <ShoppingBag className="size-6" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-base font-semibold text-fg">Your cart is empty</p>
              <p className="mt-1 text-sm text-fg-muted">
                Consoles, discs and gear are one tap away.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={close} asChild>
              <Link href="/c/all">Browse the catalog</Link>
            </Button>
          </div>
        ) : (
          <>
            {/* Free shipping progress — computed from the live subtotal */}
            <div className="border-b border-line px-5 py-3">
              <p className="flex items-center gap-1.5 text-xs text-fg-muted">
                <Truck className="size-3.5 text-accent" aria-hidden="true" />
                {remaining > 0 ? (
                  <>
                    Add <span className="text-price text-fg">{formatINR(remaining)}</span> more for
                    free shipping
                  </>
                ) : (
                  <span className="text-success">Free shipping unlocked</span>
                )}
              </p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-3">
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {lines.map((line) => (
                <li
                  key={`${line.productId}-${line.variantId ?? ""}-${line.bundleId ?? ""}`}
                  className="flex gap-3 py-4"
                >
                  {line.image ? (
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-md border border-line bg-surface-2">
                      <Image src={line.image} alt="" fill sizes="56px" className="object-cover" />
                    </span>
                  ) : (
                    <PlatformMonogram
                      platform={(line.platform ?? undefined) as Platform | undefined}
                      className="size-14"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/p/${line.slug}`}
                          onClick={close}
                          className="line-clamp-2 text-[13px] font-medium leading-snug text-fg hover:text-accent"
                        >
                          {line.name}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-fg-subtle">
                          {line.variantName && <span className="text-fg-muted">{line.variantName} · </span>}
                          {line.condition === "NEW" ? "New · Sealed" : line.condition.replace("_", "-").toLowerCase()}
                        </p>
                      </div>
                      <button
                        aria-label={`Remove ${line.name}${line.variantName ? ` (${line.variantName})` : ""}`}
                        onClick={() => remove(line.productId, line.variantId, line.bundleId)}
                        className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-fg-subtle transition-colors hover:bg-surface-2 hover:text-danger"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-md border border-line">
                        <button
                          aria-label="Decrease quantity"
                          onClick={() => setQty(line.productId, line.qty - 1, line.variantId, line.bundleId)}
                          className="inline-flex size-7 items-center justify-center text-fg-muted hover:text-fg"
                        >
                          <Minus className="size-3" aria-hidden="true" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs text-fg">{line.qty}</span>
                        <button
                          aria-label="Increase quantity"
                          disabled={line.qty >= line.maxQty}
                          onClick={() => setQty(line.productId, line.qty + 1, line.variantId, line.bundleId)}
                          className="inline-flex size-7 items-center justify-center text-fg-muted hover:text-fg disabled:opacity-40"
                        >
                          <Plus className="size-3" aria-hidden="true" />
                        </button>
                      </div>
                      <span className="text-price text-sm text-fg">
                        {formatINR(line.price * line.qty)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-line px-5 py-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-fg-muted">Subtotal</span>
                <span className="text-price text-lg text-fg">{formatINR(subtotal)}</span>
              </div>
              <p className="mt-1 text-[11px] text-fg-subtle">
                Coupons, shipping and taxes are calculated at checkout.
              </p>
              <Button size="lg" className="mt-3 w-full" asChild>
                <Link href="/checkout" onClick={close}>
                  Checkout
                </Link>
              </Button>
              <p className="mt-2 text-center text-[11px] text-fg-subtle">
                Razorpay test mode — signature-verified checkout, no real money moves.
              </p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
