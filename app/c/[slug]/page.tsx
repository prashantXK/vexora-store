import { Info } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CategoryListing } from "@/components/product/category-listing";
import { Skeleton } from "@/components/ui/skeleton";
import { SAMPLE_DATA_NOTE } from "@/lib/config/site";
import { getCategories, getCategory, getAllProducts, getProductsByCategory } from "@/lib/services/catalog";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/** Static export for every known category + the "all" view. */
export async function generateStaticParams() {
  const categories = await getCategories();
  return [
    { slug: "all" },
    ...categories.map((c) => ({ slug: c.slug })),
  ];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (slug === "all") {
    return { title: "All Products", description: "Browse the full Vexora catalog." };
  }
  const category = await getCategory(slug);
  if (!category) return { title: "Category not found" };
  return {
    title: category.name,
    description: `${category.name} — ${category.blurb} Shop ${category.name} on Vexora India.`,
  };
}

function ListingSkeleton() {
  return (
    <div className="mt-8 flex flex-col gap-6">
      <div className="flex gap-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-28 rounded-full" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[4/5]" />
        ))}
      </div>
    </div>
  );
}

/**
 * Instant shell wrapper: Cache Components requires non-blocking shells,
 * so the params-dependent content streams inside Suspense.
 */
export default function CategoryPage({ params }: PageProps) {
  return (
    <div className="container-v py-10 sm:py-14">
      <Suspense fallback={<ListingSkeleton />}>
        <CategoryPageContent params={params} />
      </Suspense>
    </div>
  );
}

async function CategoryPageContent({ params }: PageProps) {
  const { slug } = await params;
  const isAll = slug === "all";
  const category = isAll ? undefined : await getCategory(slug);
  if (!isAll && !category) notFound();

  const products = isAll
    ? await getAllProducts()
    : await getProductsByCategory(slug as never);
  const title = isAll ? "All Products" : category!.name;
  const blurb = isAll
    ? "The full vault — consoles, discs, peripherals and gear in one place."
    : category!.blurb;

  return (
    <>
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex items-center gap-2 text-xs text-fg-subtle">
          <li>
            <Link href="/" className="transition-colors hover:text-fg">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-fg-muted">
            {title}
          </li>
        </ol>
      </nav>

      {/* Category header — editorial, not a banner */}
      <header className="max-w-2xl">
        <h1 className="text-display text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">{blurb}</p>
      </header>

      <p className="mt-5 flex items-center gap-1.5 text-[11px] text-fg-subtle">
        <Info className="size-3.5" aria-hidden="true" />
        {SAMPLE_DATA_NOTE}
      </p>

      <div className="mt-8">
        <CategoryListing products={products} basePath={`/c/${slug}`} />
      </div>
    </>
  );
}
