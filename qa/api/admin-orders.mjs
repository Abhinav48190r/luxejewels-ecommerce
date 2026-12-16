// Batch E (admin) checks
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
const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;

// --- make an unpaid online order and a paid one
const studs = (await call("GET", "/products?search=Studs")).j.data[0];
const sd = (await call("GET", `/products/${studs.slug}`)).j.data;
const aid = (await call("GET", "/auth/addresses", null, TC)).j.data[0].id;
const mkOrder = async () => {
  await call("DELETE", "/cart", null, TC);
  await call("POST", "/cart/add", { productId: sd.id, quantity: 1, selection: sd.pricing.quote.selection }, TC);
  return (await call("POST", "/orders", { shippingAddressId: aid, paymentMethod: "RAZORPAY" }, TC)).j.data;
};
const unpaid = await mkOrder();
let r = await call("PUT", `/admin/orders/${unpaid.id}/status`, { status: "CONFIRMED" }, TA);
ok("Unpaid online order can't be confirmed", r.s === 400, r.j.message);
r = await call("PUT", `/admin/orders/${unpaid.id}/status`, { paymentStatus: "PAID" }, TA);
ok("Online order can't be marked paid by hand", r.s === 400, r.j.message);

const paid = await mkOrder();
const p = (await call("POST", "/payments/create", { orderId: paid.id }, TC)).j.data;
const sig = crypto.createHmac("sha256", secret).update(p.razorpayOrderId + "|pay_batchE1").digest("hex");
await call("POST", "/payments/verify", { orderId: paid.id, razorpay_order_id: p.razorpayOrderId, razorpay_payment_id: "pay_batchE1", razorpay_signature: sig }, TC);
r = await call("PUT", `/admin/orders/${paid.id}/status`, { status: "PENDING" }, TA);
ok("Paid CONFIRMED order can't go back to PENDING", r.s === 400, r.j.message);
r = await call("PUT", `/admin/orders/${paid.id}/status`, { status: "PROCESSING" }, TA);
ok("CONFIRMED → PROCESSING allowed", r.s === 200, r.j.message);
r = await call("PUT", `/admin/orders/${paid.id}/status`, { status: "SHIPPED" }, TA);
ok("SHIPPED without tracking rejected", r.s === 400, r.j.message);
r = await call("PUT", `/admin/orders/${paid.id}/status`, { status: "SHIPPED", trackingNumber: "BD123456789IN", trackingCompany: "BlueDart", estimatedDays: 4 }, TA);
ok("SHIPPED with tracking allowed", r.s === 200, r.j.message);
const od = (await call("GET", `/admin/orders/${paid.id}`, null, TA)).j.data;
ok("Tracking saved on order + shipping info", od.trackingNumber === "BD123456789IN" && od.shippingInfo?.trackingCompany === "BlueDart" && !!od.estimatedDelivery, `${od.trackingNumber} / ${od.shippingInfo?.trackingCompany} / eta ${od.estimatedDelivery?.slice(0, 10)}`);
r = await call("POST", `/admin/orders/${paid.id}/cancel`, null, TA);
ok("Shipped order can't be cancelled", r.s === 400, r.j.message);
r = await call("PUT", `/admin/orders/${paid.id}/status`, { status: "DELIVERED" }, TA);
ok("SHIPPED → DELIVERED allowed", r.s === 200);
r = await call("PUT", `/admin/orders/${paid.id}/status`, { status: "PROCESSING" }, TA);
ok("Delivered order is closed", r.s === 400, r.j.message);
r = await call("POST", `/admin/orders/${unpaid.id}/cancel`, null, TA);
ok("Admin can cancel the unpaid order", r.s === 200);

// --- lists
const s1 = await call("GET", `/admin/orders?search=${paid.orderNumber}`, null, TA);
ok("Order search hits the server", s1.j.data?.length === 1 && s1.j.data[0].id === paid.id);
const s2 = await call("GET", "/admin/orders?status=CONFIRMED,PROCESSING,PACKED&limit=5", null, TA);
ok("Status list filter works", s2.s === 200 && s2.j.data.every((o) => ["CONFIRMED", "PROCESSING", "PACKED"].includes(o.status)), `${s2.j.meta?.total} to fulfil`);
const s3 = await call("GET", "/admin/orders?search=BD123456789IN", null, TA);
ok("Search by tracking number", s3.j.data?.[0]?.id === paid.id);

const pubInactive = await call("GET", "/products?isActive=false&limit=50");
ok("Public products ignore ?isActive=false", pubInactive.j.data.every((x) => x.isActive !== false), `${pubInactive.j.data.length} returned`);
const pubKits = await call("GET", "/kits?isActive=all&limit=50");
ok("Public kits ignore ?isActive=all", pubKits.j.data.every((x) => x.isActive !== false));
const adminKits = await call("GET", "/admin/kits?isActive=all&limit=50", null, TA);
ok("Admin kits list works, with partsCount", adminKits.s === 200 && adminKits.j.data.some((k) => k.partsCount > 0), `${adminKits.j.data?.length} sets, parts: ${adminKits.j.data?.map((k) => k.partsCount).join(",")}`);
ok("Customer can't use admin kits list", (await call("GET", "/admin/kits", null, TC)).s === 403);
const ap = await call("GET", "/admin/products?isActive=all&limit=5", null, TA);
ok("Admin products carry variantCount", ap.j.data?.every((x) => typeof x.variantCount === "number"), ap.j.data?.map((x) => x.variantCount).join(","));

const rv = await call("GET", "/admin/reviews?page=1&limit=2", null, TA);
ok("Reviews meta has global stats", rv.j.meta?.stats && rv.j.meta.stats.total >= rv.j.data.length, JSON.stringify(rv.j.meta?.stats));
const inv = await call("GET", "/admin/inventory?limit=3", null, TA);
ok("Inventory meta has global stats", inv.j.meta?.stats?.all >= 0, JSON.stringify(inv.j.meta?.stats));
ok("Inventory rows show metal/purity", inv.j.data?.[0]?.variant && "metalPurity" in inv.j.data[0].variant);
const badStock = await call("PUT", `/admin/inventory/${inv.j.data[0].id}`, { stockQuantity: "abc" }, TA);
ok("Inventory rejects non-number stock", badStock.s === 400, badStock.j.message);
const cu = await call("GET", "/admin/customers?filter=buyers&limit=3", null, TA);
ok("Customers filter + stats on server", cu.j.meta?.stats && cu.j.data.every((c) => c._count.orders > 0), JSON.stringify(cu.j.meta?.stats));
const dash = await call("GET", "/admin/dashboard?range=30d", null, TA);
ok("Dashboard loads (low stock from Inventory)", dash.s === 200 && Array.isArray(dash.j.data.lowStockProducts), `${dash.j.data?.lowStockProducts?.length} low`);

const cBad = await call("POST", "/admin/coupons", { code: "BADPCT", discountType: "PERCENTAGE", discountValue: 150, startDate: "2026-12-01", expiryDate: "2027-01-01", usageLimit: 10 }, TA);
ok("Coupon >100% rejected", cBad.s === 400, cBad.j.message);
const cDate = await call("POST", "/admin/coupons", { code: "BADDATE", discountType: "FIXED", discountValue: 100, startDate: "2026-12-10", expiryDate: "2026-12-01", usageLimit: 10 }, TA);
ok("Coupon expiry before start rejected", cDate.s === 400, cDate.j.message);
