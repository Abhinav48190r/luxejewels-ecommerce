import { API, HEALTH, ADMIN, CUSTOMER } from "../config.mjs";
// M3 batch 1: stock can't be oversold, made-to-order keeps its marker, cancel gives stock and
// coupon uses back exactly once, coupon limits hold under concurrent orders, reason codes,
// refund and payment-mark guards, order number format.
const call = async (m, u, body, t, raw = false) => {
  const r = await fetch(API + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (raw) return { s: r.status, text: await r.text() };
  return { s: r.status, j: await r.json().catch(() => ({})) };
};
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i ? "  — " + i : ""}`);
for (let i = 0; i < 30; i++) { try { if ((await fetch(HEALTH)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 1000)); }

const stamp = Date.now();
let r;
const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;
const T1 = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j.data.token;
const email2 = `safety.${stamp}@example.com`;
await call("POST", "/auth/register", { name: "Safety Second", email: email2, password: "Safety12345!" });
const T2 = (await call("POST", "/auth/login", { email: email2, password: "Safety12345!" })).j.data?.token;
ok("second customer signed in", !!T2);

const ADDR = { fullName: "Safety QA", phone: "+91 98765 43210", addressLine1: "12 MG Road", city: "Pune", state: "Maharashtra", postalCode: "411001", country: "India" };
const addressOf = async (t) => {
  const list = (await call("GET", "/auth/addresses", null, t)).j.data || [];
  if (list.length) return list[0].id;
  return (await call("POST", "/auth/addresses", ADDR, t)).j.data.id;
};
const A1 = await addressOf(T1);
const A2 = await addressOf(T2);

const exportCsv = async () => (await call("GET", "/admin/inventory/export", null, TA, true)).text;
const stockOf = async (sku) => {
  const row = (await exportCsv()).split("\n").find((l) => l.startsWith(sku + ","));
  const cols = row ? row.split(",") : [];
  return { stock: Number(cols.at(-3)), sold: Number(cols.at(-1)) };
};
const setStock = async (sku, n) => call("POST", "/admin/inventory/import?apply=1", { csv: `sku,stock\n${sku},${n}` }, TA);
const fillBag = async (t, product, qty = 1) => {
  await call("DELETE", "/cart", null, t);
  const d = (await call("GET", `/products/${product.slug}`)).j.data;
  await call("POST", "/cart/add", { productId: d.id, quantity: qty, selection: d.pricing.quote.selection }, t);
  return (await call("GET", "/cart", null, t)).j.data.items[0];
};

// ---- a piece with real stock: two customers race for the last one
// any piece; its default variant gets a real stock of 1 below
const ready = (await call("GET", "/products?sort=price-asc&limit=5")).j.data;
const item1 = await fillBag(T1, ready[0]);
const sku = item1?.variant?.sku;
ok("found a variant to stock", !!sku, sku);
const original = await stockOf(sku);
await setStock(sku, 1);
await fillBag(T2, ready[0]);
const [o1, o2] = await Promise.all([
  call("POST", "/orders", { shippingAddressId: A1, paymentMethod: "COD" }, T1),
  call("POST", "/orders", { shippingAddressId: A2, paymentMethod: "COD" }, T2),
]);
const won = [o1, o2].filter((r) => r.s === 201 || r.s === 200);
const lost = [o1, o2].find((r) => !(r.s === 201 || r.s === 200));
ok("only one of two orders gets the last piece", won.length === 1, `${o1.s} / ${o2.s}`);
ok("the other is told it's out of stock", lost?.s === 409 && lost.j.code === "OUT_OF_STOCK", lost?.j.message);
ok("stock is 0, never below", (await stockOf(sku)).stock === 0);
ok("a refused order leaves the bag as it was", (await call("GET", "/cart", null, lost === o1 ? T1 : T2)).j.data.items.length === 1);
const wonOrder = won[0].j.data;
ok("order number is ORD-date-6 characters", /^ORD-\d{8}-[A-HJ-NP-Z2-9]{6}$/.test(wonOrder.orderNumber), wonOrder.orderNumber);
const wonToken = won[0] === o1 ? T1 : T2;

// ---- cancel twice at once: stock comes back once
const [c1, c2] = await Promise.all([
  call("POST", `/orders/${wonOrder.id}/cancel`, null, wonToken),
  call("POST", `/orders/${wonOrder.id}/cancel`, null, wonToken),
]);
ok("one cancel succeeds, the other is refused", [c1.s, c2.s].filter((s) => s === 200).length === 1, `${c1.s} / ${c2.s}`);
ok("stock given back exactly once", (await stockOf(sku)).stock === 1);
r = await call("PUT", `/admin/orders/${wonOrder.id}/status`, { paymentStatus: "PAID" }, TA);
ok("a cancelled COD order can't be marked paid", r.s === 400, r.j.message);
r = await call("POST", `/payments/refund/${wonOrder.id}`, {}, TA);
ok("no refund without a paid online payment", r.s === 400 || r.s === 404, r.j.message);
await setStock(sku, original.stock);

// ---- made-to-order keeps its stock marker
// the cheapest, so it stays under the cash-on-delivery limit
const mto = (await call("GET", "/products?sort=price-asc&limit=40")).j.data.find((p) => p.stock === "made-to-order");
const mItem = await fillBag(T1, mto);
const mSku = mItem.variant?.sku;
const mBefore = await stockOf(mSku);
r = await call("POST", "/orders", { shippingAddressId: A1, paymentMethod: "COD" }, T1);
const mOrder = r.j.data;
const mAfter = await stockOf(mSku);
ok("made-to-order sale keeps the stock marker", r.s === 201 && mAfter.stock === mBefore.stock && mAfter.sold === mBefore.sold + 1, r.s === 201 ? `${mBefore.stock}→${mAfter.stock}, sold ${mBefore.sold}→${mAfter.sold}` : r.j.message);
const still = (await call("GET", `/products?limit=40`)).j.data.find((p) => p.id === mto.id);
ok("and the piece still shows made to order, not ready to ship", still?.stock === "made-to-order", still?.stock);
r = await call("POST", `/orders/${mOrder.id}/cancel`, null, T1);
const mBack = await stockOf(mSku);
ok("cancel gives the sale back without touching the marker", r.s === 200 && mBack.stock === mBefore.stock && mBack.sold === mBefore.sold, `${mBack.stock}, sold ${mBack.sold}`);

// ---- coupon with one use left, two customers at once
const mk = async (body) => (await call("POST", "/admin/coupons", { discountType: "PERCENTAGE", discountValue: 5, startDate: new Date(Date.now() - 86400000).toISOString(), expiryDate: new Date(Date.now() + 7 * 86400000).toISOString(), isActive: true, ...body }, TA)).j.data;
const once = await mk({ code: `ONE${stamp % 100000}`, usageLimit: 1 });
ok("coupon created", !!once?.id, once?.code);
await fillBag(T1, mto);
await fillBag(T2, mto);
const [u1, u2] = await Promise.all([
  call("POST", "/orders", { shippingAddressId: A1, paymentMethod: "COD", couponCode: once.code }, T1),
  call("POST", "/orders", { shippingAddressId: A2, paymentMethod: "COD", couponCode: once.code }, T2),
]);
const usedOk = [u1, u2].filter((x) => x.s === 201);
const usedNo = [u1, u2].find((x) => x.s !== 201);
ok("a one-use coupon is used once even when two orders race", usedOk.length === 1, `${u1.s} / ${u2.s}`);
ok("the other gets COUPON_USED_UP", usedNo?.j.code === "COUPON_USED_UP", usedNo?.j.message);
const couponAfter = (await call("GET", "/admin/coupons", null, TA)).j.data.find((c) => c.id === once.id);
ok("usedCount is 1", couponAfter?.usedCount === 1, String(couponAfter?.usedCount));
const usedOrder = usedOk[0]?.j.data;
r = await call("POST", `/orders/${usedOrder.id}/cancel`, null, usedOk[0] === u1 ? T1 : T2);
const couponBack = (await call("GET", "/admin/coupons", null, TA)).j.data.find((c) => c.id === once.id);
ok("cancelling gives the coupon use back", r.s === 200 && couponBack?.usedCount === 0, String(couponBack?.usedCount));

// ---- one use per customer
const welcome = await mk({ code: `WEL${stamp % 100000}`, usageLimit: 100, perUserLimit: 1 });
ok("per-customer limit saved", welcome?.perUserLimit === 1);
await fillBag(T1, mto);
r = await call("POST", "/orders", { shippingAddressId: A1, paymentMethod: "COD", couponCode: welcome.code }, T1);
const welOrder = r.j.data;
ok("first use allowed", r.s === 201);
await fillBag(T1, mto);
r = await call("POST", "/coupons/validate", { code: welcome.code }, T1);
ok("second use by the same customer refused with COUPON_PER_USER", r.s === 400 && r.j.code === "COUPON_PER_USER", r.j.message);
r = await call("POST", "/coupons/validate", { code: welcome.code }, T2);
ok("another customer can still use it", r.s === 200 || (await call("GET", "/cart", null, T2)).j.data.items.length === 0, String(r.s));
await call("POST", `/orders/${welOrder.id}/cancel`, null, T1);
r = await call("POST", "/coupons/validate", { code: welcome.code }, T1);
ok("after cancelling, the customer can use it again", r.s === 200, r.j.message);

// ---- reason codes
const expired = await mk({ code: `OLD${stamp % 100000}`, usageLimit: 10, startDate: new Date(Date.now() - 9 * 86400000).toISOString(), expiryDate: new Date(Date.now() - 86400000).toISOString() });
r = await call("POST", "/coupons/validate", { code: expired.code }, T1);
ok("expired coupon → COUPON_EXPIRED", r.j.code === "COUPON_EXPIRED", r.j.message);
const big = await mk({ code: `BIG${stamp % 100000}`, usageLimit: 10, minimumOrderAmount: 99999999 });
r = await call("POST", "/coupons/validate", { code: big.code }, T1);
ok("minimum order → COUPON_MIN_ORDER with the amount to add", r.j.code === "COUPON_MIN_ORDER" && /add ₹/.test(r.j.message), r.j.message);
r = await call("POST", "/coupons/validate", { code: "NOPE-NOT-REAL" }, T1);
ok("unknown code → COUPON_INVALID", r.j.code === "COUPON_INVALID");

// ---- refund guard and page size
await fillBag(T1, mto);
const live = (await call("POST", "/orders", { shippingAddressId: A1, paymentMethod: "COD" }, T1)).j.data;
r = await call("POST", `/payments/refund/${live.id}`, {}, TA);
ok("an order that isn't cancelled can't be refunded", r.s === 400 && /Cancel the order first/.test(r.j.message), r.j.message);
await call("POST", `/orders/${live.id}/cancel`, null, T1);
r = await call("GET", "/orders/my-orders?limit=100000", null, T1);
ok("my orders page size is capped", r.s === 200 && r.j.data.length <= 50 && (r.j.meta?.limit ?? 50) <= 50, String(r.j.meta?.limit));

// tidy up
await call("DELETE", "/cart", null, T1);
for (const c of [once, welcome, expired, big]) if (c?.id) await call("DELETE", `/admin/coupons/${c.id}`, null, TA);
