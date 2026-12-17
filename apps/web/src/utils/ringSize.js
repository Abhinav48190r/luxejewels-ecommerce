// Ring sizes: US size ↔ inside diameter (mm). Shared by the size chart and the size finder.
export const RING = [['4', 14.9], ['4.5', 15.3], ['5', 15.7], ['5.5', 16.1], ['6', 16.5], ['6.5', 16.9], ['7', 17.3], ['7.5', 17.7], ['8', 18.1], ['8.5', 18.5], ['9', 18.9], ['9.5', 19.4], ['10', 19.8], ['10.5', 20.2], ['11', 20.6]];

// Indian sizes run roughly 2.86 sizes per mm of diameter (Indian 1 ≈ 13.35 mm)
export const indianSize = (mm) => Math.max(1, Math.round((mm - 13) * 2.86));

export const CARD_MM = 85.6; // ID-1 bank / ATM card width

/** Nearest US size for an inside diameter. Returns null outside the chart (±0.6 mm). */
export function usSizeFor(mm) {
  if (!(mm > 0)) return null;
  let best = null;
  for (const [s, d] of RING) if (!best || Math.abs(d - mm) < Math.abs(best[1] - mm)) best = [s, d];
  if (Math.abs(best[1] - mm) > 0.6) return null;
  return best[0];
}

/** Closest size this product is made in (sizes are US strings like "6.5"). */
export function closestOffered(mm, offered = []) {
  const withMm = offered.map((s) => [s, RING.find(([u]) => u === String(s))?.[1]]).filter(([, d]) => d);
  if (!withMm.length) return null;
  return withMm.reduce((a, b) => (Math.abs(b[1] - mm) < Math.abs(a[1] - mm) ? b : a))[0];
}

export const diameterFromCircumference = (c) => c / Math.PI;
