"use client";

import { useEffect, useRef } from "react";

import { isHolidayWindow } from "@/lib/holiday-window";

/**
 * Site-wide holiday snowfall — v3: proper white snow, the way it looks in
 * the reference art — small soft round flakes, not crystals.
 *
 * Each flake is a pre-rendered radial-gradient sprite (bright white core,
 * feathered halo) blitted with per-flake speed, sway and opacity. Two depth
 * layers give parallax: far flakes are tiny, slow and faint; near flakes are
 * larger, faster and brighter. On the light theme pure white would vanish,
 * so sprites there get a faint cool-grey rim baked into the halo — still
 * reading as white snow, but visible against paper-white surfaces.
 *
 * Behaviour contract:
 * - Canvas sits ABOVE content but BELOW header chrome (z-30) and is
 *   pointer-events-none, so it can never intercept a click.
 * - Falls continuously, wrapping from the bottom edge back to the top,
 *   for as long as the page is open — full viewport, every route.
 * - Skips entirely under prefers-reduced-motion, the calm appearance
 *   setting (html[data-rgb="off"]) and outside Nov 20 – Jan 7.
 * - print:hidden keeps flakes out of downloaded invoices.
 */
export function HolidaySnow() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isHolidayWindow(new Date())) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (document.documentElement.dataset.rgb === "off") return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    interface Flake {
      x: number;
      y: number;
      size: number;
      speed: number;
      sway: number;
      phase: number;
      alpha: number;
    }

    /** Soft round flake: white core, feathered halo. Light theme adds a
        faint cool rim so the white stays visible on pale surfaces. */
    const makeSprite = (px: number, light: boolean): HTMLCanvasElement => {
      const c = document.createElement("canvas");
      c.width = px;
      c.height = px;
      const g = c.getContext("2d");
      if (!g) return c;
      const half = px / 2;
      const grad = g.createRadialGradient(half, half, 0, half, half, half);
      if (light) {
        grad.addColorStop(0, "rgba(255,255,255,0.98)");
        grad.addColorStop(0.42, "rgba(255,255,255,0.92)");
        grad.addColorStop(0.58, "rgba(126,142,188,0.38)");
        grad.addColorStop(1, "rgba(126,142,188,0)");
      } else {
        grad.addColorStop(0, "rgba(255,255,255,1)");
        grad.addColorStop(0.4, "rgba(255,255,255,0.9)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
      }
      g.fillStyle = grad;
      g.beginPath();
      g.arc(half, half, half, 0, Math.PI * 2);
      g.fill();
      return c;
    };

    const SIZES = [6, 9, 13, 18];
    const darkSet = SIZES.map((s) => makeSprite(s, false));
    const lightSet = SIZES.map((s) => makeSprite(s, true));

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let raf = 0;

    const spawn = (anywhere: boolean): Flake => {
      const size = Math.random();
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -24,
        size,
        // Depth: far flakes (small) drift slowly, near flakes fall faster
        speed: 0.5 + size * 1.25 + Math.random() * 0.3,
        sway: 0.4 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + size * 0.55,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.min(110, Math.round((width * height) / 20000));
      flakes = Array.from({ length: target }, () => spawn(true));
    };

    const tick = (t: number) => {
      const dark = document.documentElement.classList.contains("dark");
      const set = dark ? darkSet : lightSet;
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.y += f.speed;
        f.x += Math.sin(t / 1600 + f.phase) * f.sway * 0.3;
        if (f.y > height + 24) Object.assign(f, spawn(false));
        if (f.x < -24) f.x = width + 24;
        else if (f.x > width + 24) f.x = -24;
        const idx = Math.min(3, Math.floor(f.size * 4));
        const sprite = set[idx];
        // Draw at half the sprite size — the halo feathers outward, so the
        // visible core is roughly half the canvas dimension
        const scale = (0.55 + f.size * 0.75) * 0.5;
        ctx.globalAlpha = f.alpha;
        ctx.drawImage(
          sprite,
          f.x - (sprite.width / 2) * scale,
          f.y - (sprite.height / 2) * scale,
          sprite.width * scale,
          sprite.height * scale,
        );
      }
      ctx.globalAlpha = 1;
      raf = window.requestAnimationFrame(tick);
    };

    resize();
    raf = window.requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 print:hidden"
    />
  );
}
