// Batch C checks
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
const TC = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j.data.token;

// address validation (India)
const good = { fullName: "Batch C QA", phone: "+91 98765 43210", addressLine1: "12 MG Road", city: "Pune", state: "Maharashtra", postalCode: "411001", country: "India" };
const badPin = await call("POST", "/auth/addresses", { ...good, postalCode: "4110" }, TC);
ok("5-digit PIN rejected", badPin.s === 400, badPin.j.errors?.[0]?.message || badPin.j.message);
const badPh = await call("POST", "/auth/addresses", { ...good, phone: "12345" }, TC);
ok("Bad mobile rejected", badPh.s === 400, badPh.j.errors?.[0]?.message || badPh.j.message);
const before = (await call("GET", "/auth/addresses", null, TC)).j.data;
const add = await call("POST", "/auth/addresses", good, TC);
ok("Valid address saved", [200, 201].includes(add.s), add.j.message);
const after = (await call("GET", "/auth/addresses", null, TC)).j.data;
ok("New address did not steal default", before.length === 0 || after.find((a) => a.id === add.j.data?.id)?.isDefault === false);
if (add.j.data?.id) await call("DELETE", `/auth/addresses/${add.j.data.id}`, null, TC);

// pay later: order created, payment window closed, paid later from the order page
await call("DELETE", "/cart", null, TC);
const studs = (await call("GET", "/products?search=Studs")).j.data[0];
const sd = (await call("GET", `/products/${studs.slug}`)).j.data;
await call("POST", "/cart/add", { productId: sd.id, quantity: 1, selection: sd.pricing.quote.selection }, TC);
const cartBefore = (await call("GET", "/cart", null, TC)).j.data;
ok("Cart lines carry server breakdown", (cartBefore.items[0]?.priceBreakdown?.lines || []).length > 0, cartBefore.items[0]?.priceBreakdown?.lines?.map((l) => l.label).join(", "));
const aid = (await call("GET", "/auth/addresses", null, TC)).j.data[0].id;
const o = (await call("POST", "/orders", { shippingAddressId: aid, paymentMethod: "RAZORPAY" }, TC)).j.data;
ok("Order created", !!o?.id, o?.orderNumber);
const cartAfter = (await call("GET", "/cart", null, TC)).j.data;
ok("Bag emptied after order", cartAfter.items.length === 0);
const p1 = await call("POST", "/payments/create", { orderId: o.id }, TC);
const p2 = await call("POST", "/payments/create", { orderId: o.id }, TC);   // retry after closing the window
ok("Payment can be restarted on the same order", p1.s === 201 && p2.s === 201 && p1.j.data.razorpayOrderId !== p2.j.data.razorpayOrderId);
const sig = crypto.createHmac("sha256", secret).update(p2.j.data.razorpayOrderId + "|pay_batchC1").digest("hex");
const v = await call("POST", "/payments/verify", { orderId: o.id, razorpay_order_id: p2.j.data.razorpayOrderId, razorpay_payment_id: "pay_batchC1", razorpay_signature: sig }, TC);
ok("Retried payment verifies", v.s === 200, v.j.message);
const od = (await call("GET", `/orders/${o.id}`, null, TC)).j.data;
ok("Order now paid + confirmed", od.paymentStatus === "PAID" && od.status === "CONFIRMED", `${od.status}/${od.paymentStatus}`);

// orders list thumbnails
const list = (await call("GET", "/orders/my-orders?page=1&limit=50", null, TC)).j.data;
const withImg = list.flatMap((x) => x.orderItems).filter((i) => i.product?.images?.[0]?.url || i.kit?.images?.[0]?.url).length;
ok("My orders include thumbnails", withImg > 0, `${withImg} items with an image`);
const cnt = (await call("GET", `/orders/${o.id}`, null, TC)).j.data;
ok("Only one order created for this checkout", list.filter((x) => x.createdAt >= o.createdAt).length === 1);
