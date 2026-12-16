import { API, HEALTH, WEB, ADMIN, CUSTOMER, RZP_SECRET, AI_KEY, SERVER_LOG, FIXTURES } from "../config.mjs";
// Feature D (gift mode) API checks. Creates one COD gift order for the demo customer, then cancels it.
const B = API;
let pass = 0, fail = 0;
const ok = (name, cond, info = "") => { cond ? pass++ : fail++; console.log(cond ? "PASS" : "FAIL", name, info ? "— " + info : ""); };
const call = async (m, u, body, t) => {
  const r = await fetch(B + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch {}
  return { s: r.status, j };
};
const T = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j.data.token;
const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;
await call("DELETE", "/cart", null, T);
const prods = (await call("GET", "/products?limit=20")).j.data;
const p = prods.find((x) => x.slug === "sparkle-nose-pin") || prods[0];
const pd = (await call("GET", `/products/${p.slug}`)).j.data;
const add = await call("POST", "/cart/add", { productId: pd.id, quantity: 1, selection: pd.pricing?.quote?.selection }, T);
ok("item added", add.s < 300, add.j.message);
let addrs = (await call("GET", "/auth/addresses", null, T)).j.data || [];
if (!addrs.length) { await call("POST", "/auth/addresses", { fullName: "Demo Customer", phone: "9876543210", addressLine1: "1 Demo Street", city: "Mumbai", state: "Maharashtra", postalCode: "400001", country: "India", isDefault: true }, T); addrs = (await call("GET", "/auth/addresses", null, T)).j.data; }
const addrId = addrs[0].id;

const tooLong = await call("POST", "/orders", { shippingAddressId: addrId, paymentMethod: "COD", gift: { wrap: true, message: "x".repeat(260) } }, T);
ok("260-char gift message rejected", tooLong.s === 400, tooLong.j.message);

const msg = "Happy anniversary! <script>alert(1)</script>With love";
const o = await call("POST", "/orders", { shippingAddressId: addrId, paymentMethod: "COD", gift: { wrap: true, message: msg, hidePrices: true } }, T);
ok("gift order created", o.s === 201 || o.s === 200, o.j.message);
const order = o.j.data?.order || o.j.data;
const mine = (await call("GET", `/orders/${order.id}`, null, T)).j.data;
ok("customer sees gift fields", mine.isGift && mine.giftWrap && mine.giftHidePrices, JSON.stringify({ isGift: mine.isGift, wrap: mine.giftWrap, hide: mine.giftHidePrices }));
ok("script stripped from message", mine.giftMessage && !/<script/i.test(mine.giftMessage), JSON.stringify(mine.giftMessage));
const adm = (await call("GET", `/admin/orders/${order.id}`, null, TA)).j.data;
ok("admin sees gift message", adm?.giftMessage === mine.giftMessage);
const list = (await call("GET", "/admin/orders?limit=5", null, TA)).j.data;
const rows = Array.isArray(list) ? list : list?.orders || [];
ok("admin list carries isGift", rows.some((r) => r.id === order.id && r.isGift));

// normal order without gift
await call("POST", "/cart/add", { productId: pd.id, quantity: 1, selection: pd.pricing?.quote?.selection }, T);
const o2 = await call("POST", "/orders", { shippingAddressId: addrId, paymentMethod: "COD" }, T);
const order2 = o2.j.data?.order || o2.j.data;
ok("normal order is not a gift", order2 && order2.isGift === false);

for (const id of [order.id, order2?.id].filter(Boolean)) await call("POST", `/orders/${id}/cancel`, { reason: "QA feature test" }, T);
console.log(`\n${pass} passed, ${fail} failed`);
