"use server";

/**
 * Admin server actions (Phase 6). Every action re-asserts the admin
 * permission server-side — the /admin guard alone is never trusted.
 * Catalog writes revalidate the cached catalog; config writes revalidate
 * the config cache. Money stays in paise; the form accepts rupees.
 */

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { assertPermission } from "@/lib/auth/rbac";
import { getSessionUser } from "@/lib/auth/session";
import type { SessionUser } from "@/types/auth";
import { prisma } from "@/lib/db/prisma";
import { saveAppearancePreset } from "@/lib/services/config";
import { evaluatePriceDrop } from "@/lib/services/alerts";
import { recomputeProductRating } from "@/lib/services/reviews";
import { PERCENT_BOUNDS } from "@/lib/services/coupons";
import { logAudit } from "@/lib/services/audit";
import { APPEARANCE_PRESETS } from "@/lib/config/appearance";

type ActionState = { error?: string; success?: string };

const ALLOWED_CONDITIONS = ["NEW", "PRE_OWNED", "REFURBISHED"];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Reusable stock-change transaction: guarded decrement/increment + movement. */
async function moveStock(
  productId: string,
  delta: number,
  reason: string,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    if (delta < 0) {
      const updated = await tx.inventory.updateMany({
        where: { productId, quantity: { gte: -delta } },
        data: { quantity: { decrement: -delta } },
      });
      if (updated.count === 0) throw new Error("STOCK_FLOOR");
    } else {
      await tx.inventory.upsert({
        where: { productId },
        update: { quantity: { increment: delta } },
        create: { productId, quantity: delta },
      });
    }
    await tx.stockMovement.create({ data: { productId, delta, reason } });
  });
}

// ─── Products ───────────────────────────────────────────────────────────

/**
 * Phase 9: editions arrive as indexed fields (variantName.0, variantPrice.0,
 * variantActive.0, variantId.0). Rows are keyed by their index — the form
 * renders one of each per row, so the arrays stay aligned.
 */
function collectVariants(formData: FormData) {
  const rows: Record<string, unknown>[] = [];
  const indexes = new Set<number>();
  for (const key of formData.keys()) {
    const match = /^variantName\.([0-9]+)$/.exec(key);
    if (match) indexes.add(Number(match[1]));
  }
  for (const i of [...indexes].sort((a, b) => a - b)) {
    const name = String(formData.get(`variantName.${i}`) ?? "").trim();
    if (!name) continue;
    const priceRaw = String(formData.get(`variantPrice.${i}`) ?? "");
    const mrpRaw = String(formData.get(`variantMrp.${i}`) ?? "");
    const id = String(formData.get(`variantId.${i}`) ?? "");
    rows.push({
      ...(id ? { id } : {}),
      name,
      priceRupees: priceRaw === "" ? NaN : priceRaw,
      ...(mrpRaw !== "" ? { mrpRupees: mrpRaw } : {}),
      active: formData.get(`variantActive.${i}`) === "on",
    });
  }
  return rows;
}

const productSchema = z.object({
  name: z.string().trim().min(3).max(120),
  slug: z.string().trim().max(120).optional().default(""),
  brandId: z.string().min(1),
  categoryId: z.string().min(1),
  condition: z.string().refine((v) => ALLOWED_CONDITIONS.includes(v), "Unknown condition"),
  priceRupees: z.coerce.number().min(1).max(10_000_000),
  mrpRupees: z.coerce.number().min(0).max(10_000_000),
  releaseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")),
  shortDescription: z.string().trim().max(200),
  description: z.string().trim().min(10),
  stockQty: z.coerce.number().int().min(0).max(100_000),
  imagesRaw: z.string().default(""),
  platformIds: z.array(z.string()).default([]),
  genreIds: z.array(z.string()).default([]),
  isActive: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  preOrderEnabled: z.boolean().default(false),
  preOrderStatus: z.enum(["ANNOUNCED", "OPEN", "CLOSED"]).default("OPEN"),
  preOrderShipWindow: z.string().trim().max(80).default(""),
  preOrderDepositRupees: z.coerce.number().min(0).max(1_000_000).optional(),
  // Phase 9: purchasable editions — parsed from indexed form fields below
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().trim().min(1).max(60),
        priceRupees: z.coerce.number().min(1).max(10_000_000),
        mrpRupees: z.coerce.number().min(0).max(10_000_000).optional(),
        active: z.boolean().default(true),
      }),
    )
    .max(6)
    .default([]),
});

