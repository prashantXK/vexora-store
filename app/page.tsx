import { ArrowRight, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { CampaignBanner } from "@/components/campaign/campaign-banner";
import { CampaignChip, CampaignCountdown } from "@/components/campaign/campaign-chip";
import { HeroCtas } from "@/components/campaign/hero-ctas";
import { HolidayChip } from "@/components/holiday/holiday-chip";
import { LogoMark } from "@/components/brand/logo";
import { PlatformMonogram } from "@/components/product/cover-tile";
import { ProductRail } from "@/components/product/product-rail";
import { Reveal } from "@/components/motion/reveal";
import { Price, StockIndicator } from "@/components/product/price";
import { ProductCard } from "@/components/product/product-card";
import { QuickAdd } from "@/components/product/quick-add";
import { AmbientGlow } from "@/components/rgb/ambient-glow";
import { Separator } from "@/components/ui/separator";
import { site } from "@/lib/config/site";
import { discountPercent } from "@/lib/format/currency";
import { HERO_IMAGES } from "@/lib/seed/images";
import { getAllProducts } from "@/lib/services/catalog";
import { getActiveBundles } from "@/lib/services/bundles";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/catalog";

/**
 * Storefront homepage — Phase 2 visual storefront: config-driven seasonal
 * campaign engine, hero commerce and RGB merchandising over the image-led
 * catalog. Every photo belongs to a real catalog entry; nothing decorative
 * is hardcoded to a season or a fake product.
 */

const PLATFORM_TILES: { slug: string; name: string; blurb: string; hue: string; span: string }[] = [
  {
    slug: "playstation",
    name: "PlayStation",
    blurb: "PS5 Slim, DualSense Edge and first-party discs.",
    hue: "#3B7DD8",
    span: "md:col-span-2 md:row-span-2",
  },
  {
    slug: "xbox",
    name: "Xbox",
    blurb: "Series X|S hardware and Game Pass-ready gear.",
    hue: "#4C9A3F",
    span: "",
  },
  {
    slug: "nintendo",
    name: "Nintendo",
    blurb: "Switch OLED and Lite for play anywhere.",
    hue: "#E4636D",
    span: "",
  },
  {
    slug: "physical-games",
    name: "Physical Games",
    blurb: "Original discs, sealed and India-region checked.",
    hue: "#8B7CFF",
    span: "md:col-span-2",
  },
];

const GEAR_TILES: { slug: string; name: string; hue: string }[] = [
  { slug: "controllers", name: "Controllers", hue: "#3B7DD8" },
  { slug: "headsets", name: "Headsets", hue: "#8B7CFF" },
  { slug: "keyboards-mice", name: "Keyboards & Mice", hue: "#8A93A8" },
  { slug: "gaming-monitors", name: "Gaming Monitors", hue: "#3FD9E8" },
  { slug: "pc-gaming", name: "PC Gaming", hue: "#4C9A3F" },
  { slug: "accessories", name: "Accessories", hue: "#E4636D" },
  { slug: "gaming-chairs", name: "Gaming Chairs", hue: "#E4636D" },
];

/** Category imagery resolves to real catalog photos (never standalone art). */
function categoryImage(slug: string, bySlug: Map<string, Product>): string | undefined {
  switch (slug) {
    case "playstation":
      return bySlug.get("playstation-5-slim-digital")?.image;
    case "xbox":
      return bySlug.get("xbox-series-x")?.image;
    case "nintendo":
      return bySlug.get("nintendo-switch-oled-neon")?.image;
    case "physical-games":
      return HERO_IMAGES.cases;
    case "controllers":
      return bySlug.get("dualsense-edge-controller")?.image;
    case "headsets":
      return bySlug.get("hyperx-cloud-3-wireless")?.image;
    case "keyboards-mice":
      return bySlug.get("logitech-g502-x")?.image;
    case "gaming-monitors":
      return bySlug.get("lg-ultragear-24-180hz")?.image;
    case "gaming-chairs":
      return bySlug.get("green-soul-beast-series-t80")?.image;
    case "pc-gaming":
      return bySlug.get("hp-victus-15-gaming-laptop")?.image;
    case "accessories":
      return bySlug.get("playstation-heritage-logo-tee")?.image;
    default:
      return undefined;
  }
}

function categoryCount(slug: string, counts: Map<string, number>): number {
  return counts.get(slug) ?? 0;
}

/** Hero media composition — real products, real prices, cinematic idle motion. */
function HeroVisual({ hero, side }: { hero?: Product; side?: Product }) {
  return (
    <div className="relative mx-auto mt-12 w-full max-w-lg lg:mt-0 lg:max-w-none">
      <div
        aria-hidden="true"
        className="absolute -inset-10 -z-10 rounded-full bg-accent/15 blur-3xl"
      />
      <div className="img-shine hero-float relative aspect-[5/4] overflow-hidden rounded-xl border border-line-strong bg-surface-2 shadow-pop">
        {hero?.image && (
          <Image
            src={hero.image}
            alt="PlayStation 5 Slim console with DualSense controllers — retail bundle"
            fill
            priority
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 540px"
            className="object-cover"
          />
        )}
      </div>

      {hero && (
        <div className="media-chip img-on-media absolute bottom-4 left-4 z-[3] max-w-[calc(100%-2rem)] rounded-lg px-4 py-3 shadow-pop">
          <p className="text-eyebrow">
            {hero.brand} · in the vault now
          </p>
          <p className="mt-1 text-sm font-semibold leading-tight">{hero.name}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <Price price={hero.price} mrp={hero.mrp} />
            <StockIndicator stock={hero.stock} />
            <QuickAdd product={hero} />
          </div>
        </div>
      )}

      {side?.image && (
        <div className="hero-float-delay absolute -left-6 top-6 z-[3] hidden w-36 overflow-hidden rounded-lg border border-line-strong shadow-pop sm:block lg:-left-10 lg:w-44">
          <div className="img-shine relative aspect-[4/3] bg-surface-2">
            <Image
              src={side.image}
              alt={side.name}
              fill
              sizes="176px"
              className="object-cover"
            />
          </div>
          <p className="truncate bg-surface-1 px-2.5 py-1.5 text-[11px] font-medium text-fg-muted">
            {side.name}
          </p>
        </div>
      )}
    </div>
  );
}

/** Deals band card — image-led, RGB-lit on hover, live MRP math. */
function DealCard({ product }: { product: Product }) {
  const pct = discountPercent(product.price, product.mrp);
  return (
    <Link
      href={`/p/${product.slug}`}
      aria-label={`${product.name} — see the deal`}
      className="img-on-media rgb-edge group relative block overflow-hidden rounded-lg border border-line bg-surface-2 transition-colors hover:border-line-strong"
    >
      <div className="img-shine relative aspect-[16/10]">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-105"
          />
        ) : (
          // No photo in the vault yet — composed monogram tile instead of a
          // broken image icon (missing asset, never a fake placeholder).
          <span className="absolute inset-0 grid place-items-center bg-surface-3">
            <PlatformMonogram platform={product.platforms[0]} className="size-16" />
          </span>
        )}
        <span aria-hidden="true" className="img-scrim-bottom absolute inset-0" />
        {pct > 0 && (
          <span className="media-chip absolute right-3 top-3 z-[2] rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums">
            −{pct}%
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 z-[2] p-4">
          <p className="text-eyebrow">{product.brand}</p>
          <h3 className="mt-1 line-clamp-1 font-display text-sm font-semibold tracking-tight">
            {product.name}
          </h3>
          <Price price={product.price} mrp={product.mrp} size="sm" className="mt-1.5" />
        </div>
      </div>
    </Link>
  );
}

export default async function HomePage() {
  const products = await getAllProducts();
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const counts = new Map<string, number>();
  for (const p of products) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);

  // Trending = live deals first, then the newest arrivals — catalog truth, not invented popularity.
  const trending = [...products]
    .sort(
      (a, b) =>
        Number(b.badges.includes("DEAL")) - Number(a.badges.includes("DEAL")) ||
        b.releaseDate.localeCompare(a.releaseDate),
    )
    .slice(0, 12);

  const deals = products.filter((p) => p.badges.includes("DEAL")).slice(0, 10);

  /** Gifting shelf — hard price ceiling against real selling prices. */
  const GIFT_PRICE_CAP = 5000;
  const giftPicks = products
    .filter((p) => p.price <= GIFT_PRICE_CAP && p.stock > 0)
    .sort(
      (a, b) =>
        Number(b.badges.includes("DEAL")) - Number(a.badges.includes("DEAL")) ||
        a.price - b.price,
    )
    .slice(0, 12);

  return (
    <div className="flex flex-col">
      {/* ── HERO ─────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-line">
        <AmbientGlow />
        <div className="container-v relative grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-24">
          <div className="max-w-2xl">
            <Reveal>
              <p className="text-eyebrow flex items-center gap-2">
                <LogoMark className="size-4 text-accent" />
                {site.name} · India
              </p>
            </Reveal>
            {/* Campaign chip — fixed-height slot, fills only while a window is live */}
            <div className="mt-2">
              <CampaignChip />
            </div>
            {/* Holiday pill — only renders Nov 20 – Jan 7, anchors to Vault deals */}
            <HolidayChip />
            <Reveal delay={0.05}>
              <h1 className="text-display mt-5 text-[clamp(2.6rem,7vw,4.8rem)]">
                Enter the world
                <br />
                of <span className="text-accent">gaming</span>.
              </h1>
            </Reveal>
            {/* Brand motto — flanked by purple rules, echoing the logo art */}
            <Reveal delay={0.08}>
              <p className="mt-4 flex items-center gap-3 font-mono text-[11px] font-semibold uppercase tracking-[0.34em] text-fg-subtle">
                <span aria-hidden="true" className="h-px w-8 bg-accent/60" />
                {site.taglineCaps}
                <span aria-hidden="true" className="h-px w-8 bg-accent/60" />
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-fg-muted sm:text-lg">
                Consoles, original physical discs, peripherals and collectibles —
                one premium vault for PlayStation, Xbox, Nintendo and PC. Built
                for Indian gamers, priced in INR.
              </p>
            </Reveal>
            <Reveal delay={0.15}>
              <div className="mt-8">
                <HeroCtas />
              </div>
            </Reveal>
            <Reveal delay={0.2}>
              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.16em] text-fg-subtle">
                <span>PS5</span>
                <span aria-hidden="true" className="text-line-strong">/</span>
                <span>Series X|S</span>
                <span aria-hidden="true" className="text-line-strong">/</span>
                <span>Switch</span>
                <span aria-hidden="true" className="text-line-strong">/</span>
                <span>PC</span>
                <span aria-hidden="true" className="text-line-strong">/</span>
                <span className="text-accent">One vault</span>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.15} y={20} className="min-w-0">
            <HeroVisual
              hero={bySlug.get("playstation-5-slim-disc")}
              side={bySlug.get("dualsense-edge-controller")}
            />
          </Reveal>
        </div>
        <div className="rgb-line relative mx-auto w-full max-w-7xl" />
      </section>

      {/* ── SHOP BY PLATFORM — image-backed asymmetric tiles ─── */}
      <section className="container-v py-14 sm:py-20">
        <Reveal>
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-eyebrow">Catalog</p>
              <h2 className="text-display mt-2 text-3xl sm:text-4xl">Shop by platform</h2>
            </div>
            <Link
              href="/c/all"
              className="group hidden shrink-0 items-center gap-1 text-sm font-medium text-accent sm:inline-flex"
            >
              All products
              <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>

        <div className="mt-8 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {PLATFORM_TILES.map((tile, i) => {
            const img = categoryImage(tile.slug, bySlug);
            return (
              <Reveal key={tile.slug} delay={0.04 * i} className={cn("h-full", tile.span)}>
                <Link
                  href={`/c/${tile.slug}`}
                  className={cn(
                    "group relative block h-full min-h-44 overflow-hidden rounded-lg border border-line",
                    img ? "bg-surface-2 transition-colors hover:border-line-strong" : "bg-surface-1 p-5 transition-colors hover:border-line-strong",
                  )}
                >
                  {img ? (
                    <>
                      <Image
                        src={img}
                        alt={`${tile.name} — category highlights`}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 40vw"
                        className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-105"
                      />
                      <span aria-hidden="true" className="img-scrim-full absolute inset-0" />
                      <div className="img-on-media absolute inset-x-0 bottom-0 z-[2] p-5">
                        <h3 className="font-display text-lg font-semibold tracking-tight">
                          {tile.name}
                        </h3>
                        <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">
                          {tile.blurb}
                        </p>
                        <div className="mt-3 flex items-center justify-between">
                          <span className="font-mono text-[11px] uppercase tracking-[0.14em]">
                            {categoryCount(tile.slug, counts)} products
                          </span>
                          <ArrowUpRight
                            className="size-4 transition-[color,transform] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          backgroundImage: `radial-gradient(120% 120% at 100% 0%, ${tile.hue}1F 0%, transparent 55%)`,
                        }}
                      />
                      <div className="relative flex h-full flex-col justify-between">
                        <div>
                          <h3 className="font-display text-lg font-semibold tracking-tight text-fg">
                            {tile.name}
                          </h3>
                          <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">
                            {tile.blurb}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between">
                          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-subtle">
                            {categoryCount(tile.slug, counts)} products
                          </span>
                          <ArrowUpRight
                            className="size-4 text-fg-subtle transition-[color,transform] group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </Link>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.1}>
          <div className="mt-3 flex flex-wrap gap-2">
            {GEAR_TILES.map((tile) => {
              const img = categoryImage(tile.slug, bySlug);
              return (
                <Link
                  key={tile.slug}
                  href={`/c/${tile.slug}`}
                  className="group inline-flex items-center gap-2 rounded-full border border-line bg-surface-1 py-1.5 pl-1.5 pr-4 text-[13px] font-medium text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
                >
                  {img ? (
                    <span className="relative size-7 overflow-hidden rounded-full border border-line">
                      <Image src={img} alt="" fill sizes="28px" className="object-cover" />
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="mx-1.5 size-2 rounded-full"
                      style={{ backgroundColor: tile.hue }}
                    />
                  )}
                  {tile.name}
                  <span className="font-mono text-[10px] text-fg-subtle">
                    {categoryCount(tile.slug, counts)}
                  </span>
                </Link>
              );
            })}
          </div>
        </Reveal>
      </section>

      {/* ── TRENDING NOW — swipeable catalog rail ────────────── */}
      <section className="border-y border-line bg-bg-subtle py-14 sm:py-20">
        <div className="container-v">
          <Reveal>
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-eyebrow">Catalog</p>
                <h2 className="text-display mt-2 text-3xl sm:text-4xl">Trending in the vault</h2>
              </div>
              <Link
                href="/c/all"
                className="group hidden shrink-0 items-center gap-1 text-sm font-medium text-accent sm:inline-flex"
              >
                All products
                <ArrowUpRight
                  className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </Reveal>
        </div>
        <div className="container-v mt-8">
          <Reveal delay={0.06}>
            <ProductRail ariaLabel="Trending products in the vault">
              {trending.map((p) => (
                <div
                  key={p.id}
                  className="w-[240px] shrink-0 snap-start sm:w-[264px]"
                >
                  <ProductCard product={p} className="h-full bg-surface-1" />
                </div>
              ))}
            </ProductRail>
          </Reveal>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.16em] text-fg-subtle">
            Auto-rotating showcase · use the arrows · live deals surface first
          </p>
        </div>
      </section>

      {/* ── VAULT DEALS — image band with real MRP math ──────── */}
      <section id="vault-deals" className="container-v scroll-mt-24 py-14 sm:py-20">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-eyebrow">Savings</p>
              <h2 className="text-display mt-2 text-3xl sm:text-4xl">Vault deals</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">
                Price drops live on the catalog right now — every discount is
                computed against real MRP, never invented.
              </p>
            </div>
            <CampaignCountdown />
          </div>
        </Reveal>
        <div className="mt-8">
          <Reveal delay={0.06}>
            <ProductRail ariaLabel="Vault deals carousel">
              {deals.map((p) => (
                <div key={p.id} className="w-[300px] shrink-0 snap-start">
                  <DealCard product={p} />
                </div>
              ))}
            </ProductRail>
          </Reveal>
        </div>
      </section>

      {/* ── GIFT PICKS — honest price ceiling, catalog truth ─── */}
      <section className="container-v py-14 sm:py-20">
        <Reveal>
          <div className="max-w-2xl">
            <p className="text-eyebrow">Gifting</p>
            <h2 className="text-display mt-2 text-3xl sm:text-4xl">
              Gift picks under ₹5,000
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">
              Small-price joy from the same catalog — controllers, discs and
              desk upgrades, filtered live by real selling price. Never
              invented bundles, never inflated MRP.
            </p>
          </div>
        </Reveal>
        <div className="mt-8">
          <Reveal delay={0.06}>
            <ProductRail ariaLabel="Gift picks under five thousand rupees">
              {giftPicks.map((p) => (
                <div key={p.id} className="w-[240px] shrink-0 snap-start sm:w-[264px]">
                  <ProductCard product={p} className="h-full" />
                </div>
              ))}
            </ProductRail>
          </Reveal>
        </div>
      </section>

      {/* ── CAMPAIGN BANNER — seasonal crossfade, evergreen fallback ── */}
      {/* ── BUNDLES — only when the operators assemble some ── */}
      <Suspense fallback={null}>
        <HomeBundles />
      </Suspense>

      <section className="container-v pb-14 sm:pb-20">
        <Reveal>
          <CampaignBanner />
        </Reveal>
      </section>

      <Separator className="mt-14" />
      <p className="py-6 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-fg-subtle">
        {site.name} — {site.tagline}
      </p>
    </div>
  );
}

