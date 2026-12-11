"use server";

/**
 * Community actions (Phase 7): reviews (auth-gated, one per user per
 * product, PENDING until moderated), price-alert subscription and
 * notification read state. Every action re-checks the session server-side;
 * review publication is admin-only (app/actions/admin.ts).
 */

import { revalidateTag } from "next/cache";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import {
  hasVerifiedPurchase,
  recomputeProductRating,
} from "@/lib/services/reviews";
import { getAlertState, subscribeAlert, unsubscribeAlert } from "@/lib/services/alerts";
import { markAllRead, markRead } from "@/lib/services/notifications";

type ActionState = { error?: string; success?: string };

const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1, "Pick a rating").max(5, "Pick a rating"),
  title: z.string().trim().min(4, "Give the review a short title").max(80),
  body: z
    .string()
    .trim()
    .min(20, "Tell us a bit more — at least 20 characters")
    .max(1500, "Reviews cap at 1,500 characters"),
});

/** Create or replace the signed-in user's review — new/edited → PENDING. */
export async function saveReviewAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Sign in to write a review." };

  const parsed = reviewSchema.safeParse({
    productId: formData.get("productId") ?? "",
    rating: formData.get("rating") ?? 0,
    title: formData.get("title") ?? "",
    body: formData.get("body") ?? "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid review." };
  }
  const { productId, rating, title, body } = parsed.data;

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { active: true },
  });
  if (!product || !product.active) return { error: "This product isn't available." };

  const verified = await hasVerifiedPurchase(user.id, productId);
  await prisma.review.upsert({
    where: { productId_userId: { productId, userId: user.id } },
    update: { rating, title, body, verified, status: "PENDING" },
    create: { productId, userId: user.id, rating, title, body, verified },
  });
  await recomputeProductRating(productId);
  revalidateTag("catalog", "max");

  return {
    success: verified
      ? "Review submitted — a moderator will approve it shortly."
      : "Review submitted as unverified — a moderator will approve it shortly.",
  };
}

const alertSchema = z.object({
  productId: z.string().min(1),
  /** Optional target in rupees; empty = any drop below the current price */
  targetRupees: z.coerce.number().min(1).max(10_000_000).optional(),
});

export async function togglePriceAlertAction(input: {
  productId: string;
  targetRupees?: number;
}): Promise<{ subscribed: boolean; error?: string }> {
  const user = await getSessionUser();
  if (!user) return { subscribed: false, error: "Sign in to set a price alert." };

  const parsed = alertSchema.safeParse({
    productId: input.productId,
    targetRupees: input.targetRupees,
  });
  if (!parsed.success) return { subscribed: false, error: "Invalid alert." };

  const state = await getAlertState(user.id, parsed.data.productId);
  if (state.subscribed) {
    await unsubscribeAlert(user.id, parsed.data.productId);
    return { subscribed: false };
  }
  await subscribeAlert(
    user.id,
    parsed.data.productId,
    parsed.data.targetRupees ? Math.round(parsed.data.targetRupees * 100) : null,
  );
  return { subscribed: true };
}

export async function markNotificationReadAction(id: string): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;
  await markRead(user.id, id);
}

export async function markAllNotificationsReadAction(): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;
  await markAllRead(user.id);
}
