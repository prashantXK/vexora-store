import { isHolidayWindow } from "@/lib/holiday-window";
import { cn } from "@/lib/utils";

import { SantaHat } from "@/components/brand/santa-hat";

/** Festive flag — computed at bundle load, flips with the season window. */
const FESTIVE = isHolidayWindow(new Date());

/**
 * Vexora brand mark — a sharp angular "V" in two wings: a brushed-metal
 * left wing and a neon-purple right wing with a soft glow, plus a darker
 * echo V tucked under the left arm. Geometry mirrors the brand reference
 * art.
 *
 * Contrast contract: the light wing uses a mid-grey-anchored gradient plus
 * a hairline dark stroke, so it stays clearly visible on white/light
 * surfaces (the reference's near-white silver disappeared there) while
 * still reading as bright metal in dark mode.
 *
 * `variant="print"` swaps gradients/filter for a dark rounded tile and
 * solid fills — print pipelines drop SVG filters and wash light fills into
 * the paper, so paperwork gets an ink-safe mark instead.
 */
export function LogoMark({
  className,
  variant = "default",
}: {
  className?: string;
  variant?: "default" | "print";
}) {
  if (variant === "print") {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={cn("size-6", className)}
      >
        <rect width="32" height="32" rx="6" fill="#0B0C10" />
        <path d="M7 16 L12 17 L15.5 24 L13.5 29 L9.5 22 Z" fill="#5b21b6" />
        <path d="M2.5 4 L13 4 L16 16.5 L16 28 Z" fill="#d6d8e4" />
        <path d="M30 3 L19.5 5 L16 16.5 L16 28 Z" fill="#9333ea" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("size-6", className)}
    >
      <defs>
        <linearGradient id="vex-silver" x1="4" y1="4" x2="17" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f4f5fa" />
          <stop offset="0.5" stopColor="#c2c5d4" />
          <stop offset="1" stopColor="#767b90" />
        </linearGradient>
        <linearGradient id="vex-purple" x1="29" y1="4" x2="17" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#c084fc" />
          <stop offset="0.5" stopColor="#9333ea" />
          <stop offset="1" stopColor="#6b21d0" />
        </linearGradient>
        <filter id="vex-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="0" stdDeviation="1.1" floodColor="#a855f7" floodOpacity="0.55" />
        </filter>
      </defs>

      {/* Echo V — dark purple silhouette tucked under the left wing */}
      <path d="M7 16 L12 17 L15.5 24 L13.5 29 L9.5 22 Z" fill="#4c1d95" opacity="0.85" />

      {/* Left wing — brushed metal, hairline stroke keeps it on light bg */}
      <path
        d="M2.5 4 L13 4 L16 16.5 L16 28 Z"
        fill="url(#vex-silver)"
        stroke="#2e3140"
        strokeOpacity="0.35"
        strokeWidth="0.5"
      />

      {/* Right wing — neon purple with glow */}
      <path
        d="M30 3 L19.5 5 L16 16.5 L16 28 Z"
        fill="url(#vex-purple)"
        stroke="#3b1a78"
        strokeOpacity="0.5"
        strokeWidth="0.5"
        filter="url(#vex-glow)"
      />
    </svg>
  );
}

/**
 * Full lockup: V mark + wordmark. The X carries the accent, echoing the
 * purple wing; `tagline` renders the brand motto in small tracked caps.
 * During the holiday window a santa hat rides the mark (storefront-wide,
 * not just print).
 */
export function Logo({
  className,
  markClassName,
  hideWordmark = false,
  tagline = false,
}: {
  className?: string;
  markClassName?: string;
  hideWordmark?: boolean;
  tagline?: boolean;
}) {
  return (
    <span className={cn("inline-flex flex-col gap-0.5", className)}>
      <span className="inline-flex items-center gap-2.5">
        <span className="relative inline-flex">
          <LogoMark className={cn("size-7", markClassName)} />
          {FESTIVE && (
            <SantaHat className="absolute -top-2.5 -left-1.5 size-4 -rotate-[18deg]" />
          )}
        </span>
        {!hideWordmark && (
          <span className="font-display text-xl font-bold uppercase tracking-[0.18em] text-fg">
            VE<span className="text-accent">X</span>ORA
          </span>
        )}
      </span>
      {tagline && (
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.32em] text-fg-subtle">
          Play · Upgrade · Dominate
        </span>
      )}
    </span>
  );
}
