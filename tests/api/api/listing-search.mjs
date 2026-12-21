import { API, HEALTH } from "../config.mjs";
// Storefront listing API (D-2.05, D-2.08): search rules, spec filters with facet counts,
// cursor paging for every sort, and search speed.
const B = API;
const get = async (p) => { const t = Date.now(); const r = await fetch(B + p); return { s: r.status, j: await r.json(), ms: Date.now() - t }; };
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i ? "  — " + i : ""}`);
const names = (r) => (r.j.data || []).map((p) => p.name);
for (let i = 0; i < 30; i++) { try { if ((await fetch(HEALTH)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 1000)); }

// search words
const s1 = await get("/products?search=rings%20for%20wedding&limit=10");
ok("multi-word search needs every word", !names(s1).some((n) => /Jhumka/.test(n)), names(s1).join(", "));
const s2 = await get("/products?search=braclet");
ok("typo finds the bracelet", names(s2).includes("Classic Tennis Bracelet"));
const s3 = await get("/products?search=the");
ok("stopword alone matches nothing", s3.j.meta.total === 0);
const sku = (await get("/products?limit=1")).j.data[0];
const detail = (await get(`/products/${sku.slug}`)).j.data;
const s4 = await get(`/products?search=${encodeURIComponent(detail.variants[0].sku)}`);
ok("full SKU finds its product", names(s4)[0] === detail.name, names(s4).join(", "));
const s5 = await get("/products?search=solitaire&sort=price-desc");
const p5 = s5.j.data.map((p) => p.displayPrice);
ok("search with a sort keeps that sort", p5.every((v, i) => i === 0 || p5[i - 1] >= v), p5.join(","));

// facets
const f = (await get("/products/facets")).j.data;
ok("facets list stones with counts", Array.isArray(f.stones) && f.stones.length > 0 && f.stones.every((x) => x.value && x.label && x.count > 0), JSON.stringify(f.stones));
ok("facets list occasions with counts", Array.isArray(f.occasions) && f.occasions.length > 0, JSON.stringify(f.occasions));
// the Master Panel's catalogue lists decide the order (these are the default lists)
const inOrder = (options, list) => { const at = options.map((x) => list.indexOf(x.value)).map((i) => (i < 0 ? list.length : i)); return at.length > 0 && at.every((v, i) => i === 0 || at[i - 1] <= v); };
ok("occasions follow the Master Panel order", inOrder(f.occasions, ["Engagement", "Wedding", "Anniversary", "Birthday", "Daily wear", "Party", "Festive"]), f.occasions.map((o) => o.value).join(", "));
ok("genders follow the Master Panel order", inOrder(f.genders, ["Women", "Men", "Unisex", "Kids"]), f.genders.map((g) => g.value).join(", "));
ok("facets count ready to ship", typeof f.readyToShip === "number", String(f.readyToShip));
for (const st of f.stones) {
  const r = await get(`/products?stone=${st.value}&limit=100`);
  ok(`stone=${st.value} count matches the facet`, r.j.meta.total === st.count, `${r.j.meta.total} vs ${st.count}`);
}
for (const o of f.occasions.slice(0, 3)) {
  const r = await get(`/products?occasion=${encodeURIComponent(o.value)}&limit=100`);
  ok(`occasion=${o.value} count matches the facet`, r.j.meta.total === o.count, `${r.j.meta.total} vs ${o.count}`);
}
const rts = await get("/products?readyToShip=true&limit=100");
ok("readyToShip count matches the facet", rts.j.meta.total === f.readyToShip, `${rts.j.meta.total} vs ${f.readyToShip}`);
const two = await get(`/products?stone=${f.stones.map((s) => s.value).slice(0, 2).join(",")}&limit=100`);
ok("two stones match either", two.j.meta.total >= Math.max(...f.stones.slice(0, 2).map((s) => s.count)));

// cursor paging: walking pages of 4 gives the same list as one big page, for every sort
for (const sort of ["", "oldest", "price-asc", "price-desc", "name-asc", "name-desc", "popularity", "rating"]) {
  const all = (await get(`/products?limit=100${sort ? "&sort=" + sort : ""}`)).j.data.map((p) => p.id);
  const walked = [];
  let cursor = null, guard = 0;
  do {
    const r = await get(`/products?limit=4${sort ? "&sort=" + sort : ""}${cursor ? "&cursor=" + cursor : ""}`);
    walked.push(...r.j.data.map((p) => p.id));
    cursor = r.j.meta.nextCursor;
  } while (cursor && ++guard < 50);
  ok(`cursor walk = full list (sort ${sort || "default"})`, JSON.stringify(walked) === JSON.stringify(all), `${walked.length}/${all.length}`);
}
const sAll = (await get("/products?search=ring&limit=100")).j.data.map((p) => p.id);
const sw = []; let c = null;
do { const r = await get(`/products?search=ring&limit=2${c ? "&cursor=" + c : ""}`); sw.push(...r.j.data.map((p) => p.id)); c = r.j.meta.nextCursor; } while (c);
ok("cursor walk over search results", JSON.stringify(sw) === JSON.stringify(sAll), `${sw.length}/${sAll.length}`);
const bad = await get("/products?cursor=nope000000000000000000000");
ok("unknown cursor gives an empty page", bad.s === 200 && bad.j.data.length === 0 && bad.j.meta.nextCursor === null);
const pg2 = await get("/products?limit=4&page=2");
ok("numbered pages still work", pg2.j.data.length === 4 && pg2.j.meta.page === 2);

// speed: 20 searches, p95
const times = [];
for (const q of ["ring", "gold", "diamond", "pendant", "earrings", "bracelet", "silver", "wedding", "solitaire", "halo", "braclet", "pendnt", "chain", "kada", "jhumka", "band", "emerald", "studs", "anklet", "mangalsutra"]) times.push((await get(`/products?search=${q}&limit=5&nocache=${Date.now()}`)).ms);
times.sort((a, b) => a - b);
ok("search p95 under 300 ms", times[Math.floor(times.length * 0.95) - 1] < 300, `p95=${times[Math.floor(times.length * 0.95) - 1]}ms max=${times.at(-1)}ms`);
