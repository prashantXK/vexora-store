/**
 * Seed the catalog database from the labelled sample dataset
 * (lib/seed/catalog.ts). Idempotent: safe to run repeatedly —
 * categories, brands and products are upserted by slug, child rows
 * are rebuilt per product, and the INITIAL stock movement is written
 * only once so re-seeding never duplicates or wipes movement history.
 *
 * Run: npm run db:seed   (tsx resolves the @/ path aliases via tsconfig)
 */

import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

import { SAMPLE_BRANDS, SAMPLE_CATEGORIES, SAMPLE_PRODUCTS } from "../lib/seed/catalog";
import { imageForSlug } from "../lib/seed/images";

const prisma = new PrismaClient();

/** Store money as paise — ₹1 = 100 paise, never Float. */
const toPaise = (inr: number) => Math.round(inr * 100);

/** Sample brand names → the slugs used by lib/seed/catalog SAMPLE_BRANDS. */
const brandSlug = (name: string) =>
  SAMPLE_BRANDS.find((b) => b.name === name)?.slug ??
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function main() {
  for (const c of SAMPLE_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, blurb: c.blurb },
      create: { slug: c.slug, name: c.name, blurb: c.blurb },
    });
  }

  for (const b of SAMPLE_BRANDS) {
    await prisma.brand.upsert({
      where: { slug: b.slug },
      update: { name: b.name },
      create: { slug: b.slug, name: b.name },
    });
  }

  for (const p of SAMPLE_PRODUCTS) {
    // Products may name brands beyond the curated SAMPLE_BRANDS list
    // (Electronic Arts, Bandai Namco) — create those on first sight.
    const brand = await prisma.brand.upsert({
      where: { slug: brandSlug(p.brand) },
      update: { name: p.brand },
      create: { slug: brandSlug(p.brand), name: p.brand },
    });
    const category = await prisma.category.findUnique({ where: { slug: p.category } });
    if (!category) {
      throw new Error(`Seed references missing category for ${p.slug}`);
    }

    const data = {
      slug: p.slug,
      name: p.name,
      brandId: brand.id,
      categoryId: category.id,
      condition: p.condition,
      pricePaise: toPaise(p.price),
      mrpPaise: toPaise(p.mrp),
      rating: p.rating,
      reviewCount: p.reviewCount,
      releaseDate: p.releaseDate,
      shortDescription: p.shortDescription,
      description: p.description,
      edition: p.edition ?? null,
      ageRating: p.ageRating ?? null,
      multiplayer: p.multiplayer ?? null,
      preOrderShipWindow: p.preOrderShipWindow ?? null,
    };

    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: data,
      create: { id: p.id, ...data },
    });

    // Child rows are fully derived from the sample dataset — rebuild them.
    await prisma.productBadge.deleteMany({ where: { productId: product.id } });
    if (p.badges.length > 0) {
      await prisma.productBadge.createMany({
        data: p.badges.map((badge) => ({ productId: product.id, badge })),
      });
    }

    await prisma.productPlatform.deleteMany({ where: { productId: product.id } });
    if (p.platforms.length > 0) {
      await prisma.productPlatform.createMany({
        data: p.platforms.map((platform) => ({ productId: product.id, platform })),
      });
    }

    await prisma.productGenre.deleteMany({ where: { productId: product.id } });
    if (p.genres?.length) {
      await prisma.productGenre.createMany({
        data: p.genres.map((genre) => ({ productId: product.id, genre })),
      });
    }

    await prisma.productLanguage.deleteMany({ where: { productId: product.id } });
    if (p.languages?.length) {
      await prisma.productLanguage.createMany({
        data: p.languages.map((language) => ({ productId: product.id, language })),
      });
    }

    await prisma.productSpec.deleteMany({ where: { productId: product.id } });
    if (p.specs.length > 0) {
      await prisma.productSpec.createMany({
        data: p.specs.map((spec, sort) => ({
          productId: product.id,
          label: spec.label,
          value: spec.value,
          sort,
        })),
      });
    }

    await prisma.productFeature.deleteMany({ where: { productId: product.id } });
    if (p.features.length > 0) {
      await prisma.productFeature.createMany({
        data: p.features.map((text, sort) => ({ productId: product.id, text, sort })),
      });
    }

    // Asset pipeline: the photo resolver becomes ProductImage records (role
    // primary). Swapping to Cloudinary URLs later is a data update.
    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    const primaryUrl = imageForSlug(p.slug, p.category);
    if (primaryUrl) {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: primaryUrl,
          alt: `${p.name} — product photo`,
          sort: 0,
          role: "primary",
        },
      });
    }

    // Stock lives in Inventory; the opening balance is one INITIAL movement.
    await prisma.inventory.upsert({
      where: { productId: product.id },
      update: { quantity: p.stock },
      create: { productId: product.id, quantity: p.stock, lowStockAt: 4 },
    });
    const movementCount = await prisma.stockMovement.count({
      where: { productId: product.id },
    });
    if (movementCount === 0) {
      await prisma.stockMovement.create({
        data: { productId: product.id, delta: p.stock, reason: "INITIAL" },
      });
    }

    // Pre-order offering (none in the current sample dataset — the row is
    // created only when a product carries pre-order data).
    if (p.preOrderShipWindow) {
      const preOrderData = {
        productId: product.id,
        status: "OPEN",
        releaseDate: p.releaseDate,
        shipWindow: p.preOrderShipWindow,
      };
      await prisma.preOrder.upsert({
        where: { productId: product.id },
        update: preOrderData,
        create: preOrderData,
      });
    }
  }

  await seedAccounts();
  await seedPromotions();
  await seedPhase9();

  const counts = {
    categories: await prisma.category.count(),
    brands: await prisma.brand.count(),
    products: await prisma.product.count(),
    images: await prisma.productImage.count(),
    inventory: await prisma.inventory.count(),
    movements: await prisma.stockMovement.count(),
    preorders: await prisma.preOrder.count(),
    users: await prisma.user.count(),
    coupons: await prisma.coupon.count(),
    bundles: await prisma.bundle.count(),
    reviews: await prisma.review.count(),
    notifications: await prisma.notification.count(),
  };
  console.log("Seed complete:", counts);
}

