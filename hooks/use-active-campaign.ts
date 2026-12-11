"use client";

import { useEffect, useState } from "react";

import type { SeasonalCampaign } from "@/lib/config/campaigns";
import { getActiveCampaign } from "@/lib/services/campaign";

/**
 * Live campaign state. The homepage is prerendered (Cache Components), so
 * `new Date()` must not run on the server — the hook resolves client-side
 * after mount and re-checks every minute so expiry flips automatically.
 * Also mirrors the active campaign id onto <html data-campaign>, which
 * drives the seasonal RGB-lighting swap in globals.css.
 */
export function useActiveCampaign(): SeasonalCampaign | null {
  const [campaign, setCampaign] = useState<SeasonalCampaign | null>(null);

  useEffect(() => {
    const html = document.documentElement;
    const resolve = () => {
      const active = getActiveCampaign(new Date());
      setCampaign(active);
      if (active) html.dataset.campaign = active.id;
      else delete html.dataset.campaign;
    };
    // First resolve via rAF callback (never synchronously in the effect
    // body), then the interval keeps expiry honest.
    const raf = requestAnimationFrame(resolve);
    const id = window.setInterval(resolve, 60_000);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(id);
      delete html.dataset.campaign;
    };
  }, []);

  return campaign;
}

/** Shared minute-precision clock for countdown rendering (30s tick). */
export function useNow(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setNow(new Date()));
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(id);
    };
  }, []);
  return now;
}
