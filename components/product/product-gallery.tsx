"use client";

import { Maximize2 } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";

import { platformMeta } from "@/components/product/cover-tile";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/catalog";

/**
 * Product gallery — the detail-page media stage. One or more photos with
 * a pointer-tracked zoom (desktop, motion-safe only); box art is presented
 * whole on the platform hue wash instead of cropped. Thumbnail rail appears
 * once the product has more than one shot.
 */
export function ProductGallery({ product }: { product: Product }) {
  const images = Array.from(new Set([product.image, ...(product.gallery ?? [])])).filter(
    (v): v is string => Boolean(v),
  );
  const [active, setActive] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const [zooming, setZooming] = useState(false);

  const meta = platformMeta(product.platforms[0]);
  const isGame = product.category === "physical-games";
  const src = images[active];

  function trackPointer(e: React.MouseEvent<HTMLDivElement>) {
    const stage = stageRef.current;
    if (!stage || !zooming) return;
    const rect = stage.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    stage.style.setProperty("--zoom-x", `${x}%`);
    stage.style.setProperty("--zoom-y", `${y}%`);
  }

  if (!src) {
    // No photography yet — keep the composed fallback frame.
    return (
      <div
        role="img"
        aria-label={`${product.name} — representative cover art`}
        className={cn(
          "relative flex aspect-[4/3] w-full items-end overflow-hidden rounded-lg border border-line bg-surface-2",
        )}
        style={{
          backgroundImage: `radial-gradient(130% 130% at 85% 0%, ${meta.hue}2E 0%, transparent 55%), radial-gradient(90% 90% at 0% 100%, ${meta.hue}14 0%, transparent 60%)`,
        }}
      >
        <span className="select-none p-4 font-display text-7xl font-bold leading-none tracking-tight text-fg-subtle/80 sm:text-8xl">
          {meta.monogram}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Main stage — pointer-tracked zoom (hover devices, motion allowed) */}
      <div
        ref={stageRef}
        data-zooming={zooming}
        onMouseEnter={() => setZooming(true)}
        onMouseLeave={() => setZooming(false)}
        onMouseMove={trackPointer}
        className={cn(
          "zoom-stage relative aspect-[4/3] w-full select-none overflow-hidden rounded-lg border border-line bg-surface-2",
        )}
        style={{
          backgroundImage: `radial-gradient(130% 130% at 85% 0%, ${meta.hue}2E 0%, transparent 55%), radial-gradient(90% 90% at 0% 100%, ${meta.hue}14 0%, transparent 60%)`,
        }}
      >
        <Image
          src={src}
          alt={`${product.name} — photo ${active + 1} of ${images.length}`}
          fill
          priority
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 620px"
          className={cn(
            "object-cover transition-transform duration-300 ease-[var(--ease-out-expo)] motion-reduce:transition-none",
            isGame && "object-contain p-4 [filter:drop-shadow(0_14px_22px_rgba(0,0,0,0.38))] sm:p-6",
            zooming && "scale-[1.75]",
          )}
          style={
            zooming
              ? { transformOrigin: "var(--zoom-x, 50%) var(--zoom-y, 50%)" }
              : undefined
          }
        />
        <span className="media-chip absolute bottom-3 right-3 hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] sm:inline-flex">
          <Maximize2 className="size-3" aria-hidden="true" />
          Hover to zoom
        </span>
      </div>

      {/* Thumbnail rail — renders once a product carries multiple shots */}
      {images.length > 1 && (
        <div className="flex gap-2">
          {images.map((img, i) => (
            <button
              key={img}
              onClick={() => setActive(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === active}
              className={cn(
                "relative size-16 overflow-hidden rounded-md border bg-surface-2 transition-colors",
                i === active ? "border-accent" : "border-line hover:border-line-strong",
              )}
            >
              <Image
                src={img}
                alt=""
                fill
                sizes="64px"
                className={cn("object-cover", isGame && "object-contain p-1")}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
