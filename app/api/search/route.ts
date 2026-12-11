import { NextResponse, type NextRequest } from "next/server";

import { searchProducts } from "@/lib/services/catalog";

/**
 * Catalog search API — serves the ⌘K dialog and any future client that
 * needs ranked suggestions. Query results are request-scoped (never
 * cached per-URL); the underlying service call reuses the shared
 * "catalog"-tagged cache. Postgres full-text swaps in on the provider
 * migration without a contract change.
 */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim();
  const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? "8");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 24) : 8;

  const hits = await searchProducts(q, limit);

  return NextResponse.json(
    { query: q, hits },
    { headers: { "Cache-Control": "no-store" } },
  );
}