export async function saveProductAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  let admin: SessionUser;
  try {
    admin = assertPermission(user, "admin:access");
  } catch {
    return { error: "You don't have permission to manage products." };
  }

  const parsed = productSchema.safeParse({
    name: formData.get("name") ?? "",
    slug: formData.get("slug") ?? "",
    brandId: formData.get("brandId") ?? "",
    categoryId: formData.get("categoryId") ?? "",
    condition: formData.get("condition") ?? "",
    priceRupees: formData.get("priceRupees"),
    mrpRupees: formData.get("mrpRupees") ?? 0,
    releaseDate: formData.get("releaseDate") ?? "",
    shortDescription: formData.get("shortDescription") ?? "",
    description: formData.get("description") ?? "",
    stockQty: formData.get("stockQty") ?? 0,
    imagesRaw: formData.get("imagesRaw") ?? "",
    platformIds: formData.getAll("platformIds"),
    genreIds: formData.getAll("genreIds"),
    isActive: formData.get("isActive") === "on",
    isFeatured: formData.get("isFeatured") === "on",
    preOrderEnabled: formData.get("preOrderEnabled") === "on",
    preOrderStatus: formData.get("preOrderStatus") ?? "OPEN",
    preOrderShipWindow: formData.get("preOrderShipWindow") ?? "",
    preOrderDepositRupees: formData.get("preOrderDepositRupees") || undefined,
    variants: collectVariants(formData),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid product data." };
  }
  const data = parsed.data;
  const slug = data.slug ? slugify(data.slug) : slugify(data.name);
  if (!slug) return { error: "Could not build a slug from the name." };

  const images = data.imagesRaw
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => /^https?:\/\/.+/.test(l))
    .slice(0, 8);

  const idRaw = formData.get("id");
  const editing = typeof idRaw === "string" && idRaw.length > 0;

  // Price-drop alerts compare against the stored price before the upsert.
  const previous = editing
    ? await prisma.product.findUnique({ where: { id: idRaw }, select: { pricePaise: true } })
    : null;
  let savedProductId: string | null = null;

  try {
    const product = await prisma.product.upsert({
      where: { id: editing ? idRaw : `__new__${slug}__${Date.now()}` },
      update: {
        name: data.name,
        slug,
        brandId: data.brandId,
        categoryId: data.categoryId,
        condition: data.condition,
        pricePaise: Math.round(data.priceRupees * 100),
        mrpPaise: Math.max(Math.round(data.mrpRupees * 100), Math.round(data.priceRupees * 100)),
        releaseDate: data.releaseDate || "TBA",
        shortDescription: data.shortDescription,
        description: data.description,
        featured: data.isFeatured,
        active: data.isActive,
      },
      create: {
        id: `usr-${slug.slice(0, 12)}-${Math.random().toString(36).slice(2, 7)}`,
        name: data.name,
        slug,
        brandId: data.brandId,
        categoryId: data.categoryId,
        condition: data.condition,
        pricePaise: Math.round(data.priceRupees * 100),
        mrpPaise: Math.max(Math.round(data.mrpRupees * 100), Math.round(data.priceRupees * 100)),
        releaseDate: data.releaseDate || "TBA",
        shortDescription: data.shortDescription,
        description: data.description,
        featured: data.isFeatured,
        active: data.isActive,
        inventory: { create: { quantity: 0 } },
        images: {
          create: images.map((url, i) => ({
            url,
            sort: i,
            role: i === 0 ? "primary" : "gallery",
            alt: `${data.name} image ${i + 1}`,
          })),
        },
        platforms: { create: data.platformIds.map((platform) => ({ platform })) },
        genres: { create: data.genreIds.map((genre) => ({ genre })) },
        preOrder: data.preOrderEnabled
          ? {
              create: {
                status: data.preOrderStatus,
                shipWindow: data.preOrderShipWindow || "Ship window TBA",
                releaseDate: data.releaseDate || null,
                depositPaise: data.preOrderDepositRupees
                  ? Math.round(data.preOrderDepositRupees * 100)
                  : null,
              },
            }
          : undefined,
      },
      select: { id: true },
    });
    savedProductId = product.id;

    // Edition sync (Phase 9): create/update rows, and for removals prefer
    // deactivation when orders reference the edition — financial history
    // keeps its variant linkage.
    {
      const keepIds = new Set(data.variants.map((v) => v.id).filter((v): v is string => !!v));
      const existingVariants = await prisma.productVariant.findMany({
        where: { productId: product.id },
        select: { id: true },
      });
      for (const row of existingVariants) {
        if (keepIds.has(row.id)) continue;
        const referenced = await prisma.orderItem.count({ where: { variantId: row.id } });
        if (referenced > 0) {
          await prisma.productVariant.update({ where: { id: row.id }, data: { active: false } });
        } else {
          await prisma.productVariant.delete({ where: { id: row.id } });
        }
      }
      for (const [index, v] of data.variants.entries()) {
        const payload = {
          name: v.name,
          pricePaise: Math.round(v.priceRupees * 100),
          mrpPaise: v.mrpRupees === undefined ? null : Math.round(v.mrpRupees * 100),
          active: v.active,
          sortOrder: index,
        };
        if (v.id) {
          await prisma.productVariant.update({ where: { id: v.id }, data: payload });
        } else {
          await prisma.productVariant.create({ data: { productId: product.id, ...payload } });
        }
      }
    }

    if (editing) {
      // Join tables are replaced wholesale on update; inventory is adjusted
      // via the Inventory page (movements preserved), pre-order upserted.
      await prisma.$transaction([
        prisma.productPlatform.deleteMany({ where: { productId: product.id } }),
        prisma.productGenre.deleteMany({ where: { productId: product.id } }),
        prisma.productPlatform.createMany({
          data: data.platformIds.map((platform) => ({ productId: product.id, platform })),
        }),
        prisma.productGenre.createMany({
          data: data.genreIds.map((genre) => ({ productId: product.id, genre })),
        }),
        prisma.productImage.deleteMany({ where: { productId: product.id } }),
        prisma.productImage.createMany({
          data: images.map((url, i) => ({
            productId: product.id,
            url,
            sort: i,
            role: i === 0 ? "primary" : "gallery",
            alt: `${data.name} image ${i + 1}`,
          })),
        }),
        prisma.inventory.upsert({
          where: { productId: product.id },
          update: {},
          create: { productId: product.id, quantity: 0 },
        }),
      ]);
      await prisma.$transaction(async (tx) => {
        if (data.preOrderEnabled) {
          await tx.preOrder.upsert({
            where: { productId: product.id },
            update: {
              status: data.preOrderStatus,
              shipWindow: data.preOrderShipWindow || "Ship window TBA",
              depositPaise: data.preOrderDepositRupees
                ? Math.round(data.preOrderDepositRupees * 100)
                : null,
            },
            create: {
              productId: product.id,
              status: data.preOrderStatus,
              shipWindow: data.preOrderShipWindow || "Ship window TBA",
              releaseDate: data.releaseDate || null,
              depositPaise: data.preOrderDepositRupees
                ? Math.round(data.preOrderDepositRupees * 100)
                : null,
            },
          });
        } else {
          await tx.preOrder.deleteMany({ where: { productId: product.id } });
        }
      });
    } else if (data.stockQty > 0) {
      await moveStock(product.id, data.stockQty, "RESTOCK");
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("Unique constraint") || message.includes("P2002")) {
      return { error: "That slug is already taken — pick another." };
    }
    return { error: "Saving the product failed. Check the form and try again." };
  }

  revalidateTag("catalog", "max");
  revalidatePath("/admin/products");
  revalidatePath("/admin");
  revalidatePath("/admin/inventory");

  // Phase 7: a lowered price evaluates customer price alerts — each
  // eligible alert fires one in-app notification (baseline advances so a
  // single drop notifies once).
  let alertSuffix = "";
  let alertsFired = 0;
  if (editing && savedProductId) {
    const newPaise = Math.round(data.priceRupees * 100);
    alertsFired = await evaluatePriceDrop(savedProductId, newPaise, previous?.pricePaise ?? null);
    if (alertsFired > 0) alertSuffix = `&alerts=${alertsFired}`;
  }
  await logAudit(admin.id, editing ? "product.update" : "product.create", "product", savedProductId ?? undefined, {
    name: data.name,
    slug,
    pricePaise: Math.round(data.priceRupees * 100),
    previousPricePaise: previous?.pricePaise ?? null,
    variants: data.variants.length,
    alertsFired,
  });
  redirect(
    editing
      ? `/admin/products?saved=${encodeURIComponent(slug)}${alertSuffix}`
      : "/admin/products?saved=1",
  );
}

