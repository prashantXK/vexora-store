/**
 * Orders service — the money boundary. Every rupee the server trusts is
 * re-read from the database here: client prices are never persisted,
 * stock decrements happen atomically inside the payment-finalization
 * transaction, and the shipping address is snapshotted onto the order.
 */

import { randomBytes } from "node:crypto";

import { revalidateTag } from "next/cache";

import { prisma } from "@/lib/db/prisma";
import { validateCoupon } from "@/lib/services/coupons";
import { sendOrderConfirmationEmail } from "@/lib/services/email";
import { createProviderOrder, sandboxGatewayResponse, verifyPaymentSignature } from "@/lib/payments/razorpay";
import { getShippingOptions, methodLabel } from "@/lib/services/shipping";
import type { CartLine, CheckoutHandle, ShippingMethodId, ValidatedLine } from "@/types/checkout";

const MAX_QTY_PER_LINE = 10;

export class CheckoutError extends Error {}

function orderNumber(): string {
  const day = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  return `GV-${day}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

/**
 * Re-validates client lines against the database: products exist, are
 * orderable (pre-order window), quantities within stock and the per-line
 * cap. Bundle-tagged lines are priced as a group from the Bundle row —
 * the client never supplies the discount. Returns DB-priced lines plus
 * the gross subtotal and the bundle discount — the only numbers the
 * server ever believes.
 */
export async function validateLines(lines: CartLine[]): Promise<{
  validated: ValidatedLine[];
  subtotalPaise: number;
  bundleDiscountPaise: number;
  hasPreOrder: boolean;
}> {
  const ids = [...new Set(lines.map((l) => l.productId))];
  if (ids.length === 0) throw new CheckoutError("Your cart is empty.");

  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
    include: {
      inventory: true,
      preOrder: true,
      brand: true,
      platforms: true,
      images: { where: { role: "primary" }, take: 1 },
    },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  // Editions (Phase 9): every referenced variant is re-read and must be
  // active and belong to its product — the client never sets the price.
  const variantIds = [...new Set(lines.map((l) => l.variantId).filter((v): v is string => !!v))];
  const variantRows = variantIds.length
    ? await prisma.productVariant.findMany({ where: { id: { in: variantIds }, active: true } })
    : [];
  const variantById = new Map(variantRows.map((v) => [v.id, v]));

  // Fetch every referenced bundle once — inactive/missing bundles fail the
  // whole cart so the user reviews it instead of paying mixed prices.
  const bundleIds = [...new Set(lines.map((l) => l.bundleId).filter((b): b is string => !!b))];
  const bundles = await prisma.bundle.findMany({
    where: { id: { in: bundleIds }, active: true },
    include: { items: { select: { productId: true } } },
  });
  const bundleById = new Map(bundles.map((b) => [b.id, b]));

  const validated: ValidatedLine[] = [];
  for (const line of lines) {
    const product = byId.get(line.productId);
    if (!product) throw new CheckoutError("A product in your cart is no longer available.");

    // Edition resolution — bundle groups ship standard editions only.
    let variant: { id: string; name: string; pricePaise: number } | null = null;
    if (line.variantId) {
      if (line.bundleId) {
        throw new CheckoutError("Bundles ship the standard edition — remove the variant choice.");
      }
      const row = variantById.get(line.variantId);
      if (!row || row.productId !== product.id) {
        throw new CheckoutError(`${product.name} no longer offers that edition.`);
      }
      variant = { id: row.id, name: row.name, pricePaise: row.pricePaise };
    }

    let qty = Math.floor(line.qty);
    if (qty < 1) throw new CheckoutError("Quantities must be at least 1.");
    if (line.bundleId) {
      // Bundles are one-of-each by definition.
      qty = Math.min(qty, 1);
    } else if (qty > MAX_QTY_PER_LINE) {
      throw new CheckoutError("Maximum 10 units per product.");
    }

    const preOrder = product.preOrder;
    const isPreOrder = preOrder?.status === "OPEN";
    if (preOrder && preOrder.status !== "OPEN") {
      throw new CheckoutError(`${product.name} is not open for pre-orders right now.`);
    }

    const stock = product.inventory?.quantity ?? 0;
    if (!isPreOrder && qty > stock) {
      throw new CheckoutError(
        stock === 0
          ? `${product.name} just went out of stock.`
          : `Only ${stock} unit${stock === 1 ? "" : "s"} of ${product.name} left.`,
      );
    }

    validated.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand.name,
      platform: product.platforms[0]?.platform ?? null,
      image: product.images[0]?.url ?? null,
      unitPricePaise: variant ? variant.pricePaise : product.pricePaise,
      qty,
      stock,
      isPreOrder,
      bundleId: line.bundleId ?? null,
      variantId: variant?.id ?? null,
      variantName: variant?.name ?? null,
      bundleDiscountPaise: 0,
    });
  }

  // Price each bundle group: the cart's product set must still match the
  // bundle's item set, then the discount is allocated across member lines.
  for (const [bundleId, group] of groupBy(validated, (l) => l.bundleId)) {
    if (bundleId === null) continue;
    const bundle = bundleById.get(bundleId);
    if (!bundle) {
      throw new CheckoutError(
        "A bundle in your cart is no longer available — remove it to continue.",
      );
    }
    const memberIds = new Set(bundle.items.map((i) => i.productId));
    const groupIds = new Set(group.map((l) => l.productId));
    if (
      memberIds.size !== groupIds.size ||
      [...memberIds].some((id) => !groupIds.has(id))
    ) {
      throw new CheckoutError(
        `${bundle.name} changed — remove it from your cart and add it again.`,
      );
    }

    const groupSubtotal = group.reduce((s, l) => s + l.unitPricePaise * l.qty, 0);
    const discount = Math.floor((groupSubtotal * bundle.discountPct) / 100);
    // Proportional floor allocation, remainder on the first line — every
    // rupee lands somewhere and the sum always equals the group discount.
    let allocated = 0;
    group.forEach((line, index) => {
      if (index === group.length - 1) {
        line.bundleDiscountPaise = discount - allocated;
        return;
      }
      const share = Math.floor((discount * line.unitPricePaise * line.qty) / groupSubtotal);
      line.bundleDiscountPaise = share;
      allocated += share;
    });
  }

  const subtotalPaise = validated.reduce((sum, l) => sum + l.unitPricePaise * l.qty, 0);
  const bundleDiscountPaise = validated.reduce((sum, l) => sum + l.bundleDiscountPaise, 0);
  return {
    validated,
    subtotalPaise,
    bundleDiscountPaise,
    hasPreOrder: validated.some((l) => l.isPreOrder),
  };
}

function groupBy<T>(items: T[], key: (item: T) => string | null): Map<string | null, T[]> {
  const map = new Map<string | null, T[]>();
  for (const item of items) {
    const k = key(item);
    const list = map.get(k);
    if (list) list.push(item);
    else map.set(k, [item]);
  }
  return map;
}

export interface DraftInput {
  userId: string;
  lines: CartLine[];
  addressId: string;
  shippingMethod: ShippingMethodId;
  /** Uppercased coupon code — re-validated against the DB here. */
  couponCode?: string;
}

/**
 * Creates the pending order + payment. Nothing stock-affecting happens
 * until the payment signature verifies — PENDING orders hold no inventory.
 * Totals: subtotal − bundle discount − coupon discount + shipping; every
 * component is derived server-side and snapshotted onto the order.
 */
export async function createOrderDraft(input: DraftInput): Promise<CheckoutHandle> {
  const address = await prisma.address.findFirst({
    where: { id: input.addressId, userId: input.userId },
  });
  if (!address) throw new CheckoutError("Select a valid delivery address.");

  const { validated, subtotalPaise, bundleDiscountPaise, hasPreOrder } =
    await validateLines(input.lines);
  const netSubtotalPaise = subtotalPaise - bundleDiscountPaise;

  let couponCode: string | null = null;
  let couponDiscountPaise = 0;
  if (input.couponCode && input.couponCode.trim().length > 0) {
    const check = await validateCoupon(input.couponCode, input.userId, netSubtotalPaise);
    if ("error" in check) throw new CheckoutError(check.error);
    couponCode = check.code;
    couponDiscountPaise = check.discountPaise;
  }

  const method: ShippingMethodId =
    input.shippingMethod === "express" ? "express" : "standard";
  const options = getShippingOptions(address.pincode, netSubtotalPaise, hasPreOrder);
  const option = options.find((o) => o.id === method) ?? options[0];
  const totalPaise = netSubtotalPaise - couponDiscountPaise + option.pricePaise;
  if (totalPaise <= 0) throw new CheckoutError("Order total must be positive.");

  const number = orderNumber();
  const providerOrder = await createProviderOrder(totalPaise, number);

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderNumber: number,
        userId: input.userId,
        status: "PENDING",
        subtotalPaise,
        bundleDiscountPaise,
        couponCode,
        couponDiscountPaise,
        shippingPaise: option.pricePaise,
        totalPaise,
        shippingMethod: methodLabel(method),
        etaText: option.etaText,
        shipToName: address.fullName,
        shipToPhone: address.phone,
        shipToLine1: address.line1,
        shipToLine2: address.line2,
        shipToCity: address.city,
        shipToState: address.state,
        shipToPincode: address.pincode,
        items: {
          create: validated.map((l) => ({
            productId: l.productId,
            nameSnapshot: l.name,
            platformSnapshot: l.platform,
            imageSnapshot: l.image,
            unitPricePaise: l.unitPricePaise,
            variantId: l.variantId ?? null,
            variantNameSnapshot: l.variantName ?? null,
            qty: l.qty,
            isPreOrder: l.isPreOrder,
          })),
        },
        payment: {
          create: {
            provider: "RAZORPAY",
            providerOrderId: providerOrder.id,
            amountPaise: totalPaise,
            status: "CREATED",
            mode: providerOrder.mode,
          },
        },
      },
      select: { id: true },
    });

    // Server-side cart draft mirrors the submitted lines (re-validated
    // ids only — the order snapshot above is the record of truth).
    const cart = await tx.cart.upsert({
      where: { userId: input.userId },
      update: {},
      create: { userId: input.userId },
    });
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    await tx.cartItem.createMany({
      data: validated.map((l) => ({
        cartId: cart.id,
        productId: l.productId,
        qty: l.qty,
        bundleId: l.bundleId,
        variantId: l.variantId ?? null,
      })),
    });

    return created;
  });

  return {
    orderId: order.id,
    orderNumber: number,
    mode: providerOrder.mode,
    providerOrderId: providerOrder.id,
    amountPaise: totalPaise,
    sandbox:
      providerOrder.mode === "SANDBOX" ? sandboxGatewayResponse(providerOrder.id) : undefined,
  };
}

/**
 * Verifies the HMAC signature and — only then — flips the order to PAID
 * and takes the inventory inside one transaction. A stock conflict
 * anywhere rolls the whole payment back to FAILED: the order stays
 * PENDING, the user is told stock changed, nothing is overdrawn.
 */
export async function finalizePaidOrder(params: {
  orderId: string;
  providerOrderId: string;
  providerPaymentId: string;
  signature: string;
}): Promise<{ ok: true; orderId: string; orderNumber: string } | { ok: false; error: string }> {
  const payment = await prisma.payment.findUnique({
    where: { orderId: params.orderId },
    include: { order: { include: { items: true } } },
  });
  if (!payment) return { ok: false, error: "Order not found." };
  if (payment.status === "PAID") {
    return { ok: false, error: "This order is already paid." };
  }
  if (payment.providerOrderId !== params.providerOrderId) {
    return { ok: false, error: "Payment reference mismatch." };
  }
  if (!verifyPaymentSignature(params.providerOrderId, params.providerPaymentId, params.signature)) {
    await prisma.payment.update({
      where: { orderId: params.orderId },
      data: { status: "FAILED" },
    });
    return { ok: false, error: "Payment signature verification failed." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      for (const item of payment.order.items) {
        if (item.isPreOrder) continue; // pre-orders reserve via the PreOrder window, not stock
        const updated = await tx.inventory.updateMany({
          where: { productId: item.productId, quantity: { gte: item.qty } },
          data: { quantity: { decrement: item.qty } },
        });
        if (updated.count === 0) {
          throw new Error(`STOCK_CONFLICT:${item.productId}`);
        }
        await tx.stockMovement.create({
          data: { productId: item.productId, delta: -item.qty, reason: "SALE" },
        });
      }

      await tx.payment.update({
        where: { orderId: params.orderId },
        data: {
          status: "PAID",
          providerPaymentId: params.providerPaymentId,
          signatureVerified: true,
          paidAt: new Date(),
        },
      });
      await tx.order.update({
        where: { id: params.orderId },
        data: { status: "PAID", paidAt: new Date() },
      });
      await tx.shipment.create({
        data: {
          orderId: params.orderId,
          provider: "SHIPROCKET_STUB",
          status: "LABEL_PENDING",
          etaText: payment.order.etaText,
        },
      });
      // Coupon usage is recorded only on verified payment — unpaid drafts
      // never consume a use.
      if (payment.order.couponCode) {
        const coupon = await tx.coupon.findUnique({
          where: { code: payment.order.couponCode },
          select: { id: true },
        });
        if (coupon) {
          await tx.couponUsage.create({
            data: {
              couponId: coupon.id,
              orderId: params.orderId,
              userId: payment.order.userId,
              discountPaise: payment.order.couponDiscountPaise,
            },
          });
          await tx.coupon.update({
            where: { id: coupon.id },
            data: { usedCount: { increment: 1 } },
          });
        }
      }
      await tx.cartItem.deleteMany({ where: { cart: { userId: payment.order.userId } } });
    });

    // Order confirmation email — fire-and-forget: the receipt (logo,
    // line items, totals, ship-to) goes to the account email the user
    // signed up / checked out with. A failed send never blocks the
    // verified payment or the storefront response.
    void sendOrderConfirmationEmail(params.orderId).catch((e) => {
      console.error(`[email] confirmation for ${payment.order.orderNumber} failed:`, e);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await prisma.payment.update({
      where: { orderId: params.orderId },
      data: { status: "FAILED" },
    }).catch(() => undefined);
    return {
      ok: false,
      error: message.startsWith("STOCK_CONFLICT")
        ? "Stock changed while you were paying — the payment was rolled back. Please review your cart."
        : "Payment finalization failed. No money was captured.",
    };
  }

  revalidateTag("catalog", "max");
  return { ok: true, orderId: params.orderId, orderNumber: payment.order.orderNumber };
}

export async function getUserOrders(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { items: true, payment: true, shipment: true },
  });
}

export async function getOrderDetail(userId: string, orderId: string) {
  return prisma.order.findFirst({
    where: { id: orderId, userId },
    include: {
      items: { include: { product: { select: { slug: true } } } },
      payment: true,
      shipment: true,
    },
  });
}
