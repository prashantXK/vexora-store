/**
 * Bundles service — read-side for bundle merchandising. All pricing is
 * derived from member Product rows at read time (bundle price = sum of
 * selling prices minus the discount percent), so price edits flow through
 * automatically and checkout re-derives the same math server-side.
 */

import { prisma } from "@/lib/db/prisma";

export interface BundleDisplayItem {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  pricePaise: number;
  mrpPaise: number;
  stock: number;
  platform: string | null;
  condition: string;
}

export interface BundleDisplay {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  discountPct: number;
  active: boolean;
  items: BundleDisplayItem[];
  /** Sum of member selling prices */
  listPaise: number;
  /** listPaise minus the percent discount */
  pricePaise: number;
  savingsPaise: number;
  /** Every member has stock — add-to-cart is disabled otherwise */
  inStock: boolean;
}

/**
 * Pure bundle pricing — the single definition of the math used by the
 * storefront display, the admin form preview and (via re-derivation from
 * the Bundle row) checkout. Floor, never round: the store never charges
 * a fractional paise more than the advertised math.
 */
export function computeBundleMath(
  listPaise: number,
  discountPct: number,
): { listPaise: number; savingsPaise: number; pricePaise: number } {
  const savingsPaise = Math.floor((listPaise * discountPct) / 100);
  return { listPaise, savingsPaise, pricePaise: listPaise - savingsPaise };
}

function toDisplay(
  bundle: {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    discountPct: number;
    active: boolean;
    items: {
      product: {
        id: string;
        slug: string;
        name: string;
        pricePaise: number;
        mrpPaise: number;
        condition: string;
        platforms: { platform: string }[];
        images: { url: string }[];
        inventory: { quantity: number } | null;
      };
    }[];
  },
): BundleDisplay {
  const items: BundleDisplayItem[] = bundle.items.map(({ product }) => ({
    productId: product.id,
    slug: product.slug,
    name: product.name,
    image: product.images[0]?.url ?? null,
    pricePaise: product.pricePaise,
    mrpPaise: product.mrpPaise,
    stock: product.inventory?.quantity ?? 0,
    platform: product.platforms[0]?.platform ?? null,
    condition: product.condition,
  }));
  const listPaise = items.reduce((s, i) => s + i.pricePaise, 0);
  const { savingsPaise, pricePaise } = computeBundleMath(listPaise, bundle.discountPct);
  return {
    id: bundle.id,
    slug: bundle.slug,
    name: bundle.name,
    description: bundle.description,
    discountPct: bundle.discountPct,
    active: bundle.active,
    items,
    listPaise,
    pricePaise,
    savingsPaise,
    inStock: items.length > 0 && items.every((i) => i.stock > 0),
  };
}

const include = {
  items: {
    include: {
      product: {
        include: {
          platforms: true,
          images: { where: { role: "primary" }, take: 1 },
          inventory: true,
        },
      },
    },
  },
} as const;

/** Active bundles for the storefront, cheapest discount first is editorial — keep createdAt order. */
export async function getActiveBundles(): Promise<BundleDisplay[]> {
  const rows = await prisma.bundle.findMany({
    where: { active: true },
    orderBy: { createdAt: "desc" },
    include,
  });
  return rows.map(toDisplay);
}

export async function getBundleBySlug(slug: string): Promise<BundleDisplay | null> {
  const row = await prisma.bundle.findUnique({
    where: { slug },
    include,
  });
  return row && row.active ? toDisplay(row) : null;
}

/** Active bundles containing this product — powers the product-page cross-sell. */
export async function getBundlesForProduct(productId: string): Promise<BundleDisplay[]> {
  const rows = await prisma.bundle.findMany({
    where: { active: true, items: { some: { productId } } },
    orderBy: { createdAt: "desc" },
    include,
  });
  return rows.map(toDisplay);
}

/** Admin list — every bundle regardless of active state. */
export async function getAllBundles(): Promise<BundleDisplay[]> {
  const rows = await prisma.bundle.findMany({
    orderBy: { createdAt: "desc" },
    include,
  });
  return rows.map(toDisplay);
}
