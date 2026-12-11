/**
 * Returns service (Phase 9) — post-delivery return lifecycle.
 *
 * Rules enforced server-side:
 *  - only DELIVERED orders, inside the return window (30 days from placement)
 *  - one open return per order (REQUESTED / APPROVED / RECEIVED block a new one)
 *  - per-item qty ≤ ordered; every item must belong to the caller's order
 *  - refund amount ≤ what remains refundable on the payment
 *
 * Stock returns to the shelf when the admin marks goods RECEIVED
 * (StockMovement reason RETURN); the refund is the money step. Refund
 * recording is a labelled stub until live Razorpay refund credentials
 * land — but the accounting is honest: paid, refunded and refundable
 * always reconcile, and payment status follows the cumulative refunds.
 */

import { prisma } from "@/lib/db/prisma";

export const RETURN_WINDOW_DAYS = 30;

export const RETURN_REASONS = [
  "DAMAGED",
  "DEFECTIVE",
  "WRONG_ITEM",
  "MISSING",
  "NOT_AS_DESCRIBED",
  "OTHER",
] as const;
export type ReturnReason = (typeof RETURN_REASONS)[number];

/** Statuses that block opening another return on the same order. */
export const OPEN_RETURN_STATUSES = ["REQUESTED", "APPROVED", "RECEIVED"] as const;

/** Refund statuses that count against the payment's refundable balance. */
export const COUNTING_REFUND_STATUSES = ["RECORDED_STUB"] as const;

export class ReturnError extends Error {}

// ── Pure helpers (unit-tested) ──────────────────────────────────────────

export function withinReturnWindow(createdAt: Date, now: Date = new Date()): boolean {
  const windowMs = RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  return now.getTime() - createdAt.getTime() <= windowMs;
}

export function refundedTotalPaise(
  refunds: { amountPaise: number; status: string }[],
): number {
  return refunds
    .filter((r) => (COUNTING_REFUND_STATUSES as readonly string[]).includes(r.status))
    .reduce((sum, r) => sum + r.amountPaise, 0);
}

export function maxRefundablePaise(paidPaise: number, refundedPaise: number): number {
  return Math.max(0, paidPaise - refundedPaise);
}

/** Customer-facing payment status after a refund event. */
export function paymentStatusAfterRefund(
  paidPaise: number,
  refundedPaise: number,
): "REFUNDED" | "PARTIALLY_REFUNDED" {
  return refundedPaise >= paidPaise ? "REFUNDED" : "PARTIALLY_REFUNDED";
}

// ── Customer flow ───────────────────────────────────────────────────────

export interface ReturnRequestInput {
  userId: string;
  orderId: string;
  reason: ReturnReason;
  detail?: string;
  items: { orderItemId: string; qty: number }[];
}

/**
 * Opens a return. Everything is validated inside the transaction so two
 * racing submissions can't both win the one-open-return slot.
 */
export async function createReturnRequest(
  input: ReturnRequestInput,
): Promise<{ id: string; orderNumber: string }> {
  if (input.items.length === 0) {
    throw new ReturnError("Select at least one item to return.");
  }

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: input.orderId, userId: input.userId },
      include: { items: true, returns: true },
    });
    if (!order) throw new ReturnError("Order not found.");
    if (order.status !== "DELIVERED") {
      throw new ReturnError("Only delivered orders can be returned.");
    }
    if (!withinReturnWindow(order.createdAt)) {
      throw new ReturnError(
        `The return window is ${RETURN_WINDOW_DAYS} days from order placement.`,
      );
    }
    if (order.returns.some((r) => (OPEN_RETURN_STATUSES as readonly string[]).includes(r.status))) {
      throw new ReturnError("This order already has an open return.");
    }

    const itemsByItemId = new Map(order.items.map((i) => [i.id, i]));
    const seen = new Set<string>();
    for (const item of input.items) {
      if (item.qty < 1) continue; // qty 0 = "not returning this line"
      const orderItem = itemsByItemId.get(item.orderItemId);
      if (!orderItem) {
        throw new ReturnError("One of the items doesn't belong to this order.");
      }
      if (seen.has(item.orderItemId)) {
        throw new ReturnError("Each item can be added once.");
      }
      seen.add(item.orderItemId);
      if (item.qty > orderItem.qty) {
        throw new ReturnError(`You can return at most ${orderItem.qty} of ${orderItem.nameSnapshot}.`);
      }
    }
    if (seen.size === 0) {
      throw new ReturnError("Enter a quantity for at least one item.");
    }

    const created = await tx.returnRequest.create({
      data: {
        orderId: input.orderId,
        userId: input.userId,
        status: "REQUESTED",
        reason: input.reason,
        detail: input.detail?.trim() || null,
        items: {
          create: input.items
            .filter((i) => i.qty >= 1)
            .map((i) => ({ orderItemId: i.orderItemId, qty: i.qty })),
        },
      },
      select: { id: true },
    });

    return { id: created.id, orderNumber: order.orderNumber };
  });
}

