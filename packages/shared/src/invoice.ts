// The GST tax invoice as data: built once when it is issued, stored, and shown as stored afterwards,
// so later changes to the store's GSTIN, address or settings never alter an issued invoice.
import { JEWELLERY_GST_PCT, JEWELLERY_HSN, splitGst, type GstSplit } from "./tax.ts";

const r2 = (v: unknown) => Math.round((Number(v) || 0) * 100) / 100;

/** Indian financial year (April to March) of a moment, by the date in India: "26-27". */
export function financialYear(at: Date): string {
  const ist = new Date(at.getTime() + 5.5 * 3600 * 1000);
  const start = ist.getUTCMonth() >= 3 ? ist.getUTCFullYear() : ist.getUTCFullYear() - 1;
  return `${String(start % 100).padStart(2, "0")}-${String((start + 1) % 100).padStart(2, "0")}`;
}

/** "LJ/26-27/000123". CGST Rule 46: consecutive within the year, at most 16 characters, only letters, digits, - and /. */
export const invoiceNumber = (fy: string, seq: number) => `LJ/${fy}/${String(seq).padStart(6, "0")}`;

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const two = (n: number) => (n < 20 ? ONES[n]! : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ""}`);
const three = (n: number) => [n >= 100 ? `${ONES[Math.floor(n / 100)]} Hundred` : "", n % 100 ? two(n % 100) : ""].filter(Boolean).join(" ");

/** "Twelve Thousand Four Hundred Rupees and Fifty Paise Only" */
export function amountInWords(amount: number): string {
  const all = Math.round(amount * 100);
  let r = Math.floor(all / 100);
  const paise = all % 100;
  const parts: string[] = [];
  for (const [div, name] of [[10000000, "Crore"], [100000, "Lakh"], [1000, "Thousand"]] as const) {
    if (r >= div) { parts.push(`${three(Math.floor(r / div))} ${name}`); r %= div; }
  }
  if (r) parts.push(three(r));
  return `${parts.join(" ") || "Zero"} Rupees${paise ? ` and ${two(paise)} Paise` : ""} Only`;
}

export interface Party { name: string; line1: string; line2: string; city: string; state: string; pin: string; phone: string }
export interface InvoiceLine { name: string; options: string; hsn: string; quantity: number; taxable: number; total: number }
export interface InvoiceDoc {
  orderNumber: string;
  orderDate: string;
  seller: { name: string; address: string; phone: string; email: string; gstin: string; state: string };
  billTo: Party;
  shipTo: Party;
  placeOfSupply: string;
  lines: InvoiceLine[];
  couponCode: string | null;
  discount: number;
  taxable: number;
  gst: GstSplit;
  shipping: number;
  roundOff: number;
  total: number;
  inWords: string;
  paymentMethod: string;
}

type Loose = Record<string, unknown>;
const text = (v: unknown) => String(v ?? "").trim();
const obj = (v: unknown): Loose => {
  if (typeof v === "string") { try { return obj(JSON.parse(v)); } catch { return {}; } }
  return v && typeof v === "object" ? (v as Loose) : {};
};
const party = (v: unknown): Party => {
  const a = obj(v);
  return { name: text(a.fullName), line1: text(a.addressLine1), line2: text(a.addressLine2), city: text(a.city), state: text(a.state), pin: text(a.postalCode), phone: text(a.phone) };
};

export interface InvoiceOrder {
  orderNumber: string;
  createdAt: Date | string;
  shippingAddress: unknown;
  billingAddress: unknown;
  couponCode?: string | null;
  discount: unknown;
  taxableValue: unknown;
  tax: unknown;
  shippingFee: unknown;
  total: unknown;
  paymentMethod?: string | null;
  orderItems: { parentItemId?: string | null; productName: string | null; itemType?: string; quantity: number; total: unknown; variantSku?: string | null; priceBreakdown?: unknown; kitSnapshot?: unknown }[];
}

export function buildInvoice(order: InvoiceOrder, store: Loose): InvoiceDoc {
  const shipTo = party(order.shippingAddress);
  const bill = party(order.billingAddress);
  const taxable = r2(order.taxableValue);
  // the order's taxable value is shared over the lines by their amounts; the last line takes the rest,
  // so the lines always add up exactly
  const items = order.orderItems.filter((it) => !it.parentItemId); // parts of a set are priced in the set's own line
  const sum = items.reduce((a, it) => a + r2(it.total), 0) || 1;
  let given = 0;
  const lines = items.map((it, i) => {
    const share = i === items.length - 1 ? r2(taxable - given) : r2((taxable * r2(it.total)) / sum);
    given = r2(given + share);
    const options = text(obj(obj(it.priceBreakdown).snapshot).configLabel) || text(obj(it.kitSnapshot).configLabel) || text(it.variantSku);
    return { name: `${text(it.productName)}${it.itemType === "KIT_PARENT" ? " (set)" : ""}`, options, hsn: JEWELLERY_HSN, quantity: it.quantity, taxable: share, total: r2(it.total) };
  });
  const total = r2(order.total);
  return {
    orderNumber: order.orderNumber,
    orderDate: new Date(order.createdAt).toISOString(),
    seller: { name: text(store.storeName), address: text(store.address), phone: text(store.phone), email: text(store.email), gstin: text(store.gstin), state: text(store.state) },
    billTo: bill.name ? bill : shipTo,
    shipTo,
    placeOfSupply: shipTo.state,
    lines,
    couponCode: order.couponCode ?? null,
    discount: r2(order.discount),
    taxable,
    gst: splitGst(r2(order.tax), shipTo.state, store.state, JEWELLERY_GST_PCT),
    shipping: r2(order.shippingFee),
    roundOff: r2(total - taxable - r2(order.tax) - r2(order.shippingFee)),
    total,
    inWords: amountInWords(total),
    paymentMethod: text(order.paymentMethod),
  };
}
