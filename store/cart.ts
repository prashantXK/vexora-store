import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Cart store — real client state, persisted per browser.
 * In Phase 5 the cart moves server-side (session + DB) with stock
 * validation on every mutation; this store keeps the same shape so
 * components survive the migration unchanged.
 */

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  price: number;
  condition: string;
  platform: string | null;
  /** Thumbnail snapshot for the drawer (carts persisted before images have none). */
  image?: string | null;
  maxQty: number; // stock snapshot at add-time
  qty: number;
  /** Set when the line was added as part of a bundle — bundle-tagged and
   *  untagged lines of the same product are kept separate so checkout can
   *  price the group against the Bundle row server-side. */
  bundleId?: string | null;
  /** Phase 9: the chosen edition (null = the base product). Editions are
   *  separate cart lines of the same product; `price` already reflects the
   *  selection (display-only — checkout re-prices from the DB). */
  variantId?: string | null;
  variantName?: string | null;
}

function sameLine(l: CartLine, productId: string, variantId?: string | null, bundleId?: string | null): boolean {
  return (
    l.productId === productId &&
    (l.variantId ?? null) === (variantId ?? null) &&
    (l.bundleId ?? null) === (bundleId ?? null)
  );
}

interface CartState {
  lines: CartLine[];
  isOpen: boolean;
  add: (line: Omit<CartLine, "qty">, qty?: number) => "added" | "increased" | "at-max" | "out-of-stock";
  remove: (productId: string, variantId?: string | null, bundleId?: string | null) => void;
  setQty: (productId: string, qty: number, variantId?: string | null, bundleId?: string | null) => void;
  clear: () => void;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      isOpen: false,
      add: (line, qty = 1) => {
        const state = get();
        if (line.maxQty <= 0) return "out-of-stock";
        const existing = state.lines.find((l) =>
          sameLine(l, line.productId, line.variantId, line.bundleId),
        );
        if (existing) {
          if (existing.qty >= existing.maxQty) return "at-max";
          const next = Math.min(existing.qty + qty, existing.maxQty);
          set({
            lines: state.lines.map((l) =>
              sameLine(l, line.productId, line.variantId, line.bundleId) ? { ...l, qty: next } : l,
            ),
          });
          return "increased";
        }
        set({ lines: [...state.lines, { ...line, qty: Math.min(qty, line.maxQty) }] });
        return "added";
      },
      remove: (productId, variantId, bundleId) =>
        set((s) => ({
          lines: s.lines.filter(
            (l) => !sameLine(l, productId, variantId ?? undefined, bundleId ?? undefined),
          ),
        })),
      setQty: (productId, qty, variantId, bundleId) =>
        set((s) => ({
          lines: s.lines
            .map((l) =>
              sameLine(l, productId, variantId ?? undefined, bundleId ?? undefined)
                ? { ...l, qty: Math.max(0, Math.min(qty, l.maxQty)) }
                : l,
            )
            .filter((l) => l.qty > 0),
        })),
      clear: () => set({ lines: [] }),
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      toggle: () => set((s) => ({ isOpen: !s.isOpen })),
    }),
    {
      name: "gamevault-cart",
      partialize: (state) => ({ lines: state.lines }) as CartState,
    },
  ),
);

export function cartSubtotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.price * l.qty, 0);
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.qty, 0);
}
