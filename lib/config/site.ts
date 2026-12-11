/**
 * Central site configuration — single source of truth for brand strings,
 * navigation and locale. Categories reference the catalog service.
 */

import type { CategorySlug } from "@/types/catalog";

export const site = {
  name: "Vexora",
  tagline: "Play. Upgrade. Dominate.",
  /** Display form of the motto — tracked caps with dot separators. */
  taglineCaps: "PLAY · UPGRADE · DOMINATE",
  description:
    "India's premium gaming store — consoles, physical game discs, PCs, peripherals and collectibles from PlayStation, Xbox, Nintendo and PC gaming.",
  url: "https://vexora.example.com",
  locale: "en-IN",
  currency: "INR",
  country: "India",
  /**
   * Copyright year as a build-time constant: `new Date()` is an unstable
   * value under Next.js Cache Components prerendering and throws on
   * static generation. Bump on release (or wire to a postbuild script).
   */
  copyrightYear: 2026,
} as const;

/**
 * Primary store navigation. Each slug resolves to /c/[slug].
 */
export interface NavCategory {
  slug: CategorySlug | "all";
  label: string;
  short: string;
}

export const primaryNav: NavCategory[] = [
  { slug: "playstation", label: "PlayStation", short: "PS5 & accessories" },
  { slug: "xbox", label: "Xbox", short: "Series X|S & games" },
  { slug: "nintendo", label: "Nintendo", short: "Switch family" },
  { slug: "pc-gaming", label: "PC Gaming", short: "Rigs, laptops & parts" },
  { slug: "physical-games", label: "Physical Games", short: "Original discs" },
  { slug: "controllers", label: "Controllers", short: "Pads & fight sticks" },
  { slug: "headsets", label: "Headsets", short: "Audio for every platform" },
  { slug: "accessories", label: "Accessories", short: "Keyboards, mice & more" },
];

export const secondaryNav: NavCategory[] = [
  { slug: "gaming-monitors", label: "Gaming Monitors", short: "High refresh displays" },
  { slug: "keyboards-mice", label: "Keyboards & Mice", short: "Precision input" },
  { slug: "merchandise", label: "Merchandise", short: "Apparel & collectibles" },
  { slug: "gaming-chairs", label: "Gaming Chairs", short: "Comfort for long sessions" },
];

export const announcementMessages = [
  "❄ Holiday Vault is live — festive deals on discs, consoles & gear",
  "Free shipping across India on orders above ₹2,999",
  "Original physical discs — sealed & region-checked for India",
  "GST invoice on every order · 7-day returns on eligible items",
] as const;

/** Cart becomes eligible for free shipping above this subtotal (INR). */
export const freeShippingThreshold = 2999;

/** Dev-safety note shown in previews. Removed once merchant data lands. */
export const SAMPLE_DATA_NOTE =
  "Preview build — the catalog is served from a seeded database marked as sample data.";

export const popularSearches = [
  "PS5 console",
  "DualSense Edge",
  "Xbox Series X",
  "Nintendo Switch OLED",
  "Zelda",
  "Gaming headset",
] as const;
