/**
 * Reviews service — user-generated ratings only. Nothing is ever seeded:
 * a review exists because a signed-in account wrote it. New and edited
 * reviews start PENDING and appear publicly only after an admin approves
 * them; the Product aggregate (rating, reviewCount) is recomputed from
 * APPROVED rows on every write so the storefront never shows a stale or
 * invented number.
 */

import { prisma } from "@/lib/db/prisma";

export interface ReviewDisplay {
  id: string;
  rating: number;
  title: string;
  body: string;
  verified: boolean;
  status: string;
  createdAt: Date;
  authorName: string;
}

/** Display name: profile name if present, else the email's local part. */
function authorLabel(email: string, profileName: string | null): string {
  if (profileName && profileName.trim().length > 0) return profileName;
  return email.split("@")[0];
}

/** APPROVED reviews for the storefront, newest first. */
export async function getApprovedReviews(productId: string): Promise<ReviewDisplay[]> {
  const rows = await prisma.review.findMany({
    where: { productId, status: "APPROVED" },
    orderBy: { createdAt: "desc" },
    include: { user: { include: { profile: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    body: r.body,
    verified: r.verified,
    status: r.status,
    createdAt: r.createdAt,
    authorName: authorLabel(r.user.email, r.user.profile?.name ?? null),
  }));
}

/** Admin list — every status, oldest pending first via createdAt order. */
export async function getAllReviews(status?: string): Promise<
  (ReviewDisplay & { productSlug: string; productName: string; authorEmail: string })[]
> {
  const rows = await prisma.review.findMany({
    where: status ? { status } : undefined,
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: { user: { include: { profile: true } }, product: { select: { slug: true, name: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    body: r.body,
    verified: r.verified,
    status: r.status,
    createdAt: r.createdAt,
    authorName: authorLabel(r.user.email, r.user.profile?.name ?? null),
    authorEmail: r.user.email,
    productSlug: r.product.slug,
    productName: r.product.name,
  }));
}

/** The signed-in user's existing review for a product (edit support). */
export async function getUserReview(
  userId: string,
  productId: string,
): Promise<{ id: string; rating: number; title: string; body: string; status: string } | null> {
  const row = await prisma.review.findUnique({
    where: { productId_userId: { productId, userId } },
    select: { id: true, rating: true, title: true, body: true, status: true },
  });
  return row;
}

/** Verified purchase: a PAID order by this user containing this product. */
export async function hasVerifiedPurchase(userId: string, productId: string): Promise<boolean> {
  const count = await prisma.orderItem.count({
    where: {
      productId,
      order: { userId, status: "PAID" },
    },
  });
  return count > 0;
}

/** Pure aggregate rounding — one decimal, or null when nothing is approved. */
export function roundedRating(
  avg: number | null,
  approvedCount: number,
): number | null {
  if (approvedCount === 0 || avg === null) return null;
  return Math.round(avg * 10) / 10;
}

/**
 * Recomputes the Product aggregate from APPROVED rows. Unrated products
 * keep rating null and reviewCount 0 — no defaults are invented.
 */
export async function recomputeProductRating(productId: string): Promise<void> {
  const agg = await prisma.review.aggregate({
    where: { productId, status: "APPROVED" },
    _avg: { rating: true },
    _count: { _all: true },
  });
  await prisma.product.update({
    where: { id: productId },
    data: {
      rating: roundedRating(agg._avg.rating, agg._count._all),
      reviewCount: agg._count._all,
    },
  });
}
