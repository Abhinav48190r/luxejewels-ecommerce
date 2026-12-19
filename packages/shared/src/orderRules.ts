// Which order-status changes staff may make. One table for the API (enforces it) and the admin UI
// (offers only these buttons).
// - Fulfilment moves forward. Early steps may be skipped, but an order is DELIVERED only after SHIPPED.
// - SHIPPED needs a courier and a tracking (AWB) number.
// - An online order must be paid before it can be fulfilled; cash on delivery can be fulfilled unpaid.
// - CANCELLED / REFUNDED are reached only through the cancel and refund actions.
export type OrderState = "PENDING" | "CONFIRMED" | "PROCESSING" | "PACKED" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "REFUNDED";

export const TRANSITIONS: Record<OrderState, readonly OrderState[]> = {
  PENDING: ["CONFIRMED", "PROCESSING", "PACKED", "SHIPPED"],
  CONFIRMED: ["PROCESSING", "PACKED", "SHIPPED"],
  PROCESSING: ["PACKED", "SHIPPED"],
  PACKED: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

export const CLOSED: readonly OrderState[] = ["DELIVERED", "CANCELLED", "REFUNDED"];
/** staff may cancel until the parcel leaves */
export const ADMIN_CANCELLABLE: readonly OrderState[] = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED"];
/** the customer may cancel before we start making it */
export const CUSTOMER_CANCELLABLE: readonly OrderState[] = ["PENDING", "CONFIRMED"];

interface OrderLike { status: string; paymentMethod?: string | null; paymentStatus?: string | null }

export const canFulfil = (o: OrderLike) => o.paymentMethod === "COD" || o.paymentStatus === "PAID";
export const nextStatuses = (o: OrderLike): readonly OrderState[] => (canFulfil(o) ? (TRANSITIONS[o.status as OrderState] ?? []) : []);
export const adminCanCancel = (o: OrderLike) => ADMIN_CANCELLABLE.includes(o.status as OrderState);
export const customerCanCancel = (o: OrderLike) => CUSTOMER_CANCELLABLE.includes(o.status as OrderState);

/** The tax invoice is issued when the parcel is packed (or shipped, if packing was skipped). */
export const INVOICE_AT: readonly OrderState[] = ["PACKED", "SHIPPED", "DELIVERED"];
