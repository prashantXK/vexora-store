"use client";

import { Loader2 } from "lucide-react";
import { useActionState, useState } from "react";

import { saveCouponAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface CouponFormInitial {
  id: string;
  code: string;
  kind: string;
  value: number;
  minPaise: number;
  maxPaise: number | null;
  maxUses: number | null;
  perUserLimit: number;
  expiresAt: string | null;
  description: string | null;
  active: boolean;
}

/**
 * Create/edit a coupon. The kind select switches the value input — percent
 * (1–50) or flat rupees — so the operator never has to think in paise.
 */
export function CouponForm({ initial }: { initial?: CouponFormInitial }) {
  const [state, formAction, pending] = useActionState(saveCouponAction, {});
  const [kind, setKind] = useState<string>(initial?.kind ?? "PERCENT");

  return (
    <form action={formAction} className="mt-4 flex flex-col gap-3">
      {initial && <input type="hidden" name="id" value={initial.id} />}

      <div className="grid gap-3 sm:grid-cols-[1fr_140px_1fr]">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">Code</span>
          <Input
            name="code"
            defaultValue={initial?.code ?? ""}
            placeholder="VAULT10"
            className="font-mono uppercase"
            maxLength={24}
            required
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">Type</span>
          <select
            name="kind"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            className="h-9 rounded-md border border-line bg-surface-1 px-2 text-[13px] text-fg focus-visible:outline-2 focus-visible:outline-accent"
          >
            <option value="PERCENT">Percent off</option>
            <option value="FLAT">Flat ₹ off</option>
          </select>
        </label>
        {kind === "PERCENT" ? (
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">
              Percent (1–50)
            </span>
            <Input
              name="percentValue"
              type="number"
              min={1}
              max={50}
              defaultValue={initial?.kind === "PERCENT" ? initial.value : ""}
              placeholder="10"
              required
            />
          </label>
        ) : (
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">
              Flat discount (₹)
            </span>
            <Input
              name="flatRupees"
              type="number"
              min={1}
              step="0.01"
              defaultValue={initial?.kind === "FLAT" ? initial.value / 100 : ""}
              placeholder="500"
              required
            />
          </label>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">Min net subtotal (₹)</span>
          <Input name="minRupees" type="number" min={0} defaultValue={initial ? initial.minPaise / 100 : 0} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">Cap (₹, percent only)</span>
          <Input
            name="maxRupees"
            type="number"
            min={0}
            defaultValue={initial?.maxPaise ? initial.maxPaise / 100 : ""}
            placeholder="—"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">Max uses (all accounts)</span>
          <Input name="maxUses" type="number" min={1} defaultValue={initial?.maxUses ?? ""} placeholder="∞" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">Per account (0 = ∞)</span>
          <Input name="perUserLimit" type="number" min={0} max={100} defaultValue={initial?.perUserLimit ?? 1} />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-[200px_1fr]">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">Expires (optional)</span>
          <Input
            type="date"
            name="expiresAt"
            defaultValue={initial?.expiresAt ? initial.expiresAt.slice(0, 10) : ""}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">
            Description shown at checkout
          </span>
          <Input
            name="description"
            defaultValue={initial?.description ?? ""}
            placeholder="10% off orders above ₹4,999 — max ₹1,500 off"
            maxLength={160}
          />
        </label>
      </div>

      <label className="flex items-center gap-2 text-[13px] text-fg-muted">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={initial ? initial.active : true}
          className="accent-[var(--accent)]"
        />
        Active (usable at checkout immediately)
      </label>

      {state.error && (
        <p className="text-[12px] text-danger" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="text-[12px] text-success" role="status">
          {state.success}
        </p>
      )}

      <Button type="submit" size="sm" disabled={pending} className={cn("self-start")}>
        {pending && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
        {initial ? "Save coupon" : "Create coupon"}
      </Button>
    </form>
  );
}
