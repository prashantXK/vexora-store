import { NextResponse } from "next/server";

import { lookupPincode } from "@/lib/services/shipping";
import { zoneForPincode } from "@/lib/pincode-zones";

/**
 * GET /api/pincode?pin=176056 — delivery serviceability preview.
 * Resolves the PIN to its real locality via India Post's public API
 * (exact block/district/state when reachable) and always carries the
 * zone + ETA from the postal-circle table so the UI works offline.
 */
export async function GET(request: Request) {
  const pin = new URL(request.url).searchParams.get("pin") ?? "";
  if (!/^[1-9]\d{5}$/.test(pin)) {
    return NextResponse.json({ error: "Invalid pincode" }, { status: 400 });
  }
  const [live, zone] = await Promise.all([lookupPincode(pin), Promise.resolve(zoneForPincode(pin))]);
  return NextResponse.json({ pin, place: live, zone });
}
