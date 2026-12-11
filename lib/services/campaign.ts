/**
 * Campaign service boundary — the only catalog-independent lookup UI needs.
 * Pure functions over the config; "now" is injected so the logic stays
 * deterministic and testable (the client hook supplies the live clock).
 */

import { seasonalCampaigns, type SeasonalCampaign } from "@/lib/config/campaigns";

/** The campaign whose IST window contains `now`, or null (evergreen state). */
export function getActiveCampaign(now: Date = new Date()): SeasonalCampaign | null {
  for (const campaign of seasonalCampaigns) {
    if (now >= new Date(campaign.startsAt) && now <= new Date(campaign.endsAt)) {
      return campaign;
    }
  }
  return null;
}

/**
 * Human countdown to a campaign's end, minute precision — e.g. "17d 11h 26m".
 * Null once the window has closed (callers fall back to the evergreen UI).
 */
export function campaignCountdown(endsAt: string, now: Date): string | null {
  const remaining = new Date(endsAt).getTime() - now.getTime();
  if (remaining <= 0) return null;
  const minutes = Math.floor(remaining / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${days}d ${pad(hours)}h ${pad(mins)}m`;
}
