import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";
import type { ProductBadge, ProductCondition } from "@/types/catalog";

const badgeVariants = cva(
  [
    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5",
    "font-mono text-[10px] font-medium uppercase tracking-[0.12em]",
  ].join(" "),
  {
    variants: {
      tone: {
        neutral: "border-line bg-surface-2 text-fg-muted",
        accent: "border-transparent bg-accent-soft text-accent",
        deal: "border-transparent bg-accent text-accent-fg",
        success: "border-transparent bg-accent-soft text-success",
        warning: "border-transparent bg-accent-soft text-warning",
        danger: "border-transparent bg-accent-soft text-danger",
        outline: "border-line-strong text-fg-muted",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export interface BadgeProps extends ComponentProps<"span">, VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

/** Human condition labels — pre-owned/refurbished are always explicit. */
const CONDITION_META: Record<ProductCondition, { label: string; tone: BadgeProps["tone"] }> = {
  NEW: { label: "New · Sealed", tone: "success" },
  PRE_OWNED: { label: "Pre-owned", tone: "warning" },
  REFURBISHED: { label: "Refurbished", tone: "warning" },
};

export function ConditionBadge({ condition, className }: { condition: ProductCondition; className?: string }) {
  const meta = CONDITION_META[condition];
  return (
    <Badge tone={meta.tone} className={className}>
      {meta.label}
    </Badge>
  );
}

/** Catalog badges map directly to palette tones; unknown badges render neutral. */
const PRODUCT_BADGE_META: Record<ProductBadge, { label: string; tone: BadgeProps["tone"] }> = {
  NEW: { label: "New", tone: "accent" },
  PRE_ORDER: { label: "Pre-order", tone: "accent" },
  DEAL: { label: "Deal", tone: "deal" },
  EXCLUSIVE: { label: "Exclusive", tone: "neutral" },
  LIMITED: { label: "Limited", tone: "warning" },
};

export function ProductBadgeTag({ badge, className }: { badge: ProductBadge; className?: string }) {
  const meta = PRODUCT_BADGE_META[badge];
  return (
    <Badge tone={meta.tone} className={className}>
      {meta.label}
    </Badge>
  );
}

export { badgeVariants };