export async function toggleProductActiveAction(formData: FormData): Promise<void> {
  const admin = assertPermission(await getSessionUser(), "admin:access");
  const id = z.string().min(1).parse(formData.get("id"));
  const product = await prisma.product.findUnique({ where: { id }, select: { active: true } });
  if (!product) return;
  await prisma.product.update({ where: { id }, data: { active: !product.active } });
  await logAudit(admin.id, "product.toggle_active", "product", id, { active: !product.active });
  revalidateTag("catalog", "max");
  revalidatePath("/admin/products");
}

// ─── Orders & shipments ─────────────────────────────────────────────────

const TRANSITIONS: Record<string, { from: string[]; shipment?: string }> = {
  SHIPPED: { from: ["PAID"], shipment: "LABEL_CREATED" },
  DELIVERED: { from: ["SHIPPED"], shipment: "DELIVERED" },
  CANCELLED: { from: ["PENDING", "PAID"] },
};

export async function transitionOrderAction(formData: FormData): Promise<void> {
  const admin = assertPermission(await getSessionUser(), "admin:access");
  const orderId = z.string().min(1).parse(formData.get("orderId"));
  const to = z.string().refine((v) => v in TRANSITIONS).parse(formData.get("to"));
  const awb = z.string().trim().max(60).optional().default("").parse(formData.get("awb") ?? "");

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, payment: true, shipment: true },
  });
  if (!order) return;
  const rule = TRANSITIONS[to];
  if (!rule.from.includes(order.status)) return;

  await prisma.$transaction(async (tx) => {
    if (to === "CANCELLED" && order.status === "PAID") {
      // Paid orders restock everything (pre-orders reserve windows, not stock).
      for (const item of order.items) {
        if (item.isPreOrder) continue;
        await tx.inventory.updateMany({
          where: { productId: item.productId },
          data: { quantity: { increment: item.qty } },
        });
        await tx.stockMovement.create({
          data: { productId: item.productId, delta: item.qty, reason: "RESTOCK" },
        });
      }
    }
    if (to === "CANCELLED") {
      // Refund is a labelled stub until Razorpay refund API credentials land.
      await tx.payment.update({
        where: { orderId },
        data: { status: order.status === "PAID" ? "REFUND_PENDING" : "FAILED" },
      });
    }
    await tx.order.update({ where: { id: orderId }, data: { status: to } });
    if (rule.shipment) {
      await tx.shipment.upsert({
        where: { orderId },
        update: { status: rule.shipment, ...(awb ? { awb } : {}) },
        create: {
          orderId,
          provider: "SHIPROCKET_STUB",
          status: rule.shipment,
          awb: awb || null,
          etaText: order.etaText,
        },
      });
    } else if (to === "CANCELLED" && order.shipment) {
      await tx.shipment.update({ where: { id: order.shipment.id }, data: { status: "CANCELLED" } });
    }
  });

  await logAudit(admin.id, "order.transition", "order", orderId, {
    orderNumber: order.orderNumber,
    from: order.status,
    to,
    awb: awb || undefined,
  });
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  revalidatePath(`/orders/${orderId}`);
}

