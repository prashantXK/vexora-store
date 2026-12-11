/**
 * Indian PIN code → postal circle mapping. The old zone table keyed on
 * the first digit only, which labelled every "1…" PIN as Delhi — even
 * Himachal (17x), J&K (18x/19x) or UP (20x). This module resolves the
 * first TWO digits against India Post's standard postal-circle ranges
 * and falls back to the coarse first-digit zone when a prefix is unused.
 *
 * The PincodeChecker UI can additionally enrich this with a live India
 * Post lookup (/api/pincode) for the exact post office — on Vercel that
 * API is reachable; offline it degrades to this table silently.
 */

export interface PinZone {
  /** Human label, e.g. "Himachal Pradesh · North India" */
  region: string;
  eta: string;
}

/** First-digit macro zones (kept as the ETA + last-resort fallback). */
const FIRST_DIGIT_ZONES: Record<string, PinZone> = {
  "1": { region: "North India", eta: "2–4 days" },
  "2": { region: "Uttar Pradesh · North India", eta: "3–5 days" },
  "3": { region: "Rajasthan · Gujarat · West India", eta: "3–5 days" },
  "4": { region: "Maharashtra · Central India", eta: "2–4 days" },
  "5": { region: "Telangana · Karnataka · South India", eta: "3–5 days" },
  "6": { region: "Tamil Nadu · Kerala · South India", eta: "4–6 days" },
  "7": { region: "Eastern India", eta: "5–7 days" },
  "8": { region: "North-East & Jharkhand", eta: "5–8 days" },
  "9": { region: "APS & defence postal", eta: "6–9 days" },
};

/**
 * [fromPrefix, toPrefix, postal circle, macro region] — standard India
 * Post PIN-prefix ranges (first two digits of the PIN).
 */
const CIRCLE_RANGES: Array<[number, number, string, string]> = [
  [11, 11, "Delhi", "North India"],
  [12, 13, "Haryana", "North India"],
  [14, 16, "Punjab · Chandigarh", "North India"],
  [17, 17, "Himachal Pradesh", "North India"],
  [18, 19, "Jammu & Kashmir · Ladakh", "North India"],
  [20, 28, "Uttar Pradesh", "North India"],
  [30, 34, "Rajasthan", "West India"],
  [36, 39, "Gujarat", "West India"],
  [40, 44, "Maharashtra", "Central India"],
  [45, 48, "Madhya Pradesh", "Central India"],
  [49, 49, "Chhattisgarh", "Central India"],
  [50, 53, "Andhra Pradesh · Telangana", "South India"],
  [56, 59, "Karnataka", "South India"],
  [60, 64, "Tamil Nadu · Puducherry", "South India"],
  [67, 69, "Kerala · Lakshadweep", "South India"],
  [70, 74, "West Bengal · Sikkim", "East India"],
  [75, 77, "Odisha", "East India"],
  [78, 78, "Assam", "North-East"],
  [79, 79, "North-East states", "North-East"],
  [80, 85, "Bihar · Jharkhand", "East India"],
];

const CIRCLES: Record<string, { state: string; macro: string }> = {};
for (const [from, to, state, macro] of CIRCLE_RANGES) {
  for (let p = from; p <= to; p++) {
    CIRCLES[String(p).padStart(2, "0")] = { state, macro };
  }
}

export function zoneForPincode(pincode: string): PinZone {
  const circle = CIRCLES[pincode.slice(0, 2)];
  const firstDigit = FIRST_DIGIT_ZONES[pincode.slice(0, 1)];
  if (circle) {
    // ETA rides on the macro zone (same geometry as before); the label
    // is now the real postal circle, e.g. 176056 → Himachal Pradesh.
    const eta = firstDigit?.eta ?? "4–7 days";
    return { region: `${circle.state} · ${circle.macro}`, eta };
  }
  return firstDigit ?? { region: "India", eta: "4–7 days" };
}
