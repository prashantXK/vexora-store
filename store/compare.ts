import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Compare store — persisted per browser, capped at four products. The
 * store only holds product ids; /compare re-reads every product from the
 * catalog service so prices, stock and specs are always DB-truth.
 */

export const COMPARE_LIMIT = 4;

interface CompareState {
  ids: string[];
  add: (productId: string) => "added" | "exists" | "full";
  remove: (productId: string) => void;
  clear: () => void;
}

export const useCompare = create<CompareState>()(
  persist(
    (set, get) => ({
      ids: [],
      add: (productId) => {
        const { ids } = get();
        if (ids.includes(productId)) return "exists";
        if (ids.length >= COMPARE_LIMIT) return "full";
        set({ ids: [...ids, productId] });
        return "added";
      },
      remove: (productId) =>
        set((s) => ({ ids: s.ids.filter((id) => id !== productId) })),
      clear: () => set({ ids: [] }),
    }),
    { name: "gamevault-compare", partialize: (state) => ({ ids: state.ids }) as CompareState },
  ),
);
