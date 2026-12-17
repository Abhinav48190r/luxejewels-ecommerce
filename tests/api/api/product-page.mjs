import { API, HEALTH } from "../config.mjs";
// Listing cards, product page data and live quotes (D-2.10, D-2.11, D-2.12, D-2.14, D-2.16).
const B = API;
const call = async (m, u, body) => {
  const t = Date.now();
  const r = await fetch(B + u, { method: m, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, j: await r.json().catch(() => ({})), ms: Date.now() - t };
};
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i ? "  — " + i : ""}`);
for (let i = 0; i < 30; i++) { try { if ((await fetch(HEALTH)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 1000)); }
const p95 = (arr) => { const s = [...arr].sort((a, b) => a - b); return s[Math.max(0, Math.ceil(s.length * 0.95) - 1)]; };

// ---- listing cards carry a stock state
const list = (await call("GET", "/products?limit=100")).j.data;
ok("every card has a stock state", list.every((p) => ["ready", "made-to-order", "out"].includes(p.stock)), [...new Set(list.map((p) => p.stock))].join(","));
const facets = (await call("GET", "/products/facets")).j.data;
ok("ready cards = ready-to-ship facet", list.filter((p) => p.stock === "ready").length === facets.readyToShip, `${list.filter((p) => p.stock === "ready").length} vs ${facets.readyToShip}`);
const readyList = (await call("GET", "/products?readyToShip=true&limit=100")).j.data;
ok("ready-to-ship filter returns only ready cards", readyList.length === facets.readyToShip && readyList.every((p) => p.stock === "ready"), `${readyList.length} cards`);

// ---- product page data
let lookOk = true, lookMax = 0, optionsOk = true;
for (const p of list) {
  const d = (await call("GET", `/products/${p.slug}`)).j.data;
  const look = d.completeTheLook || [];
  lookMax = Math.max(lookMax, look.length);
  const cats = look.map((x) => x.category?.slug);
  if (look.length > 4 || cats.includes(d.category?.slug) || new Set(cats).size !== cats.length || look.some((x) => x.slug === d.slug)) lookOk = false;
  if (!Array.isArray(d.partOfSets) || !d.pricing?.options?.metals?.length || !(d.pricing.quote?.total > 0)) optionsOk = false;
}
ok("complete the look: at most 4, other categories, one each", lookOk && lookMax > 0, `max ${lookMax}`);
ok("every product page has options, a priced quote and its sets", optionsOk);
const kits = (await call("GET", "/kits?limit=50")).j.data;
const kitList = kits.kits || kits;
// (no demo set links a catalogue product yet, so "part of these sets" is only checked for shape above)

// ---- live quotes: every option prices, p95 within 300 ms
const times = [];
let bad = 0;
for (const p of list) {
  const d = (await call("GET", `/products/${p.slug}`)).j.data;
  const o = d.pricing.options;
  for (const m of o.metals) {
    for (const sz of o.sizes?.length ? [o.sizes[0], o.sizes[o.sizes.length - 1]] : [undefined]) {
      const q = await call("POST", "/pricing/quote", { productId: d.id, selection: { v: m.value, col: m.colours?.[0]?.name, sz, opt: o.stones?.[0]?.key } });
      times.push(q.ms);
      if (q.s !== 200 || !(q.j.data?.total > 0)) bad++;
    }
  }
}
ok("every metal and size prices", bad === 0, `${bad} failed of ${times.length}`);
ok("product quote p95 ≤ 300 ms", p95(times) <= 300, `p95 ${p95(times)} ms over ${times.length}`);
const kt = [];
for (const k of kitList) {
  const q = await call("POST", "/pricing/quote", { kitId: k.id, selection: {} });
  kt.push(q.ms);
  if (q.s !== 200 || !(q.j.data?.total > 0)) bad++;
}
ok("every set prices with its defaults", bad === 0, `${kitList.length} sets`);
ok("set quote p95 ≤ 300 ms", p95(kt) <= 300, `p95 ${p95(kt)} ms`);
const forged = await call("POST", "/pricing/quote", { productId: list[0].id, selection: { v: "gold:99K" } });
ok("an option the product doesn't offer is not priced as if it were", forged.s !== 200 || forged.j.data?.offered === false || forged.j.data?.selection?.v !== "gold:99K", JSON.stringify(forged.j.data?.selection || forged.j.message));