export async function updateShipmentAction(formData: FormData): Promise<void> {
  const admin = assertPermission(await getSessionUser(), "admin:access");
  const orderId = z.string().min(1).parse(formData.get("orderId"));
  const awb = z.string().trim().max(60).parse(formData.get("awb"));
  const status = z.enum(["LABEL_CREATED", "IN_TRANSIT", "DELIVERED"]).parse(formData.get("status"));
  await prisma.shipment.update({ where: { orderId }, data: { awb, status } });
  await logAudit(admin.id, "shipment.update", "shipment", orderId, { awb, status });
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
}

// ─── Inventory ──────────────────────────────────────────────────────────

export async function adjustStockAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  let admin: SessionUser;
  try {
    admin = assertPermission(user, "admin:access");
  } catch {
    return { error: "You don't have permission to adjust stock." };
  }
  const schema = z.object({
    productId: z.string().min(1),
    delta: z.coerce.number().int().refine((v) => v !== 0, "Enter a non-zero quantity"),
    reason: z.enum(["RESTOCK", "CORRECTION", "DAMAGE", "SALE"]),
  });
  const parsed = schema.safeParse({
    productId: formData.get("productId") ?? "",
    delta: formData.get("delta"),
    reason: formData.get("reason") ?? "CORRECTION",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid adjustment." };
  }
  try {
    await moveStock(parsed.data.productId, parsed.data.delta, parsed.data.reason);
  } catch (error) {
    if (error instanceof Error && error.message === "STOCK_FLOOR") {
      return { error: "Stock can't go below zero." };
    }
    return { error: "Adjustment failed." };
  }
  await logAudit(admin.id, "stock.adjust", "inventory", parsed.data.productId, {
    delta: parsed.data.delta,
    reason: parsed.data.reason,
  });
  revalidateTag("catalog", "max");
  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
  return { success: `Stock ${parsed.data.delta > 0 ? "+" : ""}${parsed.data.delta} recorded.` };
}

