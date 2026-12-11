"use client";

import { Loader2 } from "lucide-react";
import { useActionState } from "react";

import { adjustStockAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Inline stock adjustment for one product row. Delta can be negative
 * (CORRECTION/DAMAGE) — the server guards the zero floor and appends a
 * StockMovement row so the ledger stays the source of truth.
 */
export function StockAdjustForm({ productId }: { productId: string }) {
  const [state, formAction, pending] = useActionState(adjustStockAction, {});

  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="productId" value={productId} />
      <div className="flex items-center gap-1.5">
        <Input
          type="number"
          name="delta"
          required
          placeholder="±qty"
          className="h-8 w-20 text-[13px]"
          aria-label="Quantity delta"
        />
        <select
          name="reason"
          defaultValue="RESTOCK"
          aria-label="Reason"
          className="h-8 rounded-md border border-line bg-surface-1 px-2 text-[12px] text-fg focus:border-accent focus:outline-none"
        >
          <option value="RESTOCK">Restock</option>
          <option value="CORRECTION">Correction</option>
          <option value="DAMAGE">Damage</option>
        </select>
        <Button type="submit" variant="secondary" size="sm" disabled={pending} aria-label="Apply adjustment">
          {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : "Apply"}
        </Button>
      </div>
      {state.error && <p className="text-[11px] text-danger">{state.error}</p>}
      {state.success && <p className="text-[11px] text-success">{state.success}</p>}
    </form>
  );
}
