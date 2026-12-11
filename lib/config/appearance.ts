/**
 * Appearance presets — curated, accessible accent palettes the operator
 * can pick in the admin Appearance studio. Applied by the root layout as
 * inline CSS variables on <html> (style attribute overrides the :root
 * palette in globals.css). Values are display colors, not secrets.
 */

export interface AppearancePreset {
  id: string;
  label: string;
  vars: Record<"--accent" | "--accent-strong" | "--accent-fg" | "--accent-soft", string>;
}

export const APPEARANCE_PRESETS: AppearancePreset[] = [
  {
    id: "violet",
    label: "Vault Violet (default)",
    vars: {
      "--accent": "#6a50f2",
      "--accent-strong": "#5940dd",
      "--accent-fg": "#ffffff",
      "--accent-soft": "rgba(106, 80, 242, 0.09)",
    },
  },
  {
    id: "cyan",
    label: "Circuit Cyan",
    vars: {
      "--accent": "#0e7490",
      "--accent-strong": "#155e75",
      "--accent-fg": "#ffffff",
      "--accent-soft": "rgba(14, 116, 144, 0.10)",
    },
  },
  {
    id: "crimson",
    label: "Rush Crimson",
    vars: {
      "--accent": "#b91c1c",
      "--accent-strong": "#991b1b",
      "--accent-fg": "#ffffff",
      "--accent-soft": "rgba(185, 28, 28, 0.09)",
    },
  },
  {
    id: "amber",
    label: "Loot Amber",
    vars: {
      "--accent": "#b45309",
      "--accent-strong": "#92400e",
      "--accent-fg": "#ffffff",
      "--accent-soft": "rgba(180, 83, 9, 0.10)",
    },
  },
  {
    id: "forest",
    label: "Respawn Forest",
    vars: {
      "--accent": "#15803d",
      "--accent-strong": "#166534",
      "--accent-fg": "#ffffff",
      "--accent-soft": "rgba(21, 128, 61, 0.10)",
    },
  },
];

export const DEFAULT_PRESET_ID = "violet";

export function getPreset(id: string | null | undefined): AppearancePreset {
  return APPEARANCE_PRESETS.find((p) => p.id === id) ?? APPEARANCE_PRESETS[0];
}