// ─── Marketing (banners) ────────────────────────────────────────────────

export async function createBannerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  let admin: SessionUser;
  try {
    admin = assertPermission(user, "admin:access");
  } catch {
    return { error: "You don't have permission to manage marketing." };
  }
  const schema = z.object({
    message: z.string().trim().min(4).max(140),
    href: z.string().trim().regex(/^\/\S*$/).or(z.literal("")).optional(),
    tone: z.enum(["neutral", "accent", "success"]).default("neutral"),
    priority: z.coerce.number().int().min(0).max(100).default(0),
  });
  const parsed = schema.safeParse({
    message: formData.get("message") ?? "",
    href: formData.get("href") ?? "",
    tone: formData.get("tone") ?? "neutral",
    priority: formData.get("priority") ?? 0,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid banner." };
  }
  const banner = await prisma.banner.create({
    data: {
      slot: "ANNOUNCEMENT",
      message: parsed.data.message,
      href: parsed.data.href || null,
      tone: parsed.data.tone,
      priority: parsed.data.priority,
    },
    select: { id: true },
  });
  await logAudit(admin.id, "banner.create", "banner", banner.id, {
    message: parsed.data.message,
    priority: parsed.data.priority,
  });
  revalidateTag("config", "max");
  revalidatePath("/admin/marketing");
  revalidatePath("/", "layout");
  return { success: "Banner added — live on the storefront." };
}

export async function toggleBannerAction(formData: FormData): Promise<void> {
  const admin = assertPermission(await getSessionUser(), "admin:access");
  const id = z.string().min(1).parse(formData.get("id"));
  const banner = await prisma.banner.findUnique({ where: { id }, select: { active: true } });
  if (!banner) return;
  await prisma.banner.update({ where: { id }, data: { active: !banner.active } });
  await logAudit(admin.id, "banner.toggle", "banner", id, { active: !banner.active });
  revalidateTag("config", "max");
  revalidatePath("/admin/marketing");
  revalidatePath("/", "layout");
}

