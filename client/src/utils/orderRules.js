// Which order-status changes an admin may make. Kept small and pure so the
// admin UI can mirror it (server/src/services/orderRules.js — keep both in sync).
//
// - Fulfilment only moves forward: PENDING → CONFIRMED → PROCESSING → PACKED → SHIPPED → DELIVERED
//   (skipping ahead is fine, going back is not).
// - An online order must be paid before it can be fulfilled; cash-on-delivery can be.
// - CANCELLED / REFUNDED are reached only through the cancel and refund actions.
export const FLOW = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED"];
export const CLOSED = ["DELIVERED", "CANCELLED", "REFUNDED"];

export const canFulfil = (order) => order.paymentMethod === "COD" || order.paymentStatus === "PAID";

export function nextStatuses(order) {
  if (CLOSED.includes(order.status)) return [];
  if (!canFulfil(order)) return [];
  const i = FLOW.indexOf(order.status);
  return FLOW.slice(i + 1);
}

// the admin may cancel until the parcel leaves
export const adminCanCancel = (order) => ["PENDING", "CONFIRMED", "PROCESSING", "PACKED"].includes(order.status);
// the customer may cancel before we start making it
export const customerCanCancel = (order) => ["PENDING", "CONFIRMED"].includes(order.status);
