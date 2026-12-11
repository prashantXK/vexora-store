"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { useActiveCampaign, useNow } from "@/hooks/use-active-campaign";
import { campaignCountdown } from "@/lib/services/campaign";
import { HERO_IMAGES } from "@/lib/seed/images";

/**
 * Homepage editorial banner — the same photograph and frame in both
 * states (no layout shift when a campaign resolves after mount):
 * evergreen vault copy by default, config-driven campaign copy plus a
 * faint campaign-tinted wash while a seasonal window is live.
 */
export function CampaignBanner() {
  const campaign = useActiveCampaign();
  const now = useNow();
  const countdown = campaign && now ? campaignCountdown(campaign.endsAt, now) : null;

  return (
    <div className="img-on-media relative flex min-h-56 items-center overflow-hidden rounded-xl border border-line bg-surface-2 sm:min-h-64">
      {HERO_IMAGES.setup && (
        <Image
          src={HERO_IMAGES.setup}
          alt="A dark gaming room with an RGB-lit battlestation"
          fill
          sizes="(max-width: 640px) 100vw, 1200px"
          className="object-cover ken-burns"
        />
      )}
      {/* Gaming-setup b-roll — a silent looping video cut from the catalog's
          own setup photos (Ken-Burns crossfade ring). The photo above stays
          underneath as the poster/fallback if the video cannot load. */}
      <video
        className="absolute inset-0 size-full object-cover"
        src="/videos/gaming-loop.mp4"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster={HERO_IMAGES.setup}
        aria-hidden="true"
      />
      {campaign && (
        <span
          aria-hidden="true"
          className="absolute inset-0 z-[1] opacity-[0.16]"
          style={{ background: "linear-gradient(120deg, var(--rgb-1), var(--rgb-3))" }}
        />
      )}
      <span aria-hidden="true" className="img-scrim-full absolute inset-0" />
      <div className="relative z-[2] mx-auto max-w-lg px-6 py-12 text-center sm:py-16">
        {campaign ? (
          <>
            <p className="text-eyebrow">
              {campaign.eyebrow}
              {countdown ? ` · ends in ${countdown}` : ""}
            </p>
            <h2 className="text-display mt-3 text-3xl sm:text-4xl">{campaign.headline}</h2>
            <p className="mx-auto mt-3 max-w-md text-[14px] leading-relaxed text-fg-muted">
              {campaign.blurb}
            </p>
            {/* primary variant: img-on-media forces .text-fg to white, which
                turns solid secondary buttons white-on-white in light mode */}
            <Button variant="primary" className="mt-6" asChild>
              <Link href={campaign.ctaHref}>
                {campaign.ctaLabel}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </>
        ) : (
          <>
            <p className="text-eyebrow">The vault</p>
            <h2 className="text-display mt-3 text-3xl sm:text-4xl">
              Built for the way India plays.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[14px] leading-relaxed text-fg-muted">
              Late-night lobbies, launch-day lines, Sunday disc swaps — one
              store that treats gaming hardware like the collectible it is.
            </p>
            <Button variant="primary" className="mt-6" asChild>
              <Link href="/c/all">
                Explore the catalog
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
