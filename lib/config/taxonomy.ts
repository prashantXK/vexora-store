/**
 * Curated taxonomy options for the admin catalog form. Product platforms
 * and genres are stored as strings (domain union — compatibility is data,
 * never prose), so the form offers these fixed lists; new values would be
 * a code change, keeping the taxonomy deliberate.
 */

import type { Platform } from "@/types/catalog";

export const PLATFORM_OPTIONS: Platform[] = [
  "PlayStation 5",
  "PlayStation 4",
  "Xbox Series X|S",
  "Nintendo Switch",
  "PC",
  "Multi-platform",
];

export const GENRE_OPTIONS: string[] = [
  "Action-Adventure",
  "Action RPG",
  "Open World",
  "Sports",
  "Football",
  "Racing",
  "Fighting",
  "Shooter",
  "Horror",
  "Platformer",
  "Strategy",
  "Indie",
];

export const ACCESSORY_CATEGORIES = ["Accessories"];
