"use client";

import { ArrowUpDown } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

import { ProductGrid } from "@/components/product/product-grid";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/catalog";

type SortKey = "featured" | "price-asc" | "price-desc" | "newest";

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "featured", label: "Featured" },
  { key: "price-asc", label: "Price: low to high" },
  { key: "price-desc", label: "Price: high to low" },
  { key: "newest", label: "Newest first" },
];

const CONDITION_FILTERS = [
  { key: "all", label: "All conditions" },
  { key: "NEW", label: "New · Sealed" },
  { key: "PRE_OWNED", label: "Pre-owned" },
] as const;

/**
 * Listing controls + grid with URL-backed state (`?sort=&condition=&platform=`).
 * Shareable, back-button-safe, no server round-trip needed for the
 * sample dataset — the Phase 3 Prisma catalog reuses the same URL contract.
 */
export function CategoryListing({
  products,
  basePath,
}: {
  products: Product[];
  basePath: string;
}) {
  const router = useRouter();
  const params = useSearchParams();

  const sort = (params.get("sort") as SortKey) || "featured";
  const condition = params.get("condition") || "all";
  const platform = params.get("platform") || "all";

  const setParam = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(params.toString());
      if (value === "all" || (key === "sort" && value === "featured")) next.delete(key);
      else next.set(key, value);
      const qs = next.toString();
      router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
    },
    [params, router, basePath],
  );

  const platforms = useMemo(
    () => Array.from(new Set(products.flatMap((p) => p.platforms))),
    [products],
  );

  const visible = useMemo(() => {
    let list = products;
    if (condition !== "all") {
      list = list.filter((p) =>
        condition === "NEW" ? p.condition === "NEW" : p.condition !== "NEW",
      );
    }
    if (platform !== "all") list = list.filter((p) => p.platforms.includes(platform as never));
    const sorted = [...list];
    switch (sort) {
      case "price-asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "newest":
        sorted.sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
        break;
      default:
        sorted.sort((a, b) => a.id.localeCompare(b.id));
    }
    return sorted;
  }, [products, condition, platform, sort]);

  const chipClass = (active: boolean) =>
    cn(
      "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
      active
        ? "border-accent bg-accent-soft text-accent"
        : "border-line bg-surface-1 text-fg-muted hover:border-line-strong hover:text-fg",
    );

  return (
    <div className="flex flex-col gap-5">
      {/* Filters row */}
      <div className="flex flex-wrap items-center gap-2">
        {CONDITION_FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setParam("condition", f.key)}
            className={chipClass(condition === f.key)}
          >
            {f.label}
          </button>
        ))}

        {platforms.length > 1 && (
          <>
            <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />
            <button
              onClick={() => setParam("platform", "all")}
              className={chipClass(platform === "all")}
            >
              All platforms
            </button>
            {platforms.map((pl) => (
              <button
                key={pl}
                onClick={() => setParam("platform", pl)}
                className={chipClass(platform === pl)}
              >
                {pl}
              </button>
            ))}
          </>
        )}

        <div className="ml-auto">
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-md border border-line bg-surface-1 px-3 text-[13px] text-fg-muted transition-colors hover:border-line-strong hover:text-fg",
              )}
            >
              <ArrowUpDown className="size-3.5" aria-hidden="true" />
              {SORT_OPTIONS.find((s) => s.key === sort)?.label ?? "Sort"}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              <DropdownMenuLabel>Sort by</DropdownMenuLabel>
              {SORT_OPTIONS.map((opt) => (
                <DropdownMenuItem
                  key={opt.key}
                  onSelect={() => setParam("sort", opt.key)}
                  className={cn(sort === opt.key && "text-accent")}
                >
                  {opt.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Result count */}
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-subtle" aria-live="polite">
        {visible.length} product{visible.length === 1 ? "" : "s"}
      </p>

      <ProductGrid products={visible} />
    </div>
  );
}
