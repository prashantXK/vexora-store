/**
 * Price alerts — subscribe to a product, get an in-app notification when
 * the admin's catalog price drops below your baseline (or reaches your
 * optional target). Evaluation runs after every admin price change; the
 * baseline advances on each fired alert so one drop notifies exactly once.
 */

import { prisma } from "@/lib/db/prisma";

export interface AlertState {
  subscribed: boolean;
  targetPaise: number | null;
}

export async function getAlertState(userId: string, productId: string): Promise<AlertState> {
  const row = await prisma.priceAlert.findUnique({
    where: { userId_productId: { userId, productId } },
    select: { targetPaise: true },
  });
  return { subscribed: row !== null, targetPaise: row?.targetPaise ?? null };
}

/** Subscribe (idempotent) — baseline is the current price. */
export async function subscribeAlert(
  userId: string,
  productId: string,
  targetPaise: number | null,
): Promise<void> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { pricePaise: true },
  });
  if (!product) return;
  await prisma.priceAlert.upsert({
    where: { userId_productId: { userId, productId } },
    update: { targetPaise },
    create: { userId, productId, targetPaise, baselinePaise: product.pricePaise },
  });
}

export async function unsubscribeAlert(userId: string, productId: string): Promise<void> {
  await prisma.priceAlert.deleteMany({ where: { userId, productId } });
}

/**
 * Called after an admin saves a product with a new price. Fires one
 * notification per eligible alert, advances baselines, and retires alerts
 * whose target has been reached. Returns the number notified (for the
 * admin toast).
 */
export async function evaluatePriceDrop(
  productId: string,
  newPaise: number,
  previousPaise: number | null,
): Promise<number> {
  if (previousPaise === null || newPaise >= previousPaise) return 0;

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { name: true, slug: true },
  });
  if (!product) return 0;

  const alerts = await prisma.priceAlert.findMany({
    where: { productId },
    select: { id: true, userId: true, baselinePaise: true, targetPaise: true },
  });

  let fired = 0;
  for (const alert of alerts) {
    const belowBaseline = newPaise < alert.baselinePaise;
    const targetReached = alert.targetPaise !== null && newPaise <= alert.targetPaise;
    if (!belowBaseline && !targetReached) continue;

    const wasPaise = belowBaseline ? alert.baselinePaise : previousPaise;
    await prisma.notification.create({
      data: {
        userId: alert.userId,
        kind: "PRICE_DROP",
        title: `Price drop: ${product.name}`,
        body: `Now ₹${(newPaise / 100).toLocaleString("en-IN")} (was ₹${(wasPaise / 100).toLocaleString("en-IN")}).`,
        href: `/p/${product.slug}`,
      },
    });
    fired += 1;

    if (targetReached) {
      // The alert has done its job — retire it.
      await prisma.priceAlert.delete({ where: { id: alert.id } });
    } else {
      await prisma.priceAlert.update({
        where: { id: alert.id },
        data: { baselinePaise: newPaise },
      });
    }
  }
  return fired;
}
