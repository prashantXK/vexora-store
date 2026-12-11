import { Badge } from "@/components/ui/badge";
import { discountPercent, formatINR } from "@/lib/format/currency";
import { cn } from "@/lib/utils";

/** Price hierarchy: selling price (mono, dominant) → MRP (struck) → % off. */
export function Price({
  price,
  mrp,
  size = "md",
  className,
}: {
  price: number;
  mrp: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const off = discountPercent(price, mrp);
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <span
        className={cn(
          "text-price text-fg",
          size === "sm" && "text-[13px]",
          size === "md" && "text-[15px]",
          size === "lg" && "text-2xl",
        )}
      >
        {formatINR(price)}
      </span>
      {off > 0 && (
        <>
          <span
            className={cn(
              "text-fg-subtle line-through",
              size === "lg" ? "text-sm" : "text-xs",
            )}
          >
            {formatINR(mrp)}
          </span>
          <Badge tone="deal" className="translate-y-[-1px]">
            {off}% off
          </Badge>
        </>
      )}
    </div>
  );
}

/** Availability signal from real stock counts. */
export function StockIndicator({
  stock,
  className,
}: {
  stock: number;
  className?: string;
}) {
  if (stock <= 0) {
    return (
      <span className={cn("inline-flex items-center gap-1.5 text-xs text-danger", className)}>
        <span className="size-1.5 rounded-full bg-danger" aria-hidden="true" />
        Out of stock
      </span>
    );
  }
  if (stock <= 5) {
    return (
      <span className={cn("inline-flex items-center gap-1.5 text-xs text-warning", className)}>
        <span className="size-1.5 rounded-full bg-warning" aria-hidden="true" />
        Low stock · {stock} left
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs text-success", className)}>
      <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
      In stock
    </span>
  );
}