export async function deleteBannerAction(formData: FormData): Promise<void> {
  const admin = assertPermission(await getSessionUser(), "admin:access");
  const id = z.string().min(1).parse(formData.get("id"));
  await prisma.banner.delete({ where: { id } });
  await logAudit(admin.id, "banner.delete", "banner", id);
  revalidateTag("config", "max");
  revalidatePath("/admin/marketing");
  revalidatePath("/", "layout");
}

// ─── Appearance ─────────────────────────────────────────────────────────

export async function saveAppearanceAction(formData: FormData): Promise<void> {
  const admin = assertPermission(await getSessionUser(), "admin:access");
  const presetId = z.string().parse(formData.get("presetId"));
  if (!APPEARANCE_PRESETS.some((p) => p.id === presetId)) return;
  await saveAppearancePreset(presetId);
  await logAudit(admin.id, "appearance.save", "appearance", presetId);
  revalidateTag("config", "max");
  revalidatePath("/", "layout");
}

// ─── Roles ──────────────────────────────────────────────────────────────

export async function assignRoleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  let admin: SessionUser;
  try {
    admin = assertPermission(user, "admin:access");
  } catch {
    return { error: "You don't have permission to manage roles." };
  }
  const schema = z.object({
    userId: z.string().min(1),
    roleId: z.string().min(1),
  });
  const parsed = schema.safeParse({
    userId: formData.get("userId") ?? "",
    roleId: formData.get("roleId") ?? "",
  });
  if (!parsed.success) return { error: "Invalid role assignment." };
  if (parsed.data.userId === user!.id) {
    return { error: "You can't change your own role — ask another admin." };
  }
  const role = await prisma.role.findUnique({ where: { id: parsed.data.roleId } });
  if (!role) return { error: "Unknown role." };
  await prisma.user.update({
    where: { id: parsed.data.userId },
    data: { roleId: parsed.data.roleId },
  });
  await logAudit(admin.id, "role.assign", "role", parsed.data.userId, {
    roleId: parsed.data.roleId,
    role: role.name,
  });
  revalidatePath("/admin/roles");
  revalidatePath("/admin");
  return { success: "Role updated." };
}

// ─── Coupons (Phase 7) ──────────────────────────────────────────────────

const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,24}$/, "Code: 3–24 letters, digits, - or _"),
    kind: z.enum(["PERCENT", "FLAT"]),
    percentValue: z.coerce.number().int().optional(),
    flatRupees: z.coerce.number().optional(),
    minRupees: z.coerce.number().min(0).max(1_000_000).default(0),
    maxRupees: z.coerce.number().min(0).max(1_000_000).optional(),
    maxUses: z.coerce.number().int().min(1).max(1_000_000).optional(),
    perUserLimit: z.coerce.number().int().min(0).max(100).default(1),
    expiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")),
    description: z.string().trim().max(160).optional(),
    isActive: z.boolean().default(true),
  })
  .refine(
    (d) =>
      d.kind === "PERCENT"
        ? d.percentValue !== undefined &&
          d.percentValue >= PERCENT_BOUNDS.min &&
          d.percentValue <= PERCENT_BOUNDS.max
        : d.flatRupees !== undefined && d.flatRupees >= 1,
    { message: "Enter a discount value for the selected type." },
  );

