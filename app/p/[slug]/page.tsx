import { Check, Gamepad2, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PlatformMonogram } from "@/components/product/cover-tile";
import { ProductGallery } from "@/components/product/product-gallery";
import { CompareButton } from "@/components/product/compare-button";
import { PriceAlertArea } from "@/components/product/price-alert-area";
import { ReviewSection } from "@/components/product/review-section";
import { Price, StockIndicator } from "@/components/product/price";
import { ProductGrid } from "@/components/product/product-grid";
import { PincodeChecker, PurchaseBox } from "@/components/product/purchase";
import { VariantPurchaseArea } from "@/components/product/variant-purchase";
import { Reveal } from "@/components/motion/reveal";
import { ConditionBadge, ProductBadgeTag } from "@/components/ui/badge";
import { AmbientGlow } from "@/components/rgb/ambient-glow";
import { Skeleton } from "@/components/ui/skeleton";
import { getSessionUser } from "@/lib/auth/session";
import { site } from "@/lib/config/site";
import { getBundlesForProduct } from "@/lib/services/bundles";
import { getAllProducts, getCategory, getProduct, getRelatedProducts } from "@/lib/services/catalog";
import { isWishlisted } from "@/lib/services/wishlist";
import { formatINR } from "@/lib/format/currency";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const products = await getAllProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.shortDescription,
    alternates: { canonical: `/p/${slug}` },
    openGraph: { title: product.name, description: product.shortDescription, type: "website" },
  };
}

/** JSON-LD: honest data only — no fabricated ratings, no fake stock. */
function ProductJsonLd({
  product,
}: {
  product: NonNullable<Awaited<ReturnType<typeof getProduct>>>;
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription,
    image: product.image ? [product.image] : undefined,
    sku: product.id,
    brand: { "@type": "Brand", name: product.brand },
    ...(product.rating !== null && product.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.reviewCount,
          },
        }
      : {}),
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: product.price,
      availability:
        product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition:
        product.condition === "NEW"
          ? "https://schema.org/NewCondition"
          : "https://schema.org/UsedCondition",
      url: `${site.url.replace(/\/$/, "")}/p/${product.slug}`,
    },
  };
  return (
    <script
      type="application/ld+json"
      // JSON.stringify of a fixed-shape object; no user HTML flows in here.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

function ProductSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
      <Skeleton className="aspect-[4/3] w-full" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  );
}

