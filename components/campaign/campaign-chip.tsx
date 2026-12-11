"use client";

import { Sparkles } from "lucide-react";

import { useActiveCampaign, useNow } from "@/hooks/use-active-campaign";
import { campaignCountdown } from "@/lib/services/campaign";

/**
 * Hero campaign chip — campaign name + live countdown. Renders a fixed
 * height placeholder until mounted so prerender → hydration never shifts
 * the headline; the chip fades in only when a window is actually live.
 */
export function CampaignChip() {
  const campaign = useActiveCampaign();
  const now = useNow();

  if (!campaign) return <div aria-hidden="true" className="h-8" />;

  const countdown = now ? campaignCountdown(campaign.endsAt, now) : null;
  return (
    <div className="animate-fade-in flex h-8 items-center">
      <span className="inline-flex flex-wrap items-center gap-x-2 rounded-full border border-line-strong bg-accent-soft py-1.5 pl-3 pr-3.5">
        <Sparkles className="size-3.5 shrink-0 text-accent" aria-hidden="true" />
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-fg">
          {campaign.name}
        </span>
        {countdown && (
          <span className="font-mono text-[11px] tabular-nums text-fg-muted">
            · ends in {countdown}
          </span>
        )}
      </span>
    </div>
  );
}

/**
 * Compact countdown line for section headers (deals band). Silent while
 * no campaign is live so the evergreen layout is untouched.
 */
export function CampaignCountdown() {
  const campaign = useActiveCampaign();
  const now = useNow();

  if (!campaign) return null;
  const countdown = now ? campaignCountdown(campaign.endsAt, now) : null;

  return (
    <p className="animate-fade-in shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
      {campaign.name} · ends in{" "}
      <span className="tabular-nums">{countdown ?? "—"}</span>
    </p>
  );
}
