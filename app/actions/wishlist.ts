"use server";

/**
 * Wishlist actions. The toggle is called from client hearts; for signed-out
 * visitors it returns an unauthenticated flag so the component can route
 * to /login?next=<current> instead of inventing a session.
 */

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

const toggleSchema = z.object({ productId: z.string().min(1) });

export interface WishlistToggleResult {
  ok: boolean;
  wishlisted: boolean;
  unauthenticated: boolean;
}

export async function toggleWishlistAction(productId: string): Promise<WishlistToggleResult> {
  const parsed = toggleSchema.safeParse({ productId });
  if (!parsed.success) return { ok: false, wishlisted: false, unauthenticated: false };

  const user = await getSessionUser();
  if (!user) return { ok: false, wishlisted: false, unauthenticated: true };

  // The product must exist — hearts are never rendered for dead ids, but
  // stale client state could reference a removed row.
  const product = await prisma.product.findUnique({
    where: { id: parsed.data.productId },
    select: { id: true },
  });
  if (!product) return { ok: false, wishlisted: false, unauthenticated: false };

  const wishlist = await prisma.wishlist.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id },
  });

  const existing = await prisma.wishlistItem.findUnique({
    where: { wishlistId_productId: { wishlistId: wishlist.id, productId: product.id } },
    select: { id: true },
  });

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    revalidatePath("/wishlist");
    return { ok: true, wishlisted: false, unauthenticated: false };
  }

  await prisma.wishlistItem.create({
    data: { wishlistId: wishlist.id, productId: product.id },
  });
  revalidatePath("/wishlist");
  return { ok: true, wishlisted: true, unauthenticated: false };
}
