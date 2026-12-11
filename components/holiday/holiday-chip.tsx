"use client";

import { useEffect, useState } from "react";
import { Snowflake } from "lucide-react";
import Link from "next/link";

import { isHolidayWindow } from "@/lib/holiday-window";

/**
 * Seasonal hero pill — "holiday drop is live", anchoring down to the Vault
 * deals rail. Rendered client-side only after the window check so SSR never
 * disagrees with the visitor's clock (no hydration mismatch on the date).
 */
export function HolidayChip() {
  const [live, setLive] = useState(false);

  useEffect(() => {
    setLive(isHolidayWindow(new Date()));
  }, []);

  if (!live) return null;

  return (
    <div className="mt-3">
      <Link
        href="#vault-deals"
        className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-soft px-3.5 py-1.5 text-xs font-medium text-accent transition-colors hover:border-accent/60"
      >
        <Snowflake className="size-3.5" aria-hidden="true" />
        Festive deals are live — find the perfect gift
      </Link>
    </div>
  );
}
