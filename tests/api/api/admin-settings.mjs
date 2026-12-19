// Batch F checks
import { API, ADMIN, CUSTOMER } from "../config.mjs";

const B = API;
const call = async (m, u, body, t) => {
  const r = await fetch(B + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, j: await r.json().catch(() => ({})) };
};
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i ? "  — " + i : ""}`);
const TC = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j.data.token;
const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;

const pub = await call("GET", "/settings");
ok("Public settings endpoint", pub.s === 200 && pub.j.data.shipping.freeShippingThreshold > 0, JSON.stringify(pub.j.data.shipping));
ok("Customer can't read admin settings", (await call("GET", "/admin/settings", null, TC)).s === 403);
const orig = (await call("GET", "/admin/settings", null, TA)).j.data;

let r = await call("PUT", "/admin/settings/shipping", { freeShippingThreshold: -5, standardFee: 99, deliveryDaysMin: 3, deliveryDaysMax: 5 }, TA);
ok("Negative free-shipping limit rejected", r.s === 400, r.j.message);
r = await call("PUT", "/admin/settings/shipping", { freeShippingThreshold: 5000, standardFee: 99, deliveryDaysMin: 6, deliveryDaysMax: 2 }, TA);
ok("Delivery min > max rejected", r.s === 400, r.j.message);
r = await call("PUT", "/admin/settings/payment", { razorpayEnabled: false, codEnabled: false }, TA);
ok("Both payment methods off rejected", r.s === 400, r.j.message);
r = await call("PUT", "/admin/settings/store", { storeName: "LuxeJewels", email: "not-an-email" }, TA);
ok("Bad store email rejected", r.s === 400, r.j.message);

// shipping fee flows into the cart: make the free-shipping limit huge and the fee 250
await call("DELETE", "/cart", null, TC);
const studs = (await call("GET", "/products?search=Studs")).j.data[0];
const sd = (await call("GET", `/products/${studs.slug}`)).j.data;
await call("POST", "/cart/add", { productId: sd.id, quantity: 1, selection: sd.pricing.quote.selection }, TC);
r = await call("PUT", "/admin/settings/shipping", { freeShippingThreshold: 9999999, standardFee: 250, deliveryDaysMin: 2, deliveryDaysMax: 9 }, TA);
ok("Shipping settings saved", r.s === 200);
let cart = (await call("GET", "/cart", null, TC)).j.data;
ok("Cart uses the new shipping fee", cart.totals.shippingFee === 250 && cart.totals.freeShippingAbove === 9999999, `fee ${cart.totals.shippingFee}, free above ${cart.totals.freeShippingAbove}`);

// COD switched off → COD order refused; online order gets the 9-day ETA
r = await call("PUT", "/admin/settings/payment", { razorpayEnabled: true, codEnabled: false, codMaxOrder: 50000 }, TA);
ok("Payment settings saved", r.s === 200);
const aid = (await call("GET", "/auth/addresses", null, TC)).j.data[0].id;
r = await call("POST", "/orders", { shippingAddressId: aid, paymentMethod: "COD" }, TC);
ok("COD order refused when COD is off", r.s === 400, r.j.message);
r = await call("POST", "/orders", { shippingAddressId: aid, paymentMethod: "RAZORPAY" }, TC);
const days = r.j.data?.estimatedDelivery ? Math.round((new Date(r.j.data.estimatedDelivery) - Date.now()) / 86400000) : null;
ok("New order gets the delivery estimate from settings", r.s === 201 && days === 9, `${days} days, fee ₹${r.j.data?.shippingFee}`);
const newOrder = r.j.data;

// feature flags (Admin → Settings → Modules)
ok("Modules start switched off", pub.j.data.features && Object.values(pub.j.data.features).every((v) => v === false), JSON.stringify(pub.j.data.features));
r = await call("PUT", "/admin/settings/features", { teleport: true }, TA);
ok("Unknown module rejected", r.s === 400, r.j.message);
ok("Customer can't switch modules", (await call("PUT", "/admin/settings/features", { returns: true }, TC)).s === 403);
r = await call("PUT", "/admin/settings/features", { returns: true }, TA);
ok("Module switched on", r.s === 200 && r.j.data.features.returns === true && r.j.data.features.bespoke === false);
ok("Storefront sees the module", (await call("GET", "/settings")).j.data.features.returns === true);

// restore the original settings
for (const sec of ["shipping", "payment", "store", "features"]) await call("PUT", `/admin/settings/${sec}`, orig[sec], TA);
ok("Settings restored", (await call("GET", "/settings")).j.data.shipping.standardFee === orig.shipping.standardFee);
ok("Modules restored", (await call("GET", "/settings")).j.data.features.returns === orig.features.returns);
if (newOrder?.id) await call("POST", `/admin/orders/${newOrder.id}/cancel`, null, TA);

// activity log
await new Promise((res) => setTimeout(res, 800));
const act = await call("GET", "/admin/activity?limit=10", null, TA);
ok("Activity log has entries", act.s === 200 && act.j.data.length > 0, act.j.data.slice(0, 4).map((a) => a.summary).join(" | "));
ok("Settings changes were logged", act.j.data.some((a) => a.type === "settings"));
ok("Order cancel was logged", act.j.data.some((a) => a.type === "order" && /Cancelled order/.test(a.summary)));
const f = await call("GET", "/admin/activity?type=settings&limit=50", null, TA);
ok("Activity filter by type", f.j.data.every((a) => a.type === "settings"));
ok("Customer can't read the activity log", (await call("GET", "/admin/activity", null, TC)).s === 403);
