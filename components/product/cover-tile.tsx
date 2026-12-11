"use client";

import Image from "next/image";
import { useState } from "react";

import { cn } from "@/lib/utils";
import type { Platform, Product } from "@/types/catalog";

/**
 * Platform identity colors. These are brand-identity data (like a logo's
 * fixed colors), constant across themes and tuned for the tile surface —
 * deliberately NOT theme tokens.
 */
const PLATFORM_META: Record<string, { monogram: string; hue: string }> = {
  "PlayStation 5": { monogram: "PS5", hue: "#3B7DD8" },
  "PlayStation 4": { monogram: "PS4", hue: "#3B7DD8" },
  "Xbox Series X|S": { monogram: "XSX", hue: "#4C9A3F" },
  "Nintendo Switch": { monogram: "NSW", hue: "#E4636D" },
  PC: { monogram: "PC", hue: "#8A93A8" },
  "Multi-platform": { monogram: "GV", hue: "#8B7CFF" },
};

const FALLBACK = { monogram: "GV", hue: "#8B7CFF" };

export function platformMeta(platform: Platform | undefined) {
  if (!platform) return FALLBACK;
  return PLATFORM_META[platform] ?? FALLBACK;
}

/** Compact platform monogram square — used in search rows and cart lines. */
export function PlatformMonogram({
  platform,
  className,
}: {
  platform: Platform | undefined;
  className?: string;
}) {
  const meta = platformMeta(platform);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md",
        "bg-surface-3 font-display text-[11px] font-bold text-fg-muted",
        className,
      )}
      style={{
        backgroundImage: `radial-gradient(120% 120% at 100% 0%, ${meta.hue}26 0%, transparent 60%)`,
      }}
    >
      {meta.monogram}
    </span>
  );
}

/** Preload hint per presentation size (cards vs. detail page). */
const SIZE_HINTS = {
  md: "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw",
  lg: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 620px",
} as const;

/**
 * CoverTile — product media. Renders the real photograph when the product
 * has one (fade-in on load, hue wash behind transparent/contained art,
 * shine sweep + hover zoom driven by the parent `group`); otherwise the
 * composed monogram tile below. Either way the frame is identical, so
 * layouts never shift when the Phase 3 asset pipeline swaps sources.
 */
export function CoverTile({
  product,
  className,
  size = "md",
  imgClassName,
  priority,
}: {
  product: Product;
  className?: string;
  size?: "md" | "lg";
  /** Extra classes for the <img> itself — e.g. group-hover zoom. */
  imgClassName?: string;
  priority?: boolean;
}) {
  const meta = platformMeta(product.platforms[0]);
  const isGame = product.category === "physical-games";
  const src = product.image;

  return (
    <div
      role={src ? undefined : "img"}
      aria-label={src ? undefined : `${product.name} — representative cover art`}
      className={cn(
        "img-shine relative overflow-hidden rounded-lg border border-line bg-surface-2",
        className,
      )}
      style={{
        backgroundImage: `radial-gradient(130% 130% at 85% 0%, ${meta.hue}2E 0%, transparent 55%), radial-gradient(90% 90% at 0% 100%, ${meta.hue}14 0%, transparent 60%)`,
      }}
    >
      {src ? (
        <CoverImage
          src={src}
          alt={product.name}
          sizes={priority ? SIZE_HINTS.lg : SIZE_HINTS[size]}
          priority={priority}
          contain={isGame}
          className={imgClassName}
        />
      ) : (
        <FallbackArt monogram={meta.monogram} size={size} />
      )}
    </div>
  );
}

/** Photograph with fade-in on decode; contain for box art, cover otherwise. */
function CoverImage({
  src,
  alt,
  sizes,
  priority,
  contain,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  contain?: boolean;
  className?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      onLoad={() => setLoaded(true)}
      className={cn(
        "transition-[opacity,transform] duration-700 ease-[var(--ease-out-expo)]",
        loaded ? "opacity-100" : "opacity-0",
        contain
          ? "object-contain p-4 [filter:drop-shadow(0_14px_22px_rgba(0,0,0,0.38))] sm:p-6"
          : "object-cover",
        className,
      )}
    />
  );
}

/** The Phase-1 stand-in art — still the fallback when a product has no photo. */
function FallbackArt({ monogram, size }: { monogram: string; size: "md" | "lg" }) {
  const monogramSize = size === "lg" ? "text-7xl sm:text-8xl" : "text-4xl";
  return (
    <>
      {/* faint vault-dial texture */}
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="absolute -right-6 -top-6 size-32 opacity-[0.05]"
        fill="none"
      >
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="12" cy="12" r="5.5" stroke="currentColor" strokeWidth="1.2" />
        <path d="M12 3v3M12 18v3M3 12h3M18 12h3" stroke="currentColor" strokeWidth="1.2" />
      </svg>
      <span
        aria-hidden="true"
        className={cn(
          "relative mt-auto select-none p-4 font-display font-bold leading-none tracking-tight text-fg-subtle/80",
          monogramSize,
        )}
      >
        {monogram}
      </span>
    </>
  );
}
