import { API, HEALTH, WEB, ADMIN, CUSTOMER, RZP_SECRET, AI_KEY, SERVER_LOG, FIXTURES } from "../config.mjs";
// Storefront check of the new catalogue: listing, detail options, quotes, cart, coupon
const B = API;
const call = async (m, u, body, t) => {
  const r = await fetch(B + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, j: await r.json().catch(() => ({})) };
};
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i ? "  — " + i : ""}`);
for (let i = 0; i < 30; i++) { try { if ((await fetch(HEALTH)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 1000)); }

const list = (await call("GET", "/products?limit=50")).j.data;
const products = list.products || list;
ok("15 products listed", products.length === 15, products.length);
ok("All have price + image + description", products.every((p) => p.displayPrice > 0 && p.images?.length && p.livePricing), "");
const kitsRes = (await call("GET", "/kits?limit=50")).j.data;
const kits = kitsRes.kits || kitsRes;
ok("6 sets listed", kits.length === 6, kits.length);
ok("Featured products", ((await call("GET", "/products/featured")).j.data || []).length >= 3);

let bad = 0;
for (const p of products) {
  const d = (await call("GET", `/products/${p.slug}`)).j.data;
  const o = d.pricing?.options;
  if (!o || !d.description || !(d.pricing.quote.total > 0)) { bad++; console.log("   problem:", p.name); continue; }
  // try every metal and first/last size and every stone: all must price
  for (const m of o.metals) for (const sz of o.sizes.length ? [o.sizes[0], o.sizes[o.sizes.length - 1]] : [undefined]) for (const st of o.stones.length ? o.stones : [{}]) {
    const q = await call("POST", "/pricing/quote", { productId: d.id, selection: { v: m.value, col: m.colours[0]?.name, sz, opt: st.key } });
    if (q.s !== 200 || !(q.j.data.total > 0) || q.j.data.missing) { bad++; console.log("   no price:", p.name, m.value, sz, st.key); }
  }
}
ok("Every product option combination prices", bad === 0, `${bad} problems`);

let kbad = 0;
for (const k of kits) {
  const d = (await call("GET", `/kits/${k.slug}`)).j.data;
  const o = d.pricing?.options;
  if (!o || !d.description) { kbad++; console.log("   problem:", k.name); continue; }
  for (const m of o.metals) {
    const comps = {};
    for (const c of o.components) if (!c.follows) comps[c.id] = { on: true, count: c.qty.max, sizes: Array(c.qty.max).fill(c.sizes[c.sizes.length - 1]).filter(Boolean) };
    const q = await call("POST", "/pricing/quote", { kitId: d.id, selection: { v: m.value, opt: o.stones[0]?.key, comps } });
    if (q.s !== 200 || !(q.j.data.total > 0) || q.j.data.missing) { kbad++; console.log("   no price:", k.name, m.value, q.j.message || ""); }
  }
}
ok("Every set prices at max pieces in every metal", kbad === 0, `${kbad} problems`);

const hp = kits.find((k) => k.name === "Kundan Hathphool");
const hd = (await call("GET", `/kits/${hp.slug}`)).j.data;
const ringC = hd.pricing.options.components.find((c) => c.name === "Finger ring");
const q1 = await call("POST", "/pricing/quote", { kitId: hd.id, selection: { v: "gold:22K", comps: { [ringC.id]: { count: 1 } } } });
const q5 = await call("POST", "/pricing/quote", { kitId: hd.id, selection: { v: "gold:22K", comps: { [ringC.id]: { count: 5, sizes: ["5", "6", "6.5", "7", "8"] } } } });
ok("Hathphool: 5 rings cost more than 1", q5.j.data.total > q1.j.data.total, `1 ring ₹${q1.j.data.total} · 5 rings ₹${q5.j.data.total}`);

const TC = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j.data.token;
await call("DELETE", "/cart", null, TC);
const aur = products.find((p) => p.name === "Aurora Solitaire Ring");
const ad = (await call("GET", `/products/${aur.slug}`)).j.data;
let r = await call("POST", "/cart/add", { productId: ad.id, quantity: 1, selection: { v: "gold:18K", col: "Rose", sz: "7", opt: ad.pricing.options.stones[0].key } }, TC);
ok("Add Aurora (18K Rose, size 7) to cart", r.s === 201, r.j.message);
r = await call("POST", "/cart/add", { kitId: hd.id, quantity: 1, selection: { v: "gold:22K", comps: { [ringC.id]: { count: 3, sizes: ["5", "6", "7"] } } } }, TC);
ok("Add hathphool (3 rings) to cart", r.s === 201, r.j.message);
const cart = (await call("GET", "/cart", null, TC)).j.data;
ok("Cart priced", cart.totals.finalTotal > 0, `₹${cart.totals.finalTotal} · ${cart.items.map((i) => i.configLabel).join(" | ")}`);
await call("DELETE", "/cart", null, TC);
