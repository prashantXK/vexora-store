import { ProductCard } from "@/components/product/product-card";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/catalog";

/** Responsive product grid: 2 columns on small phones, up to 4 on desktop. */
export function ProductGrid({
  products,
  className,
}: {
  products: Product[];
  className?: string;
}) {
  if (products.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line bg-surface-1 px-6 py-14 text-center">
        <p className="font-display text-base font-semibold text-fg">No products match</p>
        <p className="mt-1 text-sm text-fg-muted">
          Try a different filter combination — the catalog grows every week.
        </p>
      </div>
    );
  }
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4",
        className,
      )}
    >
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