export async function saveCouponAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  let admin: SessionUser;
  try {
    admin = assertPermission(user, "admin:access");
  } catch {
    return { error: "You don't have permission to manage coupons." };
  }

  const parsed = couponSchema.safeParse({
    code: formData.get("code") ?? "",
    kind: formData.get("kind") ?? "PERCENT",
    percentValue: formData.get("percentValue") || undefined,
    flatRupees: formData.get("flatRupees") || undefined,
    minRupees: formData.get("minRupees") ?? 0,
    maxRupees: formData.get("maxRupees") || undefined,
    maxUses: formData.get("maxUses") || undefined,
    perUserLimit: formData.get("perUserLimit") ?? 1,
    expiresAt: formData.get("expiresAt") ?? "",
    description: formData.get("description") ?? "",
    isActive: formData.get("isActive") === "on",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid coupon." };
  }
  const d = parsed.data;
  const data = {
    code: d.code,
    kind: d.kind,
    value:
      d.kind === "PERCENT"
        ? Math.round(d.percentValue!)
        : Math.round(d.flatRupees! * 100),
    minPaise: Math.round(d.minRupees * 100),
    maxPaise: d.maxRupees ? Math.round(d.maxRupees * 100) : null,
    maxUses: d.maxUses ?? null,
    perUserLimit: d.perUserLimit,
    expiresAt: d.expiresAt ? new Date(`${d.expiresAt}T23:59:59`) : null,
    description: d.description || null,
    active: d.isActive,
  };

  const idRaw = formData.get("id");
  let couponId: string;
  const editingCoupon = typeof idRaw === "string" && idRaw.length > 0;
  try {
    if (editingCoupon) {
      const saved = await prisma.coupon.update({ where: { id: idRaw }, data, select: { id: true } });
      couponId = saved.id;
    } else {
      const saved = await prisma.coupon.create({ data, select: { id: true } });
      couponId = saved.id;
    }
  } catch (error) {
    if (error instanceof Error && (error.message.includes("Unique") || error.message.includes("P2002"))) {
      return { error: "That code already exists." };
    }
    return { error: "Saving the coupon failed." };
  }
  await logAudit(admin.id, editingCoupon ? "coupon.update" : "coupon.create", "coupon", couponId, {
    code: d.code,
    kind: d.kind,
    value: data.value,
    active: data.active,
  });
  revalidatePath("/admin/marketing");
  return { success: `Coupon ${d.code} saved.` };
}

export async function toggleCouponAction(formData: FormData): Promise<void> {
  const admin = assertPermission(await getSessionUser(), "admin:access");
  const id = z.string().min(1).parse(formData.get("id"));
  const coupon = await prisma.coupon.findUnique({ where: { id }, select: { active: true } });
  if (!coupon) return;
  await prisma.coupon.update({ where: { id }, data: { active: !coupon.active } });
  await logAudit(admin.id, "coupon.toggle", "coupon", id, { active: !coupon.active });
  revalidatePath("/admin/marketing");
}

export async function deleteCouponAction(formData: FormData): Promise<void> {
  const admin = assertPermission(await getSessionUser(), "admin:access");
  const id = z.string().min(1).parse(formData.get("id"));
  const coupon = await prisma.coupon.findUnique({
    where: { id },
    select: { code: true, usedCount: true, active: true },
  });
  if (!coupon) return;
  if (coupon.usedCount > 0) {
    // Financial records (CouponUsage) survive by design — deactivate instead.
    if (coupon.active) {
      await prisma.coupon.update({ where: { id }, data: { active: false } });
    }
  } else {
    await prisma.coupon.delete({ where: { id } });
  }
  await logAudit(admin.id, coupon.usedCount > 0 ? "coupon.retire" : "coupon.delete", "coupon", id, {
    code: coupon.code,
  });
  revalidatePath("/admin/marketing");
}

// ─── Bundles (Phase 7) ──────────────────────────────────────────────────

const bundleSchema = z.object({
  name: z.string().trim().min(4).max(90),
  slug: z.string().trim().max(90).optional().default(""),
  description: z.string().trim().max(200).optional(),
  discountPct: z.coerce.number().int().min(0).max(30, "Discount caps at 30%"),
  productIds: z
    .array(z.string().min(1))
    .min(2, "Pick at least two products")
    .max(6, "Six products max per bundle"),
  isActive: z.boolean().default(true),
});

