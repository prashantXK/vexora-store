"use client";

import { Check, MapPin, Minus, Plus, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WishlistButton } from "@/components/product/wishlist-button";
import { cn } from "@/lib/utils";
import { useCart } from "@/store/cart";
import type { Product } from "@/types/catalog";

/** Quantity + add-to-cart + buy-now, all wired to the real cart store. */
export function PurchaseBox({
  product,
  wishlisted = false,
  variant = null,
}: {
  product: Product;
  /** Server-computed wishlist state for the signed-in user */
  wishlisted?: boolean;
  /** Phase 9: the edition selected in the picker above (null = base product) */
  variant?: { id: string | null; name: string | null; price: number } | null;
}) {
  const add = useCart((s) => s.add);
  const open = useCart((s) => s.open);
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const outOfStock = product.stock <= 0;
  const maxQty = product.stock;

  function addLine() {
    return add(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        // Edition price — display-only; checkout re-prices from the DB.
        price: variant ? variant.price : product.price,
        condition: product.condition,
        platform: product.platforms[0] ?? null,
        image: product.image ?? null,
        maxQty: product.stock,
        variantId: variant?.id ?? null,
        variantName: variant?.name ?? null,
      },
      qty,
    );
  }

  function handleAdd() {
    const result = addLine();
    if (result === "added" || result === "increased") {
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1500);
    } else {
      open();
    }
  }

  function handleBuyNow() {
    addLine();
    router.push("/checkout"); // Phase 5: buy-now skips the drawer
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-stretch gap-3">
        {/* Quantity stepper */}
        <div className="inline-flex items-center rounded-md border border-line bg-surface-1">
          <button
            aria-label="Decrease quantity"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
            className="inline-flex size-11 items-center justify-center text-fg-muted hover:text-fg disabled:opacity-40"
          >
            <Minus className="size-3.5" aria-hidden="true" />
          </button>
          <span aria-live="polite" className="w-8 text-center font-mono text-sm text-fg">
            {qty}
          </span>
          <button
            aria-label="Increase quantity"
            onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
            disabled={outOfStock || qty >= maxQty}
            className="inline-flex size-11 items-center justify-center text-fg-muted hover:text-fg disabled:opacity-40"
          >
            <Plus className="size-3.5" aria-hidden="true" />
          </button>
        </div>

        <Button
          size="lg"
          variant={added ? "secondary" : "primary"}
          onClick={handleAdd}
          disabled={outOfStock}
          className={cn("flex-1", added && "text-success")}
        >
          {added ? (
            <>
              <Check className="size-4" aria-hidden="true" /> In cart
            </>
          ) : outOfStock ? (
            "Out of stock"
          ) : (
            "Add to cart"
          )}
        </Button>
      </div>

      <Button size="lg" variant="outline" onClick={handleBuyNow} disabled={outOfStock} className="w-full">
        <Zap className="size-4 text-accent" aria-hidden="true" />
        Buy now
      </Button>
      <div className="flex items-center gap-3">
        <WishlistButton productId={product.id} initial={wishlisted} label={product.name} />
        <p className="text-[11px] leading-relaxed text-fg-subtle">
          Save it for later — wishlist items sync to your account.
        </p>
      </div>
      <p className="text-[11px] leading-relaxed text-fg-subtle">
        Checkout verifies prices, stock and the payment signature server-side —
        Razorpay runs in test mode in this build.
      </p>
    </div>
  );
}

/**
 * Pincode serviceability preview: validates the 6-digit Indian PIN
 * format, then asks /api/pincode — the server resolves the PIN to its
 * real locality (India Post API when reachable, the postal-circle table
 * otherwise) and returns the delivery-window estimate. Never guesses a
 * city from the first digit.
 */
export function PincodeChecker() {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function check() {
    const value = pin.trim();
    if (!/^[1-9]\d{5}$/.test(value)) {
      setResult({
        ok: false,
        message: "Enter a valid 6-digit Indian pincode (delivery PINs start 1–8).",
      });
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch(`/api/pincode?pin=${value}`);
      const data = (await res.json()) as {
        place?: { office: string; district: string; state: string } | null;
        zone?: { region: string; eta: string };
        error?: string;
      };
      if (!res.ok || data.error || !data.zone) {
        setResult({ ok: false, message: "Could not verify this pincode — try again." });
        return;
      }
      const { place, zone } = data;
      const where = place
        ? `${place.office}, ${place.district} district, ${place.state}`
        : zone.region;
      setResult({
        ok: true,
        message: `Serviceable — ${where}. Estimated delivery ${zone.eta}.`,
      });
    } catch {
      setResult({ ok: false, message: "Could not verify this pincode — try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-lg border border-line bg-surface-1 p-4">
      <p className="flex items-center gap-1.5 text-[13px] font-medium text-fg">
        <MapPin className="size-3.5 text-accent" aria-hidden="true" />
        Delivery estimate
      </p>
      <div className="mt-3 flex gap-2">
        <Input
          inputMode="numeric"
          maxLength={6}
          placeholder="Enter pincode"
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
            setResult(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && check()}
          aria-label="Delivery pincode"
          className="font-mono tracking-widest"
        />
        <Button variant="secondary" onClick={check} disabled={pin.length !== 6 || busy}>
          {busy ? "Checking…" : "Check"}
        </Button>
      </div>
      {result && (
        <p
          aria-live="polite"
          className={cn(
            "mt-2.5 text-xs leading-relaxed",
            result.ok ? "text-success" : "text-danger",
          )}
        >
          {result.message}
        </p>
      )}
      <p className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-fg-subtle">
        Estimate only · live Shiprocket rates in Phase 5
      </p>
    </div>
  );
}
