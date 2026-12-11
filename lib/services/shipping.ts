/**
 * Shipping service — Shiprocket stand-in. Without Shiprocket API
 * credentials the sandbox runs a labelled, deterministic rate calculator:
 * PIN-zone ETAs (same regions as the PincodeChecker preview) plus the
 * site-wide free-shipping threshold. Swap the body of
 * getShippingOptions() for Shiprocket serviceability + rates when
 * credentials land — the rest of the app only sees ShippingOption.
 */

import { freeShippingThreshold } from "@/lib/config/site";
import { zoneForPincode } from "@/lib/pincode-zones";
import type { ShippingMethodId, ShippingOption } from "@/types/checkout";

// Re-exported for existing callers/tests that import the zone resolver
// from the shipping service.
export { zoneForPincode };

const STANDARD_BASE_PAISE = 7900;
const EXPRESS_SURCHARGE_PAISE = 9900;

/**
 * Rate quote for one PIN. Standard is free above the site threshold;
 * Express is always paid and truncates the zone ETA by ~2 days.
 */
export function getShippingOptions(
  pincode: string,
  subtotalPaise: number,
  hasPreOrder = false,
): ShippingOption[] {
  const zone = zoneForPincode(pincode);
  const standardFree = subtotalPaise >= freeShippingThreshold * 100;

  const expressEta = zone.eta.replace(/(\d+)/, (m) => String(Math.max(1, Number(m) - 2)));
  const preOrderNote = hasPreOrder ? " + pre-order ship window" : "";

  return [
    {
      id: "standard",
      label: "Standard",
      etaText: `${zone.eta} · ${zone.region}${preOrderNote}`,
      pricePaise: standardFree ? 0 : STANDARD_BASE_PAISE,
    },
    {
      id: "express",
      label: "Express",
      etaText: `${expressEta} · priority handling${preOrderNote}`,
      pricePaise: STANDARD_BASE_PAISE + EXPRESS_SURCHARGE_PAISE,
    },
  ];
}

export function methodLabel(id: ShippingMethodId): string {
  return id === "express" ? "Express" : "Standard";
}

/**
 * Live pincode resolution — asks India Post's public API for the exact
 * block / district / state of a PIN. Cached per-PIN; on any failure
 * (offline, timeout, unknown PIN) it resolves to null and callers fall
 * back to the postal-circle table in lib/pincode-zones.ts.
 */
const pinCache = new Map<string, { office: string; district: string; state: string } | null>();

export async function lookupPincode(
  pincode: string,
): Promise<{ office: string; district: string; state: string } | null> {
  if (!/^[1-9]\d{5}$/.test(pincode)) return null;
  const cached = pinCache.get(pincode);
  if (cached !== undefined) return cached;
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`, {
      signal: AbortSignal.timeout(4000),
      headers: { "User-Agent": "VexoraStorefront/1.0" },
    });
    if (!res.ok) throw new Error(`postalpincode ${res.status}`);
    const data = (await res.json()) as Array<{
      Status: string;
      PostOffice?: Array<{ Name: string; District: string; State: string; Block?: string }>;
    }>;
    const entry = data?.[0];
    const office = entry?.PostOffice?.[0];
    const result =
      entry?.Status === "Success" && office
        ? {
            office: office.Block && office.Block !== "NA" ? office.Block : office.Name,
            district: office.District,
            state: office.State,
          }
        : null;
    pinCache.set(pincode, result);
    return result;
  } catch {
    // Never cache a transient failure — the next request may succeed.
    return null;
  }
}
