/**
 * Site config service — DB-backed operator settings (Phase 6). Reads are
 * cached under the "config" tag; admin writes revalidate it. Falls back
 * to defaults when no rows exist, so a fresh database behaves like the
 * Phase 0 config-driven build.
 */

import { cacheLife, cacheTag } from "next/cache";

import { DEFAULT_PRESET_ID } from "@/lib/config/appearance";
import { prisma } from "@/lib/db/prisma";

export const CONFIG_CACHE_TAG = "config";

export interface ActiveBanner {
  id: string;
  message: string;
  href: string | null;
  tone: string;
}

/** Banners for the announcement strip — active, highest priority first. */
export async function getActiveBanners(): Promise<ActiveBanner[]> {
  "use cache";
  cacheTag(CONFIG_CACHE_TAG);
  cacheLife("max");

  const rows = await prisma.banner.findMany({
    where: { slot: "ANNOUNCEMENT", active: true },
    orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    take: 5,
    select: { id: true, message: true, href: true, tone: true },
  });
  return rows;
}

/** Saved accent preset id (defaults to the brand violet). */
export async function getAppearancePresetId(): Promise<string> {
  "use cache";
  cacheTag(CONFIG_CACHE_TAG);
  cacheLife("max");

  const row = await prisma.siteConfig.findUnique({
    where: { key: "accent_preset" },
    select: { value: true },
  });
  return row?.value ?? DEFAULT_PRESET_ID;
}

export async function saveAppearancePreset(presetId: string): Promise<void> {
  await prisma.siteConfig.upsert({
    where: { key: "accent_preset" },
    update: { value: presetId },
    create: { key: "accent_preset", value: presetId },
  });
}
