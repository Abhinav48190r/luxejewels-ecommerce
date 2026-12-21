// What a customer is told about getting a piece: ready to ship, made to order or sold out, and the
// days it takes. Stock comes from Inventory, making time from the product, shipping time from Settings.
import { MADE_TO_ORDER_STOCK, readyPieces, stockState } from "@luxe/shared/catalogue";
import { makeDaysOf, productCode, variantSku } from "../pricing/productSpecService.js";
import { stockRepository } from "../repositories/stockRepository.ts";
import settingsService from "./settingsService.js";

/** SKU of the variant a priced selection stands for. */
export function skuOfSelection(E, spec, name, selection) {
  const [, k] = String(selection.v || "").split(":");
  return variantSku(productCode(E, spec, name), { k, col: selection.col, sz: selection.sz });
}

/** A variant without a stock row is treated as made to order, as an order for it would be. */
export const levelOf = (row) => (row ? { stockQuantity: row.inventory?.stockQuantity ?? 0, madeToOrder: !!row.madeToOrder } : { stockQuantity: MADE_TO_ORDER_STOCK });

/**
 * state: ready | made-to-order | out. left: ready pieces. canMake: can be made once those are gone.
 * makeDays: making time if it is made. minDays/maxDays: from today to the door (null when sold out).
 */
export function deliveryOf(level, spec, shipping, qty = 1) {
  const state = stockState(level, qty);
  const makeDays = makeDaysOf(spec);
  const extra = state === "made-to-order" ? makeDays : 0;
  return {
    state,
    left: readyPieces(level),
    canMake: stockState(level, Infinity) === "made-to-order",
    makeDays,
    minDays: state === "out" ? null : shipping.deliveryDaysMin + extra,
    maxDays: state === "out" ? null : shipping.deliveryDaysMax + extra,
  };
}

/** Delivery for one priced selection of a product. */
export async function quoteDelivery(E, product, quote) {
  if (!quote?.selection || quote.error) return null;
  const { shipping } = await settingsService.get();
  const [row] = await stockRepository.bySkus([skuOfSelection(E, product.pricingSpec, product.name, quote.selection)]);
  return deliveryOf(levelOf(row), product.pricingSpec, shipping);
}
