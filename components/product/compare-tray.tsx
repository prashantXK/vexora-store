"use client";

import { X } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { useMounted } from "@/hooks/use-mounted";
import { COMPARE_LIMIT, useCompare } from "@/store/compare";

/**
 * Floating compare tray — appears once something is in the compare set.
 * Links to /compare with the current ids; empty state never shows (there
 * is nothing to compare).
 */
export function CompareTray() {
  const ids = useCompare((s) => s.ids);
  const clear = useCompare((s) => s.clear);
  const mounted = useMounted();

  if (!mounted || ids.length === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
      <div className="flex items-center gap-3 rounded-full border border-line bg-surface-1/95 py-2 pl-4 pr-2 shadow-card backdrop-blur">
        <p className="text-[13px] text-fg-muted">
          <span className="font-semibold text-fg">{ids.length}</span>
          <span className="text-fg-subtle">/{COMPARE_LIMIT}</span> to compare
        </p>
        <Button size="sm" asChild>
          <Link href={`/compare?ids=${ids.join(",")}`}>Compare now</Link>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Clear compare set"
          onClick={clear}
          className="size-7"
        >
          <X className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