export async function saveBundleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  let admin: SessionUser;
  try {
    admin = assertPermission(user, "admin:access");
  } catch {
    return { error: "You don't have permission to manage bundles." };
  }

  const parsed = bundleSchema.safeParse({
    name: formData.get("name") ?? "",
    slug: formData.get("slug") ?? "",
    description: formData.get("description") ?? "",
    discountPct: formData.get("discountPct") ?? 0,
    productIds: formData.getAll("productIds"),
    isActive: formData.get("isActive") === "on",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid bundle." };
  }
  const d = parsed.data;
  const slug = d.slug ? slugify(d.slug) : slugify(d.name);
  if (!slug) return { error: "Could not build a slug from the name." };

  const products = await prisma.product.findMany({
    where: { id: { in: d.productIds } },
    select: { id: true },
  });
  if (products.length !== d.productIds.length) {
    return { error: "Some selected products no longer exist." };
  }

  const idRaw = formData.get("id");
  const editingBundle = typeof idRaw === "string" && idRaw.length > 0;
  let bundleId: string | null = null;
  try {
    await prisma.$transaction(async (tx) => {
      const data = {
        name: d.name,
        slug,
        description: d.description || null,
        discountPct: d.discountPct,
        active: d.isActive,
      };
      const bundle =
        editingBundle
          ? await tx.bundle.update({ where: { id: idRaw }, data, select: { id: true } })
          : await tx.bundle.create({ data, select: { id: true } });
      bundleId = bundle.id;
      await tx.bundleItem.deleteMany({ where: { bundleId: bundle.id } });
      await tx.bundleItem.createMany({
        data: d.productIds.map((productId) => ({ bundleId: bundle.id, productId })),
      });
    });
  } catch (error) {
    if (error instanceof Error && (error.message.includes("Unique") || error.message.includes("P2002"))) {
      return { error: "That bundle slug is taken — pick another." };
    }
    return { error: "Saving the bundle failed." };
  }
  await logAudit(admin.id, editingBundle ? "bundle.update" : "bundle.create", "bundle", bundleId ?? undefined, {
    name: d.name,
    slug,
    discountPct: d.discountPct,
    members: d.productIds.length,
    active: d.isActive,
  });
  revalidatePath("/admin/bundles");
  revalidatePath("/bundles");
  return { success: `Bundle “${d.name}” saved.` };
}

export async function toggleBundleAction(formData: FormData): Promise<void> {
  const admin = assertPermission(await getSessionUser(), "admin:access");
  const id = z.string().min(1).parse(formData.get("id"));
  const bundle = await prisma.bundle.findUnique({ where: { id }, select: { active: true } });
  if (!bundle) return;
  await prisma.bundle.update({ where: { id }, data: { active: !bundle.active } });
  await logAudit(admin.id, "bundle.toggle", "bundle", id, { active: !bundle.active });
  revalidatePath("/admin/bundles");
  revalidatePath("/bundles");
}

export async function deleteBundleAction(formData: FormData): Promise<void> {
  const admin = assertPermission(await getSessionUser(), "admin:access");
  const id = z.string().min(1).parse(formData.get("id"));
  await prisma.bundle.delete({ where: { id } });
  await logAudit(admin.id, "bundle.delete", "bundle", id);
  revalidatePath("/admin/bundles");
  revalidatePath("/bundles");
}

// ─── Review moderation (Phase 7) ────────────────────────────────────────

export async function moderateReviewAction(formData: FormData): Promise<void> {
  const admin = assertPermission(await getSessionUser(), "admin:access");
  const id = z.string().min(1).parse(formData.get("id"));
  const to = z.enum(["APPROVED", "HIDDEN"]).parse(formData.get("to"));
  const review = await prisma.review.update({
    where: { id },
    data: { status: to },
    select: { productId: true },
  });
  await logAudit(admin.id, "review.moderate", "review", id, { to });
  await recomputeProductRating(review.productId);
  revalidateTag("catalog", "max");
  revalidatePath("/admin/reviews");
}

export async function deleteReviewAction(formData: FormData): Promise<void> {
  const admin = assertPermission(await getSessionUser(), "admin:access");
  const id = z.string().min(1).parse(formData.get("id"));
  const review = await prisma.review.delete({
    where: { id },
    select: { productId: true },
  });
  await logAudit(admin.id, "review.delete", "review", id);
  await recomputeProductRating(review.productId);
  revalidateTag("catalog", "max");
  revalidatePath("/admin/reviews");
}
