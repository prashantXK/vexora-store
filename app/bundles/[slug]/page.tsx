import { ArrowLeft, Layers, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BundleAddButton } from "@/components/bundle/bundle-add-button";
import { Price, StockIndicator } from "@/components/product/price";
import { getBundleBySlug } from "@/lib/services/bundles";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const bundle = await getBundleBySlug(slug);
  if (!bundle) return { title: "Bundle not found" };
  return {
    title: `${bundle.name} — Bundle`,
    description: bundle.description ?? "A Vexora bundle.",
    alternates: { canonical: `/bundles/${slug}` },
  };
}

export default async function BundleDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const bundle = await getBundleBySlug(slug);
  if (!bundle) notFound();

  return (
    <div className="container-v py-10 sm:py-14">
      <Link
        href="/bundles"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-fg-muted transition-colors hover:text-accent"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" /> All bundles
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:gap-12">
        <div>
          <p className="text-eyebrow">Bundle</p>
          <h1 className="text-display mt-1 text-3xl sm:text-4xl">{bundle.name}</h1>
          {bundle.description && (
            <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-fg-muted">
              {bundle.description}
            </p>
          )}
          <p className="mt-2 flex items-center gap-1.5 text-[12px] text-fg-subtle">
            <Layers className="size-3.5" aria-hidden="true" />
            {bundle.items.length} products · {bundle.discountPct}% off the sum of member prices
          </p>

          <ul className="mt-6 flex flex-col divide-y divide-line rounded-lg border border-line">
            {bundle.items.map((item) => (
              <li key={item.productId} className="flex items-center gap-4 p-4">
                <Link href={`/p/${item.slug}`} className="shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-accent">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image ?? "/file.svg"}
                    alt={item.name}
                    className="size-16 rounded-md border border-line object-cover"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/p/${item.slug}`}
                    className="text-[14px] font-medium text-fg hover:text-accent"
                  >
                    {item.name}
                  </Link>
                  <div className="mt-1">
                    <StockIndicator stock={item.stock} />
                  </div>
                </div>
                <span className="text-price text-sm text-fg">
                  {`₹${(item.pricePaise / 100).toLocaleString("en-IN")}`}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <aside>
          <div className="rounded-lg border border-line bg-surface-1 p-5 lg:sticky lg:top-24">
            <h2 className="font-display text-lg font-semibold text-fg">Bundle pricing</h2>
            <dl className="mt-4 text-[13px]">
              <div className="flex justify-between py-1">
                <dt className="text-fg-muted">Items at their own prices</dt>
                <dd className="text-price line-through text-fg-subtle">
                  {`₹${(bundle.listPaise / 100).toLocaleString("en-IN")}`}
                </dd>
              </div>
              <div className="flex justify-between py-1">
                <dt className="text-fg-muted">Bundle discount ({bundle.discountPct}%)</dt>
                <dd className="text-price text-success">
                  −{`₹${(bundle.savingsPaise / 100).toLocaleString("en-IN")}`}
                </dd>
              </div>
              <div className="mt-2 flex justify-between border-t border-line pt-3 font-semibold">
                <dt className="text-fg">Bundle price</dt>
                <dd>
                  <Price price={bundle.pricePaise / 100} mrp={bundle.listPaise / 100} />
                </dd>
              </div>
            </dl>

            <div className="mt-5">
              <BundleAddButton
                bundleId={bundle.id}
                bundleName={bundle.name}
                items={bundle.items}
              />
            </div>

            <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-fg-subtle">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden="true" />
              Bundle lines are tagged in your cart and re-priced from the
              database at checkout — if the bundle changed, checkout stops and
              tells you before any payment. Coupons apply on top of the bundle
              price, subject to each coupon&apos;s rules.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
