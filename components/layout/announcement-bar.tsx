"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { useActiveCampaign } from "@/hooks/use-active-campaign";
import { announcementMessages } from "@/lib/config/site";

/**
 * Slim utility strip above the header. Campaign-aware: while a seasonal
 * window is live its announcement is pinned first, otherwise the configured
 * utility messages cycle with a crossfade; static text under reduced motion
 * is fine since the swap is opacity-only and content never blocks interaction.
 */
export interface BannerMessage {
  id: string;
  message: string;
  href: string | null;
  tone: string;
}

/**
 * Slim utility strip above the header. DB banners (admin Marketing) lead,
 * then the seasonal campaign, then the configured utility messages — all
 * cycling with a crossfade; static text under reduced motion.
 */
export function AnnouncementBar({ banners = [] }: { banners?: BannerMessage[] }) {
  const campaign = useActiveCampaign();
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  const rotation: { text: string; href: string | null; tone: string }[] = [
    ...banners.map((b) => ({ text: b.message, href: b.href, tone: b.tone })),
    ...(campaign ? [{ text: campaign.announcement, href: null as string | null, tone: "neutral" }] : []),
    ...announcementMessages.map((m) => ({ text: m, href: null as string | null, tone: "neutral" })),
  ];
  const messages = rotation;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return; // stay on the first message
    const id = setInterval(() => {
      setVisible(false);
      window.setTimeout(() => {
        setIndex((i) => (i + 1) % messages.length);
        setVisible(true);
      }, 250);
    }, 6000);
    return () => clearInterval(id);
  }, [messages.length]);

  // Modulo clamp keeps the index valid if the message set shrinks when a
  // campaign expires; DB banners lead the rotation.
  const message = messages[index % messages.length];
  const toneClass =
    message.tone === "accent" ? "text-accent" : message.tone === "success" ? "text-success" : "text-fg-muted";

  return (
    <div className="site-chrome border-b border-line bg-bg-subtle">
      <div className="container-v flex h-9 items-center justify-between">
        <p
          aria-live="polite"
          className={`text-[11px] tracking-wide transition-opacity duration-250 ${
            visible ? "opacity-100" : "opacity-0"
          } ${toneClass}`}
        >
          {message.href ? (
            <Link href={message.href} className="font-medium underline decoration-dotted underline-offset-2 hover:opacity-80">
              {message.text}
            </Link>
          ) : (
            message.text
          )}
        </p>
        <span className="hidden font-mono text-[10px] tracking-[0.16em] text-fg-subtle sm:block">
          IND · INR · EN
        </span>
      </div>
    </div>
  );
}
