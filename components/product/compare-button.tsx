"use client";

import { GitCompareArrows } from "lucide-react";
import { useState } from "react";

import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";
import { COMPARE_LIMIT, useCompare } from "@/store/compare";

/**
 * Icon toggle for the compare set. Honest limits: four products max —
 * when full, the button explains itself via title/aria instead of
 * failing silently.
 */
export function CompareButton({
  productId,
  label,
  className,
}: {
  productId: string;
  label: string;
  className?: string;
}) {
  const ids = useCompare((s) => s.ids);
  const add = useCompare((s) => s.add);
  const remove = useCompare((s) => s.remove);
  const [flash, setFlash] = useState<"added" | "removed" | "full" | null>(null);
  const mounted = useMounted();

  const inCompare = mounted && ids.includes(productId);
  const full = mounted && !inCompare && ids.length >= COMPARE_LIMIT;

  function handleClick() {
    if (inCompare) {
      remove(productId);
      setFlash("removed");
    } else {
      const result = add(productId);
      setFlash(result === "full" ? "full" : "added");
    }
    window.setTimeout(() => setFlash(null), 1400);
  }

  const title = inCompare
    ? `Remove ${label} from compare`
    : full
      ? `Compare is full (${COMPARE_LIMIT}) — remove one first`
      : `Add ${label} to compare`;

  return (
    <button
      type="button"
      aria-pressed={inCompare}
      aria-label={title}
      title={title}
      onClick={handleClick}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-md border border-line bg-surface-1/90 backdrop-blur text-fg-muted transition-colors hover:border-line-strong hover:text-fg",
        inCompare && "border-accent/50 text-accent",
        className,
      )}
    >
      <GitCompareArrows className="size-3.5" aria-hidden="true" />
      {flash && (
        <span
          role="status"
          className="pointer-events-none absolute right-0 top-full mt-1 whitespace-nowrap rounded bg-fg px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-bg"
        >
          {flash === "added" ? "Compare +" : flash === "removed" ? "Removed" : "Full"}
        </span>
      )}
    </button>
  );
}
