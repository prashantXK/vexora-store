/**
 * Catalog domain types. These mirror the future Prisma models so the
 * swap from sample data to the database (Phase 3) stays type-compatible.
 */

export type CategorySlug =
  | "playstation"
  | "xbox"
  | "nintendo"
  | "pc-gaming"
  | "physical-games"
  | "controllers"
  | "headsets"
  | "keyboards-mice"
  | "gaming-monitors"
  | "gaming-pcs"
  | "accessories"
  | "merchandise"
  | "gaming-chairs";

export type Platform =
  | "PlayStation 5"
  | "PlayStation 4"
  | "Xbox Series X|S"
  | "Nintendo Switch"
  | "PC"
  | "Multi-platform";

/** Physical condition — pre-owned and refurbished are always explicit. */
export type ProductCondition = "NEW" | "PRE_OWNED" | "REFURBISHED";

export type ProductBadge = "NEW" | "PRE_ORDER" | "DEAL" | "EXCLUSIVE" | "LIMITED";

export interface Category {
  slug: CategorySlug;
  name: string;
  blurb: string;
}

export interface Brand {
  slug: string;
  name: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

/** Phase 9: purchasable edition — price is DB truth, re-derived at checkout. */
export interface ProductVariantOption {
  id: string;
  name: string;
  price: number;
  mrp: number | null;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  /** Editions beyond the base product; empty when the product sells as-is. */
  variants: ProductVariantOption[];
  brand: string;
  category: CategorySlug;
  /** Platforms this product is compatible with — compatibility is data, never prose. */
  platforms: Platform[];
  price: number;
  mrp: number;
  condition: ProductCondition;
  /** Units on hand; the API layer will enforce atomic decrements (Phase 5). */
  stock: number;
  /** null = unrated. Ratings are never fabricated. */
  rating: number | null;
  reviewCount: number;
  badges: ProductBadge[];
  releaseDate: string; // ISO date
  shortDescription: string;
  description: string;
  edition?: string;
  genres?: string[];
  ageRating?: string;
  languages?: string[];
  multiplayer?: string;
  /** For pre-orders: expected ship window. */
  preOrderShipWindow?: string;
  specs: ProductSpec[];
  features: string[];
  /**
   * Primary product photograph (local /images path in Phase 1; Cloudinary
   * URL when the Phase 3 asset pipeline lands). Absent = tile fallback.
   */
  image?: string;
  /** Additional gallery shots, if any. */
  gallery?: string[];
}
