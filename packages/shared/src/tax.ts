// GST for jewellery (HSN 7113, 3%). Intra-state supply is split into CGST + SGST;
// inter-state supply is charged as IGST. The place of supply is the delivery state.
import { toPaise, fromPaise } from "./money.ts";

export const JEWELLERY_HSN = "7113";
export const JEWELLERY_GST_PCT = 3;

const normState = (s: unknown): string => String(s ?? "").trim().toLowerCase().replace(/\s+/g, " ");

/** True only when both states are known and equal. An unknown store state means IGST. */
export function isIntraState(placeOfSupply: unknown, storeState: unknown): boolean {
  const a = normState(placeOfSupply);
  return a !== "" && a === normState(storeState);
}

export interface GstSplit {
  intraState: boolean;
  ratePct: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

/**
 * Split a GST amount (rupees) by place of supply. CGST + SGST always add up to the
 * total to the paisa: CGST takes the lower half, SGST the remainder.
 */
export function splitGst(
  gstRupees: number | string | null | undefined,
  placeOfSupply: unknown,
  storeState: unknown,
  ratePct: number = JEWELLERY_GST_PCT,
): GstSplit {
  const total = toPaise(gstRupees);
  const intraState = isIntraState(placeOfSupply, storeState);
  if (!intraState) {
    return { intraState, ratePct, cgst: 0, sgst: 0, igst: fromPaise(total), total: fromPaise(total) };
  }
  const cgst = Math.floor(total / 2);
  return { intraState, ratePct, cgst: fromPaise(cgst), sgst: fromPaise(total - cgst), igst: 0, total: fromPaise(total) };
}