/**
 * Homepage bundles strip (Phase 7). Renders only when active bundles
 * exist — no seeded filler; the empty case is simply absent.
 */
async function HomeBundles() {
  const bundles = await getActiveBundles();
  if (bundles.length === 0) return null;
  const first = bundles[0];

  return (
    <section className="container-v pb-14 sm:pb-20">
      <Reveal>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-eyebrow">Bundles</p>
            <h2 className="text-display mt-1 text-2xl sm:text-3xl">The setup, priced as one</h2>
          </div>
          <Link href="/bundles" className="flex items-center gap-1 text-sm font-medium text-accent hover:underline">
            All bundles <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
        <Link
          href={`/bundles/${first.slug}`}
          className="rgb-edge mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-surface-1 p-5 transition-colors hover:border-line-strong"
        >
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold text-fg">{first.name}</p>
            <p className="mt-0.5 text-[12px] text-fg-subtle">
              {first.items.length} products · {first.discountPct}% off the sum of member prices
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex -space-x-3">
              {first.items.slice(0, 4).map((item) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={item.productId}
                  src={item.image ?? "/file.svg"}
                  alt={item.name}
                  className="size-12 rounded-md border-2 border-surface-1 object-cover"
                />
              ))}
            </div>
            <div className="text-right">
              <p className="text-price text-lg font-semibold text-accent">
                ₹{(first.pricePaise / 100).toLocaleString("en-IN")}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-wide text-fg-subtle line-through">
                ₹{(first.listPaise / 100).toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        </Link>
      </Reveal>
    </section>
  );
}