/**
 * Phase 7 promotions seed: two labelled sample coupons and two sample
 * bundles, resolved against the catalog by slug. Reviews are deliberately
 * NOT seeded — they only exist when a real account writes one.
 */
async function seedPromotions() {
  const in45Days = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);

  await prisma.coupon.upsert({
    where: { code: "VAULT10" },
    update: { active: true },
    create: {
      code: "VAULT10",
      kind: "PERCENT",
      value: 10,
      minPaise: 499_900,
      maxPaise: 150_000,
      maxUses: 200,
      perUserLimit: 1,
      expiresAt: in45Days,
      description: "SAMPLE DATA — 10% off orders above ₹4,999 (max ₹1,500 off)",
    },
  });
  await prisma.coupon.upsert({
    where: { code: "FLAT500" },
    update: { active: true },
    create: {
      code: "FLAT500",
      kind: "FLAT",
      value: 50_000,
      minPaise: 599_900,
      maxUses: 100,
      perUserLimit: 1,
      expiresAt: in45Days,
      description: "SAMPLE DATA — flat ₹500 off orders above ₹5,999",
    },
  });

  const bundles: {
    slug: string;
    name: string;
    description: string;
    discountPct: number;
    productSlugs: string[];
  }[] = [
    {
      slug: "ps5-starter-vault",
      name: "PS5 starter vault",
      description: "Sample bundle — the console plus a launch-title disc, one box.",
      discountPct: 6,
      productSlugs: ["playstation-5-slim-digital", "spider-man-2-ps5"],
    },
    {
      slug: "pro-desk-upgrade",
      name: "Pro desk upgrade",
      description: "Sample bundle — wireless headset plus the classic precision mouse.",
      discountPct: 5,
      productSlugs: ["hyperx-cloud-3-wireless", "logitech-g502-x"],
    },
  ];

  for (const b of bundles) {
    const products = await prisma.product.findMany({
      where: { slug: { in: b.productSlugs } },
      select: { id: true },
    });
    if (products.length !== b.productSlugs.length) continue; // catalog changed — skip loudly on counts
    const bundle = await prisma.bundle.upsert({
      where: { slug: b.slug },
      update: {
        name: b.name,
        description: b.description,
        discountPct: b.discountPct,
        active: true,
      },
      create: {
        slug: b.slug,
        name: b.name,
        description: b.description,
        discountPct: b.discountPct,
        active: true,
      },
    });
    await prisma.bundleItem.deleteMany({ where: { bundleId: bundle.id } });
    await prisma.bundleItem.createMany({
      data: products.map((p) => ({ bundleId: bundle.id, productId: p.id })),
    });
  }
}

/**
 * RBAC seed: roles and permissions are data (Phase 4). The demo admin is
 * clearly labelled sample data — its credentials live in the README and
 * MUST be rotated before any real deployment.
 */
const PERMISSIONS: { key: string; description: string }[] = [
  { key: "account:manage", description: "Manage own profile and addresses" },
  { key: "wishlist:manage", description: "Manage own wishlist" },
  { key: "order:create", description: "Place orders (Phase 5 checkout)" },
  { key: "admin:access", description: "Access the admin dashboard (Phase 6)" },
];

const CUSTOMER_PERMISSIONS = ["account:manage", "wishlist:manage", "order:create"];

