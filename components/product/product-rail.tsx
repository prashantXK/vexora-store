"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";

/** Card gap matches the gap-4 used by the flex track below. */
const TRACK_GAP = 16;
const AUTO_ADVANCE_MS = 3800;
const TOUCH_RESUME_MS = 8000;
const NUDGE_RESUME_MS = 6000;

/**
 * Product rail — the homepage carousel. Smooth, slow auto-drift keeps the
 * showcase moving on its own; round arrow buttons let the user take over;
 * any hover, focus or touch pauses it; reaching the end loops back to the
 * first card. Honors prefers-reduced-motion (no auto-advance).
 */
export function ProductRail({
  ariaLabel,
  className,
  trackClassName,
  children,
}: {
  ariaLabel: string;
  className?: string;
  trackClassName?: string;
  children: ReactNode;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const resumeTimer = useRef<number | undefined>(undefined);

  // Hover (mouse) pauses indefinitely; touch/nudge pauses on a timer.
  const [hoverPaused, setHoverPaused] = useState(false);
  const [interactPaused, setInteractPaused] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const step = useCallback(() => {
    const el = scroller.current;
    if (!el) return 280;
    const first = el.firstElementChild as HTMLElement | null;
    return first ? first.offsetWidth + TRACK_GAP : 280;
  }, []);

  const updateEnds = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 8);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    updateEnds();
    window.addEventListener("resize", updateEnds);
    return () => window.removeEventListener("resize", updateEnds);
  }, [updateEnds]);

  const pauseBriefly = useCallback((ms: number) => {
    setInteractPaused(true);
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => setInteractPaused(false), ms);
  }, []);

  useEffect(() => () => window.clearTimeout(resumeTimer.current), []);

  const nudge = useCallback(
    (dir: 1 | -1) => {
      pauseBriefly(NUDGE_RESUME_MS);
      scroller.current?.scrollBy({ left: dir * step(), behavior: "smooth" });
    },
    [pauseBriefly, step],
  );

  // Slow showcase drift — one card at a time, looping back at the end.
  useEffect(() => {
    if (hoverPaused || interactPaused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      const el = scroller.current;
      if (!el || document.hidden) return;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: step(), behavior: "smooth" });
      }
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(id);
  }, [hoverPaused, interactPaused, step]);

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      className={cn("relative", className)}
    >
      <div
        ref={scroller}
        onScroll={updateEnds}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setHoverPaused(true);
          else pauseBriefly(TOUCH_RESUME_MS);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setHoverPaused(false);
        }}
        onFocusCapture={() => setHoverPaused(true)}
        onBlurCapture={() => setHoverPaused(false)}
        onTouchStart={() => pauseBriefly(TOUCH_RESUME_MS)}
        className={cn(
          "no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0",
          trackClassName,
        )}
      >
        {children}
      </div>

      {/* Arrow controls — desktop only; touch users swipe the track */}
      <button
        type="button"
        onClick={() => nudge(-1)}
        aria-label="Scroll backward"
        disabled={atStart}
        className={cn(
          "absolute left-2 top-1/2 z-10 hidden size-9 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface-1 shadow-pop",
          "text-fg transition-[opacity,border-color] hover:border-line-strong hover:text-accent",
          "disabled:pointer-events-none disabled:opacity-0 sm:grid",
        )}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => nudge(1)}
        aria-label="Scroll forward"
        disabled={atEnd}
        className={cn(
          "absolute right-2 top-1/2 z-10 hidden size-9 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface-1 shadow-pop",
          "text-fg transition-[opacity,border-color] hover:border-line-strong hover:text-accent",
          "disabled:pointer-events-none disabled:opacity-0 sm:grid",
        )}
      >
        <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
