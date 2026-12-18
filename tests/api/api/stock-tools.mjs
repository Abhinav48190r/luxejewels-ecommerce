import { API, ADMIN, CUSTOMER } from "../config.mjs";
// Feature J (stock export/import + low-stock alerts) API checks. Restores stock at the end.
const B = API;
let pass = 0, fail = 0;
const ok = (n, c, i = "") => { c ? pass++ : fail++; console.log(c ? "PASS" : "FAIL", n, i ? "— " + i : ""); };
const call = async (m, u, body, t, raw) => {
  const r = await fetch(B + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (raw) return { s: r.status, text: await r.text(), h: r.headers };
  let j = {}; try { j = await r.json(); } catch {}
  return { s: r.status, j };
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;
const T = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j.data.token;

const csv = await call("GET", "/admin/inventory/export", null, TA, true);
const lines = csv.text.replace(/^\uFEFF/, "").split("\r\n");
ok("CSV export", csv.s === 200 && lines[0] === "sku,product,metal,purity,colour,size,stock,lowStockThreshold,sold" && lines.length > 100, `${lines.length - 1} rows`);
const xlsx = await call("GET", "/admin/inventory/export?format=xlsx", null, TA, true);
ok("Excel export", xlsx.s === 200 && /spreadsheetml/.test(xlsx.h.get("content-type")));
ok("customer can't export", (await call("GET", "/admin/inventory/export", null, T)).s === 403);
ok("customer can't import", (await call("POST", "/admin/inventory/import", { csv: "sku,stock\nX,1" }, T)).s === 403);

// remember the nose pin's stock to restore later
const SKU = "NP-SPAR-18K-YEL";
const rowOf = (text) => text.replace(/^\uFEFF/, "").split("\r\n").find((l) => l.startsWith(SKU + ","));
const orig = rowOf(csv.text).split(",");
const origStock = orig[6], origThr = orig[7];

const messy = `sku,product,stock,lowStockThreshold\n${SKU},"Sparkle Nose Pin, 18K",6,5\nNOPE-123,Ghost,4,\nRG-CLAS-22K-YEL-7,x,-3,\n${SKU},dup,1,1\n,empty sku,2,2\n`;
const prev = await call("POST", "/admin/inventory/import", { csv: messy }, TA);
const d = prev.j.data;
ok("preview finds 1 change", prev.s === 200 && d.changes.length === 1 && d.changes[0].to.stock === 6 && !d.applied, JSON.stringify(d?.changes?.[0]?.to));
ok("preview lists 4 problem lines", d.errors.length === 4, d.errors.map((e) => `L${e.line}:${e.message}`).join(" | "));
const blocked = await call("POST", "/admin/inventory/import?apply=1", { csv: messy }, TA);
ok("apply refused while problems remain", blocked.s === 400, blocked.j.message);
ok("nothing changed after refused apply", rowOf((await call("GET", "/admin/inventory/export", null, TA, true)).text).split(",")[6] === origStock);

const clean = `sku,stock,lowStockThreshold\n${SKU},6,5\n`;
const applied = await call("POST", "/admin/inventory/import?apply=1", { csv: clean }, TA);
ok("clean file applied", applied.s === 200 && applied.j.data.applied && applied.j.data.changes.length === 1, applied.j.message);
// the activity entry is written just after the response, so give it a moment
let act = [];
for (let i = 0; i < 6 && !act.some((a) => /Imported stock from a CSV/.test(a.summary)); i++) {
  await sleep(500);
  act = (await call("GET", "/admin/activity?limit=5", null, TA)).j.data || [];
}
ok("import recorded in activity log", act.some((a) => /Imported stock from a CSV/.test(a.summary)));

// order 1 → stock 5 = alert level → one low-stock mail
const pd = (await call("GET", "/products/sparkle-nose-pin")).j.data;
await call("DELETE", "/cart", null, T);
await call("POST", "/cart/add", { productId: pd.id, quantity: 1, selection: pd.pricing?.quote?.selection }, T);
const cart = (await call("GET", "/cart", null, T)).j.data;
const variant = cart.items?.[0]?.variantId;
const addr = ((await call("GET", "/auth/addresses", null, T)).j.data || [])[0];
const before = Date.now();
const o = await call("POST", "/orders", { shippingAddressId: addr.id, paymentMethod: "COD" }, T);
const order = o.j.data?.order || o.j.data;
ok("order placed", !!order?.id && !!variant, `variant ${variant ? "yes" : "none"}`);
await sleep(5000);
const low = (await call("GET", "/admin/inventory?filter=low&limit=50", null, TA)).j;
ok("item now in the low-stock list", low.data.some((r) => r.variant.sku === SKU) && low.meta.stats.low >= 1, `low ${low.meta.stats.low}`);
// the mail goes out after the order responds and the SMTP hop can be slow, so poll for it
let mails = [];
for (let i = 0; i < 20 && !mails.length; i++) {
  mails = ((await call("GET", "/admin/emails?kind=low-stock&limit=5", null, TA)).j.data || []).filter((m) => new Date(m.createdAt).getTime() >= before - 2000);
  if (!mails.length) await sleep(500);
}
await sleep(1500); // a second mail, if one were wrongly sent, would show up by now
mails = ((await call("GET", "/admin/emails?kind=low-stock&limit=5", null, TA)).j.data || []).filter((m) => new Date(m.createdAt).getTime() >= before - 2000);
ok("low-stock email sent once", mails.length === 1, mails[0]?.subject);

// cleanup: cancel + restore original stock
await call("POST", `/orders/${order.id}/cancel`, { reason: "QA stock test" }, T);
await call("POST", "/admin/inventory/import?apply=1", { csv: `sku,stock,lowStockThreshold\n${SKU},${origStock},${origThr}\n` }, TA);
ok("stock restored", rowOf((await call("GET", "/admin/inventory/export", null, TA, true)).text).split(",")[6] === origStock, origStock);
console.log(`\n${pass} passed, ${fail} failed`);
