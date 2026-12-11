"use client";

import { Loader2 } from "lucide-react";
import { useActionState, useState } from "react";

import { saveBundleAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface BundleProductOption {
  id: string;
  name: string;
  priceRupees: number;
  stock: number;
}

export interface BundleFormInitial {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  discountPct: number;
  active: boolean;
  productIds: string[];
}

/**
 * Create/edit a bundle. Members are picked from live catalog products;
 * the sum of their current prices is shown next to the discount so the
 * operator sees the resulting bundle price before saving.
 */
export function BundleForm({
  products,
  initial,
}: {
  products: BundleProductOption[];
  initial?: BundleFormInitial;
}) {
  const [state, formAction, pending] = useActionState(saveBundleAction, {});
  const [selected, setSelected] = useState<string[]>(initial?.productIds ?? []);
  const [discount, setDiscount] = useState<number>(initial?.discountPct ?? 0);

  const chosen = products.filter((p) => selected.includes(p.id));
  const listRupees = chosen.reduce((s, p) => s + p.priceRupees, 0);
  const priceRupees = Math.round(listRupees * (1 - discount / 100));

  function toggle(id: string) {
    setSelected((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= 6 ? cur : [...cur, id],
    );
  }

  return (
    <form action={formAction} className="mt-4 flex flex-col gap-3">
      {initial && <input type="hidden" name="id" value={initial.id} />}

      <div className="grid gap-3 sm:grid-cols-[1fr_130px_1fr_1fr]">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">Name</span>
          <Input name="name" defaultValue={initial?.name ?? ""} placeholder="PS5 starter vault" required />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">Slug (optional)</span>
          <Input name="slug" defaultValue={initial?.slug ?? ""} placeholder="auto from name" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">Discount % (0–30)</span>
          <Input
            name="discountPct"
            type="number"
            min={0}
            max={30}
            value={discount}
            onChange={(e) => setDiscount(Number(e.target.value))}
            required
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">Short description</span>
          <Input name="description" defaultValue={initial?.description ?? ""} maxLength={200} placeholder="Console + launch title, one box" />
        </label>
      </div>

      <div className="rounded-md border border-line p-3">
        <p className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">
          Members — pick 2 to 6 ({selected.length} selected)
        </p>
        <div className="mt-2 grid max-h-56 gap-1 overflow-y-auto sm:grid-cols-2">
          {products.map((p) => (
            <label
              key={p.id}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-[13px] text-fg-muted transition-colors hover:bg-surface-2",
                selected.includes(p.id) && "bg-accent/10 text-fg",
              )}
            >
              <input
                type="checkbox"
                name="productIds"
                value={p.id}
                checked={selected.includes(p.id)}
                onChange={() => toggle(p.id)}
                className="accent-[var(--accent)]"
              />
              <span className="min-w-0 flex-1 truncate">{p.name}</span>
              <span className="shrink-0 font-mono text-[11px] text-fg-subtle">
                ₹{p.priceRupees.toLocaleString("en-IN")} · {p.stock} in stock
              </span>
            </label>
          ))}
        </div>
      </div>

      <p className="text-[12px] text-fg-muted">
        Current math:{" "}
        <span className="font-mono text-fg">
          ₹{listRupees.toLocaleString("en-IN")}
        </span>{" "}
        − {discount}% ={" "}
        <span className="font-mono font-semibold text-accent">
          ₹{priceRupees.toLocaleString("en-IN")}
        </span>{" "}
        <span className="text-fg-subtle">
          (recomputed from live prices at read time — price edits flow through)
        </span>
      </p>

      <label className="flex items-center gap-2 text-[13px] text-fg-muted">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={initial ? initial.active : true}
          className="accent-[var(--accent)]"
        />
        Active (visible on /bundles immediately)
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

      <Button type="submit" size="sm" disabled={pending} className="self-start">
        {pending && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
        {initial ? "Save bundle" : "Create bundle"}
      </Button>
    </form>
  );
}