function SpecTable({ specs }: { specs: { label: string; value: string }[] }) {
  return (
    <dl className="grid gap-x-8 sm:grid-cols-2">
      {specs.map((spec) => (
        <div key={spec.label} className="flex flex-col gap-0.5 border-b border-line py-2.5">
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-subtle">
            {spec.label}
          </dt>
          <dd className="text-[13px] leading-snug text-fg">{spec.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function ProductPage({ params }: PageProps) {
  return (
    <div className="container-v py-10 sm:py-14">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductPageContent params={params} />
      </Suspense>
    </div>
  );
}

async function ProductPageContent({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();


  const isGame = product.category === "physical-games";

  const [category, related, user, bundles] = await Promise.all([
    getCategory(product.category),
    getRelatedProducts(product, 4),
    getSessionUser(),
    getBundlesForProduct(product.id),
  ]);

  const wishlisted = user
    ? await isWishlisted(user.id, product.id)
    : false;


  return (
    <>
      <ProductJsonLd product={product} />
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8">
        <ol className="flex flex-wrap items-center gap-2 text-xs text-fg-subtle">
          <li>
            <Link href="/" className="transition-colors hover:text-fg">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/c/${product.category}`} className="transition-colors hover:text-fg">
              {category?.name ?? "Catalog"}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="max-w-52 truncate text-fg-muted">
            {product.name}
          </li>
        </ol>
      </nav>

      {/* ── Product hero: visual + commerce column ── */}
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="relative">
          <AmbientGlow className="opacity-60" />
          <div className="relative">
            <ProductGallery product={product} />
          </div>
          <p className="mt-3 text-right font-mono text-[10px] uppercase tracking-[0.14em] text-fg-subtle">
            Photography served from the catalog asset records — CDN-hosted originals land before launch
          </p>
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            {product.badges.map((b) => (
              <ProductBadgeTag key={b} badge={b} />
            ))}
            <ConditionBadge condition={product.condition} />
          </div>

          <p className="text-eyebrow mt-4">{product.brand}</p>
          <h1 className="text-display mt-1.5 text-3xl sm:text-4xl">{product.name}</h1>

          {/* Compatibility is data, shown explicitly */}
          {product.platforms.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {product.platforms.map((pl) => (
                <span
                  key={pl}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-1 py-1 pl-1 pr-3 text-xs text-fg-muted"
                >
                  <PlatformMonogram platform={pl} className="size-5 text-[9px]" />
                  {pl}
                </span>
              ))}
            </div>
          )}

          {product.variants.length > 0 ? (
            <div className="mt-5">
              <p className="text-[11px] uppercase tracking-[0.14em] text-fg-subtle">From</p>
              <p className="text-price mt-0.5 text-2xl font-semibold text-fg">
                {formatINR(Math.min(product.price, ...product.variants.map((v) => v.price)))}
              </p>
            </div>
          ) : (
            <div className="mt-5 flex items-center gap-4">
              <Price price={product.price} mrp={product.mrp} size="lg" />
            </div>
          )}
          <div className="mt-2">
            <StockIndicator stock={product.stock} />
          </div>

          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-fg-muted">
            {product.description}
          </p>

          <div className="mt-6">
            {product.variants.length > 0 ? (
              <VariantPurchaseArea product={product} wishlisted={wishlisted} />
            ) : (
              <PurchaseBox product={product} wishlisted={wishlisted} />
            )}
          </div>

          {/* Phase 7: price-drop alerts + compare toggle */}
          <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
            <PriceAlertArea
              productId={product.id}
              productSlug={product.slug}
              priceRupees={product.price}
            />
            <div className="flex items-center gap-2">
              <CompareButton productId={product.id} label={product.name} />
              <span className="text-[13px] text-fg-muted">Add to compare</span>
            </div>
          </div>

          <div className="mt-6 grid gap-2 sm:grid-cols-3">
            {[
              { icon: ShieldCheck, label: "Original product" },
              { icon: Check, label: "GST invoice" },
              { icon: Check, label: "7-day returns*" },
            ].map((item, i) => (
              <div
                key={i}
                className="flex items-center gap-2 rounded-md border border-line bg-surface-1 px-3 py-2.5 text-xs text-fg-muted"
              >
                <item.icon className="size-3.5 text-success" aria-hidden="true" />
                {item.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Details band ── */}
      <div className="mt-16 grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
        <Reveal>
          <section aria-labelledby="specs-heading">
            <h2 id="specs-heading" className="text-display text-2xl">
              Technical specifications
            </h2>
            <div className="mt-5">
              <SpecTable specs={product.specs} />
            </div>

            {product.features.length > 0 && (
              <>
                <h3 className="text-display mt-8 text-lg">Highlights</h3>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {product.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-[13px] text-fg-muted">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </Reveal>

        <Reveal delay={0.08}>
          <div className="flex flex-col gap-4">
            {isGame && (
              <section className="rounded-lg border border-line bg-surface-1 p-5" aria-labelledby="game-details">
                <h2 id="game-details" className="flex items-center gap-2 font-display text-base font-semibold text-fg">
                  <Gamepad2 className="size-4 text-accent" aria-hidden="true" />
                  Game details
                </h2>
                <dl className="mt-3 flex flex-col divide-y divide-line">
                  {[
                    product.edition && { label: "Edition", value: product.edition },
                    product.genres && { label: "Genre", value: product.genres.join(", ") },
                    product.ageRating && { label: "Age rating", value: product.ageRating },
                    product.releaseDate && {
                      label: "Release date",
                      value: new Date(product.releaseDate).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      }),
                    },
                    product.languages && { label: "Languages", value: product.languages.join(" · ") },
                    product.multiplayer && { label: "Multiplayer", value: product.multiplayer },
                  ]
                    .filter(Boolean)
                    .map((row) => {
                      const { label, value } = row as { label: string; value: string };
                      return (
                        <div key={label} className="flex items-start justify-between gap-4 py-2.5">
                          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-subtle">
                            {label}
                          </dt>
                          <dd className="text-right text-[13px] text-fg">{value}</dd>
                        </div>
                      );
                    })}
                </dl>
              </section>
            )}

            {product.platforms.length > 0 && (
              <section className="rounded-lg border border-line bg-surface-1 p-5" aria-labelledby="compatibility">
                <h2 id="compatibility" className="font-display text-base font-semibold text-fg">
                  Compatibility
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-fg-muted">
                  Works with the platforms listed below. No compatibility is claimed beyond this list.
                </p>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {product.platforms.map((pl) => (
                    <li
                      key={pl}
                      className="rounded-full border border-line bg-surface-2 px-3 py-1 font-mono text-[11px] text-fg-muted"
                    >
                      {pl}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <PincodeChecker />
          </div>
        </Reveal>
      </div>

      {/* ── Reviews: real, moderated, never seeded ── */}
      <ReviewSection
        productId={product.id}
        productSlug={product.slug}
        aggregateRating={product.rating}
        aggregateCount={product.reviewCount}
      />

      {/* ── Bundles containing this product ── */}
      {bundles.length > 0 && (
        <section className="mt-16">
          <h2 className="text-display text-2xl">Money-saving bundles</h2>
          <p className="mt-1 text-[13px] text-fg-muted">
            This product ships in operator-curated bundles priced below the sum of its parts.
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {bundles.map((b) => (
              <Link
                key={b.id}
                href={`/bundles/${b.slug}`}
                className="flex items-center justify-between gap-4 rounded-lg border border-line bg-surface-1 p-4 transition-colors hover:border-line-strong"
              >
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-fg">{b.name}</p>
                  <p className="mt-0.5 text-[12px] text-fg-subtle">
                    {b.items.length} products · {b.discountPct}% off the sum
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-price text-sm font-semibold text-accent">
                    ₹{(b.pricePaise / 100).toLocaleString("en-IN")}
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-wide text-fg-subtle line-through">
                    ₹{(b.listPaise / 100).toLocaleString("en-IN")}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Related ── */}
      {related.length > 0 && (
        <section className="mt-16">
          <div className="flex items-end justify-between">
            <h2 className="text-display text-2xl">Pairs well with</h2>
            <Link
              href={`/c/${product.category}`}
              className="text-sm font-medium text-accent hover:underline"
            >
              More in {category?.name}
            </Link>
          </div>
          <ProductGrid products={related} className="mt-6" />
        </section>
      )}
    </>
  );
}
