import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ProductGrid } from "@/components/product/product-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { SAMPLE_DATA_NOTE, popularSearches } from "@/lib/config/site";
import { searchProducts } from "@/lib/services/catalog";

interface PageProps {
  searchParams: Promise<{ q?: string }>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { q } = await searchParams;
  return { title: q ? `Search: ${q}` : "Search", description: "Search the Vexora catalog." };
}

export default function SearchPage({ searchParams }: PageProps) {
  return (
    <div className="container-v py-10 sm:py-14">
      {/* Static shell */}
      <header className="max-w-2xl">
        <p className="text-eyebrow">Search</p>
        <h1 className="text-display mt-2 text-4xl sm:text-5xl">Search the vault</h1>
      </header>
      <Suspense fallback={<ListingSkeleton />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
      <p className="mt-12 text-[11px] text-fg-subtle">{SAMPLE_DATA_NOTE}</p>
    </div>
  );
}

function ListingSkeleton() {
  return (
    <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <Skeleton key={i} className="aspect-[4/5]" />
      ))}
    </div>
  );
}

async function SearchResults({ searchParams }: PageProps) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const results = query ? await searchProducts(query, 24) : [];

  if (!query) {
    return (
      <div className="mt-8">
        <p className="text-sm text-fg-muted">Popular right now:</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {popularSearches.map((term) => (
            <Link
              key={term}
              href={`/search?q=${encodeURIComponent(term)}`}
              className="rounded-full border border-line bg-surface-1 px-4 py-2 text-[13px] text-fg-muted transition-colors hover:border-accent hover:text-fg"
            >
              {term}
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="mt-12 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line bg-surface-1 px-6 py-16 text-center">
        <SearchX className="size-8 text-fg-subtle" aria-hidden="true" />
        <p className="font-display text-lg font-semibold text-fg">Nothing found</p>
        <p className="max-w-sm text-[13px] text-fg-muted">
          No matches for “{query}”. Try a platform, brand or game name — or browse the catalog
          directly.
        </p>
        <Link href="/c/all" className="mt-2 text-sm font-medium text-accent hover:underline">
          Browse all products
        </Link>
      </div>
    );
  }

  return (
    <>
      <header className="max-w-2xl">
        <h1 className="sr-only">Search results</h1>
        <p
          className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-fg-subtle"
          aria-live="polite"
        >
          {results.length} match{results.length === 1 ? "" : "es"} for “{query}”
        </p>
      </header>
      <ProductGrid products={results.map((r) => r.product)} className="mt-8" />
    </>
  );
}