async function seedAccounts() {
  const adminRole = await prisma.role.upsert({
    where: { name: "ADMIN" },
    update: { description: "Store staff — full platform access" },
    create: { name: "ADMIN", description: "Store staff — full platform access" },
  });
  const customerRole = await prisma.role.upsert({
    where: { name: "CUSTOMER" },
    update: { description: "Shopper — own account, wishlist and orders" },
    create: { name: "CUSTOMER", description: "Shopper — own account, wishlist and orders" },
  });

  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { key: perm.key },
      update: { description: perm.description },
      create: perm,
    });
  }
  const allPermissions = await prisma.permission.findMany();
  for (const perm of allPermissions) {
    if (perm.key === "admin:access") {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: adminRole.id, permissionId: perm.id } },
        update: {},
        create: { roleId: adminRole.id, permissionId: perm.id },
      });
    } else if (CUSTOMER_PERMISSIONS.includes(perm.key)) {
      for (const role of [adminRole, customerRole]) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
          update: {},
          create: { roleId: role.id, permissionId: perm.id },
        });
      }
    }
  }

  // Labelled demo admin (sample data — credentials documented in README).
  const adminEmail = "admin@gamevault.example";
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { roleId: adminRole.id },
    create: {
      email: adminEmail,
      passwordHash: bcrypt.hashSync("gv-admin-demo", 10),
      roleId: adminRole.id,
      profile: { create: { name: "Vault Admin (demo)" } },
    },
  });
}
/**
 * Phase 9 demo data: purchasable editions on Spider-Man 2 and one
 * DELIVERED order inside the return window, so the returns lifecycle is
 * demonstrable end-to-end on a fresh database. Idempotent under reruns.
 */
async function seedPhase9() {
  const customerEmail = "aarav.sharma@example.in";
  const customerRole = await prisma.role.findUnique({ where: { name: "CUSTOMER" } });
  if (!customerRole) throw new Error("CUSTOMER role missing — run seedAccounts first.");
  const customer = await prisma.user.upsert({
    where: { email: customerEmail },
    update: {},
    create: {
      email: customerEmail,
      passwordHash: bcrypt.hashSync("vault-test-2026", 10),
      roleId: customerRole.id,
      profile: { create: { name: "Aarav Sharma" } },
    },
    select: { id: true },
  });

  const sm2 = await prisma.product.findUnique({ where: { slug: "spider-man-2-ps5" } });
  if (!sm2) throw new Error("Spider-Man 2 seed missing.");
  const editions = [
    { name: "Deluxe Edition", pricePaise: 499900, mrpPaise: 559900, sortOrder: 0 },
    { name: "Steelbook Edition", pricePaise: 479900, mrpPaise: 519900, sortOrder: 1 },
  ];
  for (const edition of editions) {
    const existing = await prisma.productVariant.findFirst({
      where: { productId: sm2.id, name: edition.name },
      select: { id: true },
    });
    if (existing) {
      await prisma.productVariant.update({ where: { id: existing.id }, data: edition });
    } else {
      await prisma.productVariant.create({ data: { productId: sm2.id, ...edition } });
    }
  }

  // DELIVERED demo order — placed 6 days ago, inside the 30-day window.
  const orderNumber = "GV-20260903-DEMO1";
  const existingOrder = await prisma.order.findUnique({ where: { orderNumber } });
  if (!existingOrder) {
    const placedAt = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
    await prisma.order.create({
      data: {
        orderNumber,
        userId: customer.id,
        status: "DELIVERED",
        subtotalPaise: 449900,
        shippingPaise: 0,
        totalPaise: 449900,
        shippingMethod: "Standard",
        etaText: "2–4 days · Maharashtra · Central India",
        shipToName: "Aarav Sharma",
        shipToPhone: "9876543210",
        shipToLine1: "12 Linking Road",
        shipToCity: "Mumbai",
        shipToState: "Maharashtra",
        shipToPincode: "400050",
        createdAt: placedAt,
        paidAt: placedAt,
        items: {
          create: {
            productId: sm2.id,
            nameSnapshot: sm2.name,
            platformSnapshot: "PlayStation 5",
            unitPricePaise: 449900,
            qty: 1,
          },
        },
        payment: {
          create: {
            provider: "RAZORPAY",
            providerOrderId: "order_sim_seeddemo1",
            providerPaymentId: "pay_sim_seeddemo1",
            amountPaise: 449900,
            status: "PAID",
            mode: "SANDBOX",
            signatureVerified: true,
            paidAt: placedAt,
          },
        },
        shipment: {
          create: {
            provider: "SHIPROCKET_STUB",
            status: "DELIVERED",
            awb: "SR-DEMO-0001",
            etaText: "Delivered",
          },
        },
      },
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
