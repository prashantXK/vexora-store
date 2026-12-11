"use client";

import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";

import { saveProductAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface ProductFormDefaults {
  id?: string;
  name?: string;
  slug?: string;
  brandId?: string;
  categoryId?: string;
  condition?: string;
  priceRupees?: string;
  mrpRupees?: string;
  releaseDate?: string;
  shortDescription?: string;
  description?: string;
  stockQty?: string;
  imagesRaw?: string;
  platformIds?: string[];
  genreIds?: string[];
  isActive?: boolean;
  isFeatured?: boolean;
  preOrderEnabled?: boolean;
  preOrderStatus?: string;
  preOrderShipWindow?: string;
  preOrderDepositRupees?: string;
  /** Phase 9: existing editions (edit mode) — rows are editable/removable */
  variants?: { id: string; name: string; priceRupees: string; mrpRupees: string; active: boolean }[];
}

interface VariantRow {
  key: string;
  id?: string;
  name: string;
  priceRupees: string;
  mrpRupees: string;
  active: boolean;
}

interface Option {
  id: string;
  name: string;
}

/**
 * Catalog form for create/edit. Renders as a plain form (server action +
 * useActionState for errors); the inventory quantity is the on-hand count
 * for a NEW product — existing products adjust stock in Inventory so the
 * movement ledger stays truthful.
 */
export function ProductForm({
  brands,
  categories,
  platforms,
  genres,
  defaults = {},
}: {
  brands: Option[];
  categories: Option[];
  /** Platform names (stored as strings on the join table) */
  platforms: string[];
  /** Genre names (stored as strings on the join table) */
  genres: string[];
  defaults?: ProductFormDefaults;
}) {
  const [state, formAction, pending] = useActionState(saveProductAction, {});
  const editing = Boolean(defaults.id);
  const [variants, setVariants] = useState<VariantRow[]>(
    (defaults.variants ?? []).map((v, i) => ({
      key: `v${i}`,
      id: v.id,
      name: v.name,
      priceRupees: v.priceRupees,
      mrpRupees: v.mrpRupees,
      active: v.active,
    })),
  );

  return (
    <form action={formAction} className="flex flex-col gap-6">
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      {state.error && (
        <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">
          {state.error}
        </p>
      )}

      <section className="rounded-lg border border-line bg-surface-1 p-5">
        <h2 className="font-display text-base font-semibold text-fg">Basics</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <Input name="name" required minLength={3} maxLength={120} defaultValue={defaults.name} />
          </Field>
          <Field label="Slug (blank = from name)">
            <Input name="slug" defaultValue={defaults.slug} placeholder="auto-generated" />
          </Field>
          <Field label="Brand">
            <Select name="brandId" options={brands} defaultValue={defaults.brandId} required />
          </Field>
          <Field label="Category">
            <Select name="categoryId" options={categories} defaultValue={defaults.categoryId} required />
          </Field>
          <Field label="Condition">
            <select
              name="condition"
              defaultValue={defaults.condition ?? "NEW"}
              className="h-10 rounded-md border border-line bg-surface-1 px-3 text-[13px] text-fg focus:border-accent focus:outline-none"
            >
              <option value="NEW">New · Sealed</option>
              <option value="PRE_OWNED">Pre-owned</option>
              <option value="REFURBISHED">Refurbished</option>
            </select>
          </Field>
          <Field label="Release date">
            <Input type="date" name="releaseDate" defaultValue={defaults.releaseDate} />
          </Field>
          <Field label="Selling price (₹)">
            <Input type="number" name="priceRupees" required min={1} step="0.01" defaultValue={defaults.priceRupees} />
          </Field>
          <Field label="MRP (₹) — discounts compute against this">
            <Input type="number" name="mrpRupees" required min={0} step="0.01" defaultValue={defaults.mrpRupees ?? defaults.priceRupees} />
          </Field>
        </div>
        <div className="mt-4 grid gap-4">
          <Field label="Short description (card view)">
            <Input name="shortDescription" maxLength={200} defaultValue={defaults.shortDescription} />
          </Field>
          <Field label="Full description">
            <textarea
              name="description"
              required
              minLength={10}
              rows={4}
              defaultValue={defaults.description}
              className="w-full rounded-md border border-line bg-surface-1 px-3 py-2 text-[13px] text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none"
            />
          </Field>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-surface-1 p-5">
        <h2 className="font-display text-base font-semibold text-fg">Taxonomy & media</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Platforms">
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {platforms.map((name) => (
                <label key={name} className="flex items-center gap-1.5 text-[13px] text-fg-muted">
                  <input
                    type="checkbox"
                    name="platformIds"
                    value={name}
                    defaultChecked={defaults.platformIds?.includes(name)}
                    className="accent-[var(--accent)]"
                  />
                  {name}
                </label>
              ))}
            </div>
          </Field>
          <Field label="Genres">
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {genres.map((name) => (
                <label key={name} className="flex items-center gap-1.5 text-[13px] text-fg-muted">
                  <input
                    type="checkbox"
                    name="genreIds"
                    value={name}
                    defaultChecked={defaults.genreIds?.includes(name)}
                    className="accent-[var(--accent)]"
                  />
                  {name}
                </label>
              ))}
            </div>
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Image URLs (one per line — first is the cover)">
            <textarea
              name="imagesRaw"
              rows={3}
              defaultValue={defaults.imagesRaw}
              placeholder="https://…"
              className="w-full rounded-md border border-line bg-surface-1 px-3 py-2 font-mono text-[12px] text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none"
            />
          </Field>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-surface-1 p-5">
        <h2 className="font-display text-base font-semibold text-fg">Stock & visibility</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label={editing ? "Stock (adjust in Inventory — movement ledger stays truthful)" : "Opening stock"}>
            <Input type="number" name="stockQty" min={0} defaultValue={defaults.stockQty ?? "0"} disabled={editing} />
          </Field>
          <div className="flex flex-col justify-center gap-2 sm:pt-5">
            <label className="flex items-center gap-2 text-[13px] text-fg-muted">
              <input type="checkbox" name="isActive" defaultChecked={defaults.isActive ?? true} className="accent-[var(--accent)]" />
              Active — visible on the storefront
            </label>
            <label className="flex items-center gap-2 text-[13px] text-fg-muted">
              <input type="checkbox" name="isFeatured" defaultChecked={defaults.isFeatured ?? false} className="accent-[var(--accent)]" />
              Featured — editorial pick
            </label>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-surface-1 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-fg">Editions (variants)</h2>
          <button
            type="button"
            onClick={() =>
              setVariants((rows) => [
                ...rows,
                {
                  key: `new-${Date.now()}`,
                  name: "",
                  priceRupees: "",
                  mrpRupees: "",
                  active: true,
                },
              ])
            }
            className="flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-[12px] font-medium text-fg-muted transition-colors hover:border-accent hover:text-accent"
          >
            <Plus className="size-3.5" aria-hidden="true" /> Add edition
          </button>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-fg-subtle">
          Optional purchasable editions (e.g. Deluxe). Stock is shared with the
          base product; each edition carries its own price that checkout
          re-derives server-side. Removing an edition referenced by past
          orders deactivates it instead of deleting (financial history).
        </p>
        {variants.length > 0 && (
          <div className="mt-4 flex flex-col gap-2">
            {variants.map((v, i) => (
              <div key={v.key} className="flex flex-wrap items-end gap-2 rounded-md bg-surface-2 p-2.5">
                {v.id && <input type="hidden" name={`variantId.${i}`} value={v.id} />}
                <label className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-[0.14em] text-fg-subtle">Name</span>
                  <input
                    name={`variantName.${i}`}
                    required
                    maxLength={60}
                    defaultValue={v.name}
                    placeholder="Deluxe Edition"
                    className="w-44 rounded-md border border-line bg-surface-1 px-2.5 py-1.5 text-[13px] text-fg"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-[0.14em] text-fg-subtle">Price (₹)</span>
                  <input
                    name={`variantPrice.${i}`}
                    type="number"
                    required
                    min={1}
                    step="0.01"
                    defaultValue={v.priceRupees}
                    className="w-24 rounded-md border border-line bg-surface-1 px-2.5 py-1.5 font-mono text-[13px] text-fg"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-[0.14em] text-fg-subtle">MRP (₹)</span>
                  <input
                    name={`variantMrp.${i}`}
                    type="number"
                    min={0}
                    step="0.01"
                    defaultValue={v.mrpRupees}
                    className="w-24 rounded-md border border-line bg-surface-1 px-2.5 py-1.5 font-mono text-[13px] text-fg"
                  />
                </label>
                <label className="flex items-center gap-1.5 pb-2 text-[12px] text-fg-muted">
                  <input
                    type="checkbox"
                    name={`variantActive.${i}`}
                    value="on"
                    defaultChecked={v.active}
                    className="accent-[var(--accent)]"
                  />
                  Active
                </label>
                <button
                  type="button"
                  aria-label={`Remove edition ${v.name || i + 1}`}
                  onClick={() => setVariants((rows) => rows.filter((r) => r.key !== v.key))}
                  className="inline-flex size-8 items-center justify-center rounded-md text-fg-subtle transition-colors hover:bg-surface-1 hover:text-danger"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-lg border border-line bg-surface-1 p-5">
        <h2 className="font-display text-base font-semibold text-fg">Pre-order window</h2>
        <label className="mt-4 flex items-center gap-2 text-[13px] text-fg-muted">
          <input type="checkbox" name="preOrderEnabled" defaultChecked={defaults.preOrderEnabled ?? false} className="accent-[var(--accent)]" />
          This product takes pre-orders
        </label>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Status">
            <select
              name="preOrderStatus"
              defaultValue={defaults.preOrderStatus ?? "OPEN"}
              className="h-10 w-full rounded-md border border-line bg-surface-1 px-3 text-[13px] text-fg focus:border-accent focus:outline-none"
            >
              <option value="ANNOUNCED">ANNOUNCED</option>
              <option value="OPEN">OPEN</option>
              <option value="CLOSED">CLOSED</option>
            </select>
          </Field>
          <Field label="Ship window (shown on product page)">
            <Input name="preOrderShipWindow" maxLength={80} defaultValue={defaults.preOrderShipWindow} placeholder="Ships on release week" />
          </Field>
          <Field label="Optional deposit (₹)">
            <Input type="number" name="preOrderDepositRupees" min={0} step="0.01" defaultValue={defaults.preOrderDepositRupees} />
          </Field>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Saving…
            </>
          ) : (
            <>
              <Save className="size-4" aria-hidden="true" /> {editing ? "Save changes" : "Create product"}
            </>
          )}
        </Button>
        <p className="text-[11px] text-fg-subtle">Saving refreshes the catalog cache immediately.</p>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[12px] font-medium text-fg-muted">{label}</span>
      {children}
    </label>
  );
}

function Select({
  name,
  options,
  defaultValue,
  required,
}: {
  name: string;
  options: Option[];
  defaultValue?: string;
  required?: boolean;
}) {
  return (
    <select
      name={name}
      required={required}
      defaultValue={defaultValue ?? ""}
      className="h-10 rounded-md border border-line bg-surface-1 px-3 text-[13px] text-fg focus:border-accent focus:outline-none"
    >
      {!defaultValue && <option value="">Choose…</option>}
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </select>
  );
}
