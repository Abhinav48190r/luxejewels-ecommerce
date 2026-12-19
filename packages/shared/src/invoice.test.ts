import { test } from "node:test";
import assert from "node:assert/strict";
import { amountInWords, buildInvoice, financialYear, invoiceNumber } from "./invoice.ts";
import { nextStatuses, TRANSITIONS } from "./orderRules.ts";

test("financial year turns over at midnight in India on 1 April", () => {
  assert.equal(financialYear(new Date("2027-03-31T18:29:59Z")), "26-27");
  assert.equal(financialYear(new Date("2027-03-31T18:30:00Z")), "27-28");
  assert.equal(financialYear(new Date("2100-01-01T00:00:00Z")), "99-00");
});

test("invoice number fits Rule 46 (16 characters)", () => {
  assert.equal(invoiceNumber("26-27", 123), "LJ/26-27/000123");
  assert.ok(invoiceNumber("26-27", 9999999).length <= 16);
});

test("amount in words", () => {
  assert.equal(amountInWords(0), "Zero Rupees Only");
  assert.equal(amountInWords(331990), "Three Lakh Thirty One Thousand Nine Hundred Ninety Rupees Only");
  assert.equal(amountInWords(12400.5), "Twelve Thousand Four Hundred Rupees and Fifty Paise Only");
  assert.equal(amountInWords(1.999), "Two Rupees Only");
});

const order = {
  orderNumber: "ORD-1", createdAt: "2026-12-19T00:00:00Z", couponCode: null, discount: 0, taxableValue: 100, tax: 3, shippingFee: 99, total: 203, paymentMethod: "COD",
  shippingAddress: JSON.stringify({ fullName: "A", addressLine1: "1 Rd", city: "Pune", state: "Maharashtra", postalCode: "411001", phone: "9", userId: "secret" }), billingAddress: null,
  orderItems: [1, 1, 1].map(() => ({ productName: "Ring", quantity: 1, total: 34.33 })),
};
test("lines add up, tax splits by state, round-off closes the total, no internal ids", () => {
  const d = buildInvoice(order, { storeName: "LJ", gstin: "G", state: "maharashtra" });
  assert.equal(Math.round(d.lines.reduce((a, l) => a + l.taxable, 0) * 100), 10000);
  assert.deepEqual([d.gst.cgst, d.gst.sgst, d.gst.igst], [1.5, 1.5, 0]);
  assert.equal(d.roundOff, 1);
  assert.equal(d.billTo.name, "A");
  assert.ok(!JSON.stringify(d).includes("secret"));
  assert.equal(buildInvoice(order, { state: "Goa" }).gst.igst, 3);
});

test("delivered only after shipped; nothing moves back or out of a closed state", () => {
  for (const [from, to] of Object.entries(TRANSITIONS)) if (from !== "SHIPPED") assert.ok(!to.includes("DELIVERED"), from);
  assert.deepEqual(nextStatuses({ status: "PENDING", paymentMethod: "RAZORPAY", paymentStatus: "PENDING" }), []);
  assert.deepEqual(nextStatuses({ status: "SHIPPED", paymentMethod: "COD" }), ["DELIVERED"]);
  assert.deepEqual(nextStatuses({ status: "CANCELLED", paymentMethod: "COD" }), []);
});
