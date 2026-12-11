/**
 * Seasonal campaign definitions — the single source of truth for the
 * campaign engine (Phase 2). Adding a campaign is a config change only:
 * windows are explicit IST instants (+05:30 offset, India-first store),
 * and `getActiveCampaign` picks the one covering "now" with an evergreen
 * fallback when nothing is live. No code edits per season.
 */

export interface SeasonalCampaign {
  /** Stable id — also the `html[data-campaign]` key that drives the CSS lighting swap. */
  id: string;
  name: string;
  eyebrow: string;
  /** Campaign headline for the homepage banner. */
  headline: string;
  /** Banner body copy. */
  blurb: string;
  /** Pinned as the first announcement-bar message while active. */
  announcement: string;
  ctaLabel: string;
  ctaHref: string;
  /** ISO 8601 instants with explicit IST offset — parse deterministically anywhere. */
  startsAt: string;
  endsAt: string;
}

export const seasonalCampaigns: SeasonalCampaign[] = [
  {
    id: "christmas-2026",
    name: "Holiday Drop",
    eyebrow: "Seasonal event · live now",
    headline: "Gifts that level up the holidays.",
    blurb:
      "Festive pricing across consoles, controllers, discs and desk upgrades — picked from the live catalog, every discount still computed against real MRP.",
    announcement:
      "Holiday Drop is live — festive pricing on consoles, controllers and discs until Dec 26",
    ctaLabel: "Shop the Holiday Drop",
    ctaHref: "/c/all",
    startsAt: "2026-12-05T00:00:00+05:30",
    endsAt: "2026-12-26T23:59:59+05:30",
  },
  {
    id: "republic-day-2027",
    name: "Republic Week",
    eyebrow: "Seasonal event · live now",
    headline: "Republic Week is live.",
    blurb:
      "Deal pricing across consoles, discs and gear through January 26 — same catalog truth, seasonal spotlight.",
    announcement:
      "Republic Week is live — deal pricing across the vault until Jan 26",
    ctaLabel: "Shop Republic Week",
    ctaHref: "/c/all",
    startsAt: "2027-01-20T00:00:00+05:30",
    endsAt: "2027-01-26T23:59:59+05:30",
  },
] as const;
