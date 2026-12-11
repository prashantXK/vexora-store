import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { CompareButton } from "@/components/product/compare-button";
import { CompareRemoveButton } from "@/components/product/compare-remove-button";
import { CoverTile } from "@/components/product/cover-tile";
import { QuickAdd } from "@/components/product/quick-add";
import { Price, StockIndicator } from "@/components/product/price";
import { ConditionBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getProductsByIds } from "@/lib/services/catalog";

export const metadata: Metadata = {
  title: "Compare products",
  description: "Side-by-side comparison of up to four Vexora products.",
};

interface PageProps {
  searchParams: Promise<{ ids?: string }>;
}

function parseIds(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .slice(0, 4);
}

export default async function ComparePage({ searchParams }: PageProps) {
  const { ids: idsParam } = await searchParams;
  const ids = parseIds(idsParam);

  return (
    <div className="container-v py-10 sm:py-14">
      <p className="text-eyebrow">Comparison</p>
      <h1 className="text-display mt-1 text-3xl sm:text-4xl">Compare side by side</h1>
      <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-fg-muted">
        Pick up to four products with the compare toggle on any product card —
        prices, stock and specs below are read live from the catalog, and the
        comparison is shareable via its URL.
      </p>
      <Suspense fallback={<Skeleton className="mt-8 h-96 w-full" />}>
        <CompareTable ids={ids} />
      </Suspense>
    </div>
  );
}

/** Catalog reads are cached ("use cache"); the ids come from the URL. */
async function CompareTable({ ids }: { ids: string[] }) {
  const products = await getProductsByIds(ids);

  if (products.length === 0) {
    return (
      <div className="mt-8 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line bg-surface-1 px-6 py-16 text-center">
        <p className="font-display text-lg font-semibold text-fg">Nothing to compare yet</p>
        <p className="max-w-sm text-[13px] leading-relaxed text-fg-muted">
          Tap the compare toggle on any product card, then come back — the
          set holds up to four products.
        </p>
        <Link href="/c/all" className="mt-1 text-sm font-medium text-accent hover:underline">
          Browse the catalog
        </Link>
      </div>
    );
  }

  // Spec rows: union of labels in first-seen order, capped so the table stays readable.
  const specLabels: string[] = [];
  for (const p of products) {
    for (const s of p.specs) {
      if (!specLabels.includes(s.label) && specLabels.length < 8) specLabels.push(s.label);
    }
  }

  const rows: { label: string; cells: React.ReactNode[] }[] = [
    {
      label: "Price",
      cells: products.map((p) => <Price key={p.id} price={p.price} mrp={p.mrp} />),
    },
    {
      label: "Availability",
      cells: products.map((p) => <StockIndicator key={p.id} stock={p.stock} />),
    },
    {
      label: "Rating",
      cells: products.map((p) =>
        p.rating !== null && p.reviewCount > 0 ? (
          <span key={p.id} className="text-[13px] text-fg">
            {p.rating} / 5 · {p.reviewCount} review{p.reviewCount === 1 ? "" : "s"}
          </span>
        ) : (
          <span key={p.id} className="text-[13px] text-fg-subtle">No reviews yet</span>
        ),
      ),
    },
    {
      label: "Platforms",
      cells: products.map((p) =>
        p.platforms.length > 0 ? (
          <span key={p.id} className="text-[13px] text-fg-muted">{p.platforms.join(", ")}</span>
        ) : (
          <span key={p.id} className="text-[13px] text-fg-subtle">—</span>
        ),
      ),
    },
    {
      label: "Condition",
      cells: products.map((p) => <ConditionBadge key={p.id} condition={p.condition} />),
    },
    {
      label: "Genre",
      cells: products.map((p) =>
        p.genres && p.genres.length > 0 ? (
          <span key={p.id} className="text-[13px] text-fg-muted">{p.genres.join(", ")}</span>
        ) : (
          <span key={p.id} className="text-[13px] text-fg-subtle">—</span>
        ),
      ),
    },
    {
      label: "Release",
      cells: products.map((p) => (
        <span key={p.id} className="font-mono text-[12px] text-fg-muted">
          {p.releaseDate === "TBA"
            ? "TBA"
            : new Date(p.releaseDate).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
        </span>
      )),
    },
    ...specLabels.map((label) => ({
      label,
      cells: products.map((p) => {
        const spec = p.specs.find((s) => s.label === label);
        return (
          <span key={p.id} className="text-[13px] text-fg-muted">
            {spec?.value ?? "—"}
          </span>
        );
      }),
    })),
    {
      label: "Buy",
      cells: products.map((p) =>
        p.stock > 0 ? (
          <QuickAdd key={p.id} product={p} />
        ) : (
          <span key={p.id} className="text-[13px] text-fg-subtle">Out of stock</span>
        ),
      ),
    },
  ];

  return (
    <div className="mt-8 overflow-x-auto rounded-lg border border-line">
      <table className="w-full min-w-[720px] border-collapse text-left">
        <thead>
          <tr className="border-b border-line bg-surface-1">
            <th
              scope="col"
              className="w-32 p-4 align-bottom font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-fg-subtle"
            >
              Product
            </th>
            {products.map((p) => (
              <th key={p.id} scope="col" className="min-w-52 p-4 align-top font-normal">
                <Link
                  href={`/p/${p.slug}`}
                  className="block rounded-md focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <CoverTile product={p} className="aspect-[4/3] w-full" imgClassName="max-h-36" />
                  <p className="mt-2 text-[13px] font-semibold leading-snug text-fg hover:text-accent">
                    {p.name}
                  </p>
                </Link>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-fg-subtle">
                  {p.brand}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <CompareRemoveButton productId={p.id} remainingIds={ids.filter((i) => i !== p.id)} />
                  <CompareButton productId={p.id} label={p.name} />
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-b border-line last:border-b-0">
              <th
                scope="row"
                className="w-32 bg-surface-1 p-4 align-top font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-fg-subtle"
              >
                {row.label}
              </th>
              {row.cells.map((cell, i) => (
                <td key={products[i].id} className="p-4 align-top">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