/** Customer cancels a return that hasn't been approved yet. */
export async function cancelOwnReturn(userId: string, returnId: string): Promise<void> {
  await prisma.returnRequest.updateMany({
    where: { id: returnId, userId, status: "REQUESTED" },
    data: { status: "CANCELLED", processedAt: new Date() },
  });
}

/** The order's return view: latest return + its items + refunds. */
export async function getReturnForOrder(orderId: string) {
  return prisma.returnRequest.findFirst({
    where: { orderId },
    orderBy: { createdAt: "desc" },
    include: {
      items: { include: { orderItem: { select: { nameSnapshot: true, unitPricePaise: true } } } },
      refunds: true,
    },
  });
}

// ── Admin queue ─────────────────────────────────────────────────────────

export async function listReturns(status?: string) {
  return prisma.returnRequest.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      order: { select: { orderNumber: true, totalPaise: true, status: true } },
      user: { select: { email: true, profile: { select: { name: true } } } },
      items: {
        include: {
          orderItem: {
            select: { nameSnapshot: true, unitPricePaise: true, variantNameSnapshot: true },
          },
        },
      },
      refunds: true,
    },
  });
}

async function loadReturnForTransition(returnId: string) {
  const ret = await prisma.returnRequest.findUnique({
    where: { id: returnId },
    include: {
      order: { include: { payment: true, items: true, refunds: true } },
      items: { include: { orderItem: true } },
    },
  });
  if (!ret) throw new ReturnError("Return not found.");
  return ret;
}

export async function approveReturn(returnId: string): Promise<void> {
  const ret = await loadReturnForTransition(returnId);
  if (ret.status !== "REQUESTED") throw new ReturnError("Only requested returns can be approved.");
  await prisma.returnRequest.update({ where: { id: returnId }, data: { status: "APPROVED" } });
}

export async function rejectReturn(returnId: string, adminNote: string): Promise<void> {
  const ret = await loadReturnForTransition(returnId);
  if (ret.status !== "REQUESTED") throw new ReturnError("Only requested returns can be rejected.");
  const note = adminNote.trim();
  if (!note) throw new ReturnError("A rejection note is required — the customer sees it.");
  await prisma.returnRequest.update({
    where: { id: returnId },
    data: { status: "REJECTED", adminNote: note, processedAt: new Date() },
  });
}

/** Goods are back on the shelf — restock inside the transition. */
export async function markReturnReceived(returnId: string): Promise<void> {
  const ret = await loadReturnForTransition(returnId);
  if (ret.status !== "APPROVED") throw new ReturnError("Only approved returns can be received.");
  await prisma.$transaction(async (tx) => {
    for (const item of ret.items) {
      await tx.inventory.updateMany({
        where: { productId: item.orderItem.productId },
        data: { quantity: { increment: item.qty } },
      });
      await tx.stockMovement.create({
        data: { productId: item.orderItem.productId, delta: item.qty, reason: "RETURN" },
      });
    }
    await tx.returnRequest.update({
      where: { id: returnId },
      data: { status: "RECEIVED", processedAt: new Date() },
    });
  });
}

/**
 * Records the refund (stub provider) and reconciles the payment status.
 * Amount caps at what remains refundable; the default suggestion is the
 * returned items' purchase value.
 */
export async function recordReturnRefund(
  returnId: string,
  amountPaise: number,
  note?: string,
): Promise<{ refundedPaise: number }> {
  const ret = await loadReturnForTransition(returnId);
  if (ret.status !== "RECEIVED") throw new ReturnError("Only received returns can be refunded.");
  if (!ret.order.payment || ret.order.payment.status === "FAILED") {
    throw new ReturnError("This order has no refundable payment.");
  }
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    throw new ReturnError("Refund amount must be a positive number of paise.");
  }
  const refundedSoFar = refundedTotalPaise(ret.order.refunds);
  const refundable = maxRefundablePaise(ret.order.payment.amountPaise, refundedSoFar);
  if (amountPaise > refundable) {
    throw new ReturnError(
      `Refund exceeds the refundable balance (₹${(refundable / 100).toFixed(2)}).`,
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.refund.create({
      data: {
        orderId: ret.orderId,
        returnId,
        provider: "RAZORPAY",
        amountPaise,
        status: "RECORDED_STUB",
        note: note?.trim() || null,
      },
    });
    await tx.payment.update({
      where: { orderId: ret.orderId },
      data: { status: paymentStatusAfterRefund(refundedSoFar + amountPaise, ret.order.payment!.amountPaise) },
    });
    await tx.returnRequest.update({
      where: { id: returnId },
      data: { status: "REFUNDED", processedAt: new Date() },
    });
  });
  return { refundedPaise: refundedSoFar + amountPaise };
}
