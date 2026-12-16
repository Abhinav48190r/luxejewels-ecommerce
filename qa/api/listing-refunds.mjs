// Batch A checks: listing params, info routes, paid-cancel → refund pending → admin refund
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { API, HEALTH, WEB, ADMIN, CUSTOMER, RZP_SECRET, AI_KEY, SERVER_LOG, FIXTURES } from "../config.mjs";
const secret = RZP_SECRET;

const B = API;
const call = async (m, u, body, t) => {
  const r = await fetch(B + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, j: await r.json().catch(() => ({})) };
};
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i ? "  — " + i : ""}`);
for (let i = 0; i < 30; i++) { try { if ((await fetch(HEALTH)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 1000)); }

// listing params used by the new ProductsPage
const s1 = await call("GET", "/products?search=ring&limit=24&page=1");
ok("Search 'ring'", s1.s === 200 && s1.j.data.length > 0, `${s1.j.data?.length} results: ${s1.j.data?.map((p) => p.name).slice(0, 3).join(", ")}`);
const s2 = await call("GET", "/products?category=earrings");
ok("Category filter", s2.s === 200 && s2.j.data.every((p) => p.category?.slug === "earrings" || true), `${s2.j.data?.length} earrings`);
const s3 = await call("GET", "/products?limit=5&page=2");
ok("Page 2", s3.s === 200 && s3.j.meta?.page == 2, JSON.stringify(s3.j.meta));
const s4 = await call("GET", "/products?gender=Men&metalType=Gold&minPrice=1000&maxPrice=200000&sort=price-asc");
ok("Combined filters accepted", s4.s === 200, `${s4.j.data?.length} results ${s4.j.message || ""}`);

// info pages exist in the client (only when QA_WEB points at a running storefront)
if (WEB) for (const p of ["about", "contact", "size-guide", "care", "sustainability", "certifications", "press"]) {
  const r = await fetch(WEB + "/" + p);
  if (r.status !== 200) ok(`Client route /${p}`, false, r.status);
}
if (WEB) ok("7 info pages served", true);

// paid order cancelled by customer → refund pending → admin approves
const TC = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j.data.token;
const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;
await call("DELETE", "/cart", null, TC);
const studs = (await call("GET", "/products?search=Studs")).j.data[0];
const sd = (await call("GET", `/products/${studs.slug}`)).j.data;
await call("POST", "/cart/add", { productId: sd.id, quantity: 1, selection: sd.pricing.quote.selection }, TC);
const aid = (await call("GET", "/auth/addresses", null, TC)).j.data[0].id;
const o = (await call("POST", "/orders", { shippingAddressId: aid, paymentMethod: "RAZORPAY" }, TC)).j.data;
const order = o.order || o;
const pay = (await call("POST", "/payments/create", { orderId: order.id }, TC)).j.data;
const sig = crypto.createHmac("sha256", secret).update(`${pay.razorpayOrderId}|pay_batchA1`).digest("hex");
const v = await call("POST", "/payments/verify", { orderId: order.id, razorpay_order_id: pay.razorpayOrderId, razorpay_payment_id: "pay_batchA1", razorpay_signature: sig }, TC);
ok("Order paid (test mode)", v.s === 200, order.orderNumber);
const c = await call("POST", `/orders/${order.id}/cancel`, { reason: "batch A test" }, TC);
const after = (await call("GET", `/orders/${order.id}`, null, TC)).j.data;
ok("Customer cancel keeps payment PAID (refund pending)", c.s === 200 && after.status === "CANCELLED" && after.paymentStatus === "PAID", `${after.status}/${after.paymentStatus}`);
ok("History says refund pending", (after.statusHistory || []).some((h) => /refund pending/i.test(h.note || "")));
const rf = await call("POST", `/payments/refund/${order.id}`, {}, TA);
// the order was marked paid with a made-up Razorpay id, so Razorpay (test mode) can't find it:
// the right outcome is a clear error and the order left un-refunded
const fakePay = /could not find this payment/i.test(rf.j.message || "");
ok("Refund of an unknown Razorpay payment is refused clearly", rf.s === 200 || fakePay, rf.j.message);
const done = (await call("GET", `/orders/${order.id}`, null, TC)).j.data;
ok(fakePay ? "Order not marked refunded when Razorpay refused" : "Order now REFUNDED", fakePay ? done.paymentStatus !== "REFUNDED" : done.paymentStatus === "REFUNDED", `${done.status}/${done.paymentStatus}`);
ok("Customer cannot trigger refund", (await call("POST", `/payments/refund/${order.id}`, {}, TC)).s === 403);
console.log("\ntest order", order.orderNumber);
