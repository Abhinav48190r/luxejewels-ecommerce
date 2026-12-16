// Quick checkout checks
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
const studs = (await call("GET", "/products?search=Studs")).j.data[0];
const sd = (await call("GET", `/products/${studs.slug}`)).j.data;
const kits = (await call("GET", "/kits?limit=1")).j.data;
const kd = (await call("GET", `/kits/${kits[0].slug}`)).j.data;

// guest bag priced by the server without login
const sel = sd.pricing.quote.selection;
let r = await call("POST", "/cart/guest-quote", { items: [
  { key: "a", productId: sd.id, quantity: 2, selection: sel },
  { key: "b", kitId: kd.id, quantity: 1, selection: kd.pricing.quote.selection },
] });
ok("Guest bag priced without login", r.s === 200 && r.j.data.items.length === 2 && r.j.data.items.every((i) => i.available), `total ₹${r.j.data?.totals?.finalTotal}, ${r.j.data?.itemCount} pcs`);
const signed = await (async () => { await call("DELETE", "/cart", null, TC); await call("POST", "/cart/add", { productId: sd.id, quantity: 2, selection: sel }, TC); await call("POST", "/cart/add", { kitId: kd.id, quantity: 1, selection: kd.pricing.quote.selection }, TC); return (await call("GET", "/cart", null, TC)).j.data; })();
ok("Guest total = signed-in cart total for the same bag", Math.abs(signed.totals.finalTotal - r.j.data.totals.finalTotal) < 0.01, `${signed.totals.finalTotal} vs ${r.j.data.totals.finalTotal}`);
ok("Guest lines keep the client key", r.j.data.items.map((i) => i.id).join() === "a,b");
r = await call("POST", "/cart/guest-quote", { items: [{ key: "x", productId: sd.id, quantity: 1, selection: { ...sel, sz: "99" } }] });
ok("Made-up option is marked unavailable", r.s === 200 && r.j.data.items[0]?.available === false && r.j.data.unavailableCount === 1);
r = await call("POST", "/cart/guest-quote", { items: [{ key: "q", productId: sd.id, quantity: 500, selection: sel }] });
ok("Guest quantity capped at 10", r.j.data.items[0]?.quantity === 10);
r = await call("POST", "/cart/guest-quote", { items: "nope" });
ok("Bad payload rejected", r.s === 400);
r = await call("POST", "/cart/guest-quote", { items: [{ key: "c", productId: sd.id, quantity: 1, selection: sel }], couponCode: "ANY" });
ok("No coupon discount for guests", r.j.data.totals.discount === 0);
ok("Cart routes other than guest-quote still need login", (await call("GET", "/cart")).s === 401);

// wishlist: products and sets, remove by product/set id, move to bag with options
await call("DELETE", `/wishlist/${sd.id}`, null, TC); await call("DELETE", `/wishlist/${kd.id}`, null, TC);
r = await call("POST", "/wishlist/add", { kitId: kd.id }, TC);
ok("Set saved to wishlist", [200, 201].includes(r.s), r.j.message);
r = await call("POST", "/wishlist/add", { kitId: kd.id }, TC);
ok("Saving twice is fine", [200, 201].includes(r.s));
r = await call("POST", "/wishlist/add", { productId: sd.id }, TC);
const wl = (await call("GET", "/wishlist", null, TC)).j.data;
ok("Wishlist lists the set and the product", wl.some((w) => w.kit?.id === kd.id) && wl.some((w) => w.product?.id === sd.id), wl.map((w) => w.type).join(","));
r = await call("DELETE", `/wishlist/${sd.id}`, null, TC);
ok("Remove by product id (what the card sends)", r.s === 200);
await call("DELETE", "/cart", null, TC);
r = await call("POST", `/wishlist/${kd.id}/move-to-cart`, null, TC);
const cartAfter = (await call("GET", "/cart", null, TC)).j.data;
ok("Move set to bag works", [200, 201].includes(r.s) && cartAfter.items.some((i) => i.kitId === kd.id), r.j.message);
await call("DELETE", "/cart", null, TC);
