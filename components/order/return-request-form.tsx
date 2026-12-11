"use client";

import { Loader2, Undo2 } from "lucide-react";
import { useActionState } from "react";

import { requestReturnAction } from "@/app/actions/returns";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/format/currency";

/**
 * Return request form (Phase 9). Quantities default to the full ordered
 * amount — returning "1 of 2" is a deliberate act. The server re-checks
 * ownership, window, and one-open-return rules; errors surface inline.
 */
export function ReturnRequestForm({
  orderId,
  orderNumber,
  items,
}: {
  orderId: string;
  orderNumber: string;
  items: { id: string; name: string; variantName: string | null; qty: number; unitPricePaise: number }[];
}) {
  const [state, formAction, pending] = useActionState(requestReturnAction, {});

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="orderId" value={orderId} />

      <div className="flex flex-col gap-2">
        {items.map((item) => (
          <label
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-surface-2 px-3 py-2.5"
          >
            <span className="min-w-0 flex-1 text-[13px]">
              <span className="font-medium text-fg">{item.name}</span>
              {item.variantName && (
                <span className="text-fg-subtle"> · {item.variantName}</span>
              )}
              <span className="ml-2 text-[11px] text-fg-subtle">
                {formatINR(item.unitPricePaise / 100)} × {item.qty}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.14em] text-fg-subtle">Qty</span>
              <input
                type="number"
                name={`qty-${item.id}`}
                min={0}
                max={item.qty}
                defaultValue={item.qty}
                className="w-14 rounded-md border border-line bg-surface-1 px-2 py-1 font-mono text-[13px] text-fg"
                aria-label={`Quantity of ${item.name} to return`}
              />
            </span>
          </label>
        ))}
      </div>

      <label className="flex flex-col gap-1.5 text-[13px] font-medium text-fg-muted">
        Reason
        <select
          name="reason"
          required
          defaultValue="DEFECTIVE"
          className="rounded-md border border-line bg-surface-1 px-3 py-2 text-[13px] text-fg"
        >
          <option value="DAMAGED">Arrived damaged</option>
          <option value="DEFECTIVE">Defective / not working</option>
          <option value="WRONG_ITEM">Wrong item delivered</option>
          <option value="MISSING">Missing item or part</option>
          <option value="NOT_AS_DESCRIBED">Not as described</option>
          <option value="OTHER">Other reason</option>
        </select>
      </label>

      <label className="flex flex-col gap-1.5 text-[13px] font-medium text-fg-muted">
        Details (optional)
        <textarea
          name="detail"
          rows={2}
          maxLength={500}
          placeholder="Anything the store team should know before approving."
          className="rounded-md border border-line bg-surface-1 px-3 py-2 text-[13px] text-fg"
        />
      </label>

      {state.error && (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Undo2 className="size-4" aria-hidden="true" />
        )}
        Request return of {orderNumber}
      </Button>
    </form>
  );
}
