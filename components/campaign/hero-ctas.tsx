"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { useActiveCampaign } from "@/hooks/use-active-campaign";

/** Evergreen hero CTAs — what renders when no campaign window is live. */
const DEFAULT_PRIMARY = { label: "Shop consoles", href: "/c/playstation" };
const DEFAULT_SECONDARY = { label: "Browse physical games", href: "/c/physical-games" };

/**
 * Hero commerce CTAs — the primary action is campaign-aware: while a
 * seasonal window is live it points at the campaign's featured surface,
 * otherwise it falls back to the default merchandising entry.
 */
export function HeroCtas() {
  const campaign = useActiveCampaign();
  const primary = campaign
    ? { label: campaign.ctaLabel, href: campaign.ctaHref }
    : DEFAULT_PRIMARY;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="lg" asChild>
        <Link href={primary.href}>
          {primary.label}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Button>
      {/* The hero pair are the storefront's two big buttons — both carry
          the snow trail during the holiday window (the secondary variant
          opts in here; only primaries get it elsewhere). */}
      <Button size="lg" variant="secondary" className="btn-snow" asChild>
        <Link href={DEFAULT_SECONDARY.href}>{DEFAULT_SECONDARY.label}</Link>
      </Button>
    </div>
  );
}
