// Which order-status changes an admin may make. Kept small and pure so the
// admin UI can mirror it (client/src/utils/orderRules.js).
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
export const ADMIN_CANCELLABLE = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED"];
// the customer may cancel before we start making it
export const CUSTOMER_CANCELLABLE = ["PENDING", "CONFIRMED"];
export const adminCanCancel = (order) => ADMIN_CANCELLABLE.includes(order.status);
export const customerCanCancel = (order) => CUSTOMER_CANCELLABLE.includes(order.status);
