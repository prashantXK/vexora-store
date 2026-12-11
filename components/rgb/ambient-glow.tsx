import { cn } from "@/lib/utils";

/**
 * Ambient product-page lighting wash. The rotating RGB aura ring was
 * removed by design feedback — only the soft, non-rainbow light wash
 * remains. Purely decorative, pointer-transparent; intensity follows
 * html[data-rgb] and motion stops under reduced-motion (CSS handles both).
 */
export function AmbientGlow({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("ambient-glow", className)} />;
}
