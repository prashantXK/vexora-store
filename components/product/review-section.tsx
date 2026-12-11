import { PenLine, ShieldCheck, Star } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { ReviewForm } from "@/components/product/review-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getSessionUser } from "@/lib/auth/session";
import {
  getApprovedReviews,
  getUserReview,
  hasVerifiedPurchase,
  type ReviewDisplay,
} from "@/lib/services/reviews";

/**
 * Reviews section — replaces the Phase 1 "reviews open after launch"
 * placeholder. Approved reviews only in the list; the aggregate shown on
 * cards/pages comes from the recomputed Product columns. Nothing is ever
 * seeded: an empty state means no customer has reviewed it yet.
 */
export function ReviewSection({
  productId,
  productSlug,
  aggregateRating,
  aggregateCount,
}: {
  productId: string;
  productSlug: string;
  aggregateRating: number | null;
  aggregateCount: number;
}) {
  return (
    <section className="mt-16" aria-labelledby="reviews-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="reviews-heading" className="text-display text-2xl">
            Reviews
          </h2>
          <p className="mt-1 flex items-center gap-2 text-[13px] text-fg-muted">
            {aggregateRating !== null && aggregateCount > 0 ? (
              <>
                <Stars rating={aggregateRating} />
                <span>
                  {aggregateRating} / 5 from {aggregateCount} approved review
                  {aggregateCount === 1 ? "" : "s"}
                </span>
              </>
            ) : (
              <span className="text-fg-subtle">No approved reviews yet</span>
            )}
          </p>
        </div>
        <p className="max-w-sm text-right text-[11px] leading-relaxed text-fg-subtle">
          Reviews come from signed-in accounts only and enter moderation
          before publishing — nothing is seeded or auto-generated.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Suspense fallback={<Skeleton className="h-48 w-full" />}>
          <ReviewList productId={productId} />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-48 w-full" />}>
          <ReviewComposer productId={productId} productSlug={productSlug} />
        </Suspense>
      </div>
    </section>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={
            n <= Math.round(rating) ? "size-3.5 fill-accent text-accent" : "size-3.5 text-fg-subtle"
          }
        />
      ))}
    </span>
  );
}

async function ReviewList({ productId }: { productId: string }) {
  const reviews: ReviewDisplay[] = await getApprovedReviews(productId);

  if (reviews.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line bg-surface-1 px-6 py-10 text-center">
        <p className="text-[13px] leading-relaxed text-fg-muted">
          No approved reviews for this product yet — the first real customer
          write-up will appear here once it clears moderation.
        </p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-surface-1">
      {reviews.map((r) => (
        <li key={r.id} className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Stars rating={r.rating} />
              <span className="text-[13px] font-semibold text-fg">{r.title}</span>
            </div>
            {r.verified && (
              <span className="inline-flex items-center gap-1 rounded-full border border-success/40 bg-success/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-success">
                <ShieldCheck className="size-3" aria-hidden="true" /> Verified purchase
              </span>
            )}
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-fg-muted">{r.body}</p>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-fg-subtle">
            {r.authorName} · {r.createdAt.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
          </p>
        </li>
      ))}
    </ul>
  );
}

async function ReviewComposer({ productId, productSlug }: { productId: string; productSlug: string }) {
  const user = await getSessionUser();
  if (!user) {
    return (
      <div className="rounded-lg border border-line bg-surface-1 p-5">
        <p className="font-display text-sm font-semibold text-fg">Write a review</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-fg-muted">
          Sign in with your Vexora account to rate this product. Purchases
          are flagged automatically — verified-buyer reviews carry the badge.
        </p>
        <Link
          href={`/login?next=${encodeURIComponent(`/p/${productSlug}`)}`}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
        >
          <PenLine className="size-3.5" aria-hidden="true" /> Sign in to review
        </Link>
      </div>
    );
  }

  const [existing, verified] = await Promise.all([
    getUserReview(user.id, productId),
    hasVerifiedPurchase(user.id, productId),
  ]);

  return (
    <div className="rounded-lg border border-line bg-surface-1 p-5">
      <p className="font-display text-sm font-semibold text-fg">
        {existing ? "Your review" : "Write a review"}
      </p>
      {verified && (
        <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-success">
          <ShieldCheck className="size-3" aria-hidden="true" />
          You bought this — your review will be marked as a verified purchase.
        </p>
      )}
      <ReviewForm productId={productId} existing={existing} />
    </div>
  );
}
