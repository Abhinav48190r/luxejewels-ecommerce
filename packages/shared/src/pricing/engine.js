// ============================================================
// Single pricing engine — the ONLY place prices are calculated.
// Used by: product listing/detail, live quotes, cart, orders, admin previews.
// Logic ported from the "Jewellery Admin Panel" reference design, plus sets.
//
//   const E = createEngine(master);
//   E.priceProduct(spec, sel)   -> full price for one product choice
//   E.priceSet(spec, sel)       -> full price for a configured set
// ============================================================
import { UNIT, UNIT_L, ROLE_L } from "./defaults.js";

export const num = (v) => {
  const n = parseFloat(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
export const blank = (v) => v === "" || v === null || v === undefined;
export const clone = (o) => JSON.parse(JSON.stringify(o));
const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const norm = (s) => String(s || "").trim().toLowerCase();
const normA = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const paiseOf = (v) => (Math.round((Number(v) || 0) * 100) % 100 ? 2 : 0); // paise only when there are any
const inr = (v, d = paiseOf(v)) =>
  (v < 0 ? "−" : "") + "₹" + Math.abs(Number(v) || 0).toLocaleString("en-IN", { maximumFractionDigits: d, minimumFractionDigits: d });
const fx = (v, d = 2) => (Number(v) || 0).toLocaleString("en-IN", { maximumFractionDigits: d, minimumFractionDigits: 0 });
const todayS = () => new Date().toISOString().slice(0, 10);

// ---------- spec defaults ----------
export function newProductSpec(master, catId) {
  const c = master.cats.find((x) => x.id === catId) || master.cats[0];
  const ch = master.sizes.find((x) => x.id === c.chart);
  return {
    cat: c.id, sub: "", complexity: "Standard", extra: "",
    metals: {}, wt: {}, sizes: ch ? ch.sizes.map((s) => String(s.l)) : [], baseSize: ch ? ch.base : "", overrides: {},
    stones: { has: false, groups: [], offer: {}, natural: { on: false, list: [] } },
    variants: {}, rateOv: {}, makingRule: "", makingMode: "", makingOv: "", wastOv: "", gstOv: "", lab: "", extras: [],
  };
}
export function newComponent(master, catId, name) {
  return Object.assign(newProductSpec(master, catId), {
    id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: name || (master.cats.find((x) => x.id === catId) || {}).name || "Component",
    qty: { min: 1, max: 1, def: 1 }, optional: false, defaultOn: true, follows: "", perUnitSize: true,
  });
}
export function newSetSpec() {
  return {
    metals: {}, stones: { offer: {} }, components: [], complexity: "Standard", extras: [], lab: "", gstOv: "",
    sizeLabelOverrides: {},
  };
}

// ============================================================
export function createEngine(M) {
  // ---------- lookups ----------
  const metalById = (id) => M.metals.find((x) => x.id === id);
  const purity = (mid, k) => { const m = metalById(mid); return m && m.purities.find((p) => p.k === k); };
  const catById = (id) => M.cats.find((c) => c.id === id) || M.cats[0];
  const chartById = (id) => M.sizes.find((c) => c.id === id);
  const stoneT = (id) => M.stones.types.find((t) => t.id === id);
  const shapeBy = (n) => M.stones.shapes.find((s) => s.name === n);
  const taxOf = (id) => M.tax.find((t) => t.id === id) || M.tax[0];
  const famKey = (f) => (f === "gemstone" ? "gemstone" : "diamond");
  const groupsOf = (fam) => (M.stones.groups[famKey(fam)] || []).slice().sort((a, b) => num(a.from) - num(b.from));
  function groupLabel(fam, g) {
    const L = groupsOf(fam), i = L.findIndex((x) => x.id === g.id), nx = L[i + 1];
    if (!nx) return `${fx(g.from, 2)} ct and above`;
    const hi = Math.round((num(nx.from) - 0.01) * 100) / 100;
    return num(g.from) <= 0 ? `up to ${fx(hi, 2)} ct` : `${fx(g.from, 2)}–${fx(hi, 2)} ct`;
  }
  function groupFor(fam, ctEach) {
    const x = Math.round(num(ctEach) * 1000) / 1000; let hit = null;
    for (const g of groupsOf(fam)) if (x >= num(g.from)) hit = g;
    return hit;
  }
  function qualities(t, g) {
    if (!t) return [];
    if (t.family === "gemstone") return t.grades.slice();
    if (g && g.melee) return t.parcel.slice();
    const out = []; for (const c of t.clarity) for (const co of t.colour) out.push(`${c}-${co}`);
    return out;
  }
  function ctForMm(shape, mm) { const L = M.stones.mm.filter((r) => r.shape === shape && num(r.mm) === num(mm)); return L.length ? num(L[0].ct) : null; }
  const mmOptions = (shape) => M.stones.mm.filter((r) => r.shape === shape).sort((a, b) => num(a.mm) - num(b.mm));

  // ---------- rates ----------
  const basePerG = (m) => num(m.rate) / (UNIT[m.unit] || 1);
  function pRate(mid, k) {
    const m = metalById(mid); if (!m) return null;
    const p = m.purities.find((x) => x.k === k), p0 = m.purities.find((x) => x.k === m.base) || m.purities[0];
    if (!p || !p0 || !num(m.rate)) return null;
    const R = M.rates, raw = (basePerG(m) * num(p.pct)) / (num(p0.pct) || 100);
    const sell = r2(raw * (1 + num(R.premium) / 100) * (1 + num(p.adj) / 100)); // the rate is fixed to the paisa, so weight × rate can be checked by hand
    return { sell, cost: r2(sell * (1 - num(R.costBelow) / 100)), exch: sell * (1 - num(R.exchBelow) / 100), buy: sell * (1 - num(R.buyBelow) / 100), raw, isBase: p.k === m.base };
  }
  /** Rate for one product. A selling rate typed for that purity (₹/g) wins; else a rate typed for the
   *  metal's base purity (e.g. 24K) is carried to this purity by fineness; else today's rate. */
  function rateFor(p, mid, k) {
    const all = (p && p.rateOv) || {}, R = M.rates, out = (sell, how) => ({ sell, cost: r2(sell * (1 - num(R.costBelow) / 100)), typed: true, how, isBase: false });
    const ov = all[`${mid}:${k}`];
    if (!blank(ov) && num(ov) > 0) return out(r2(num(ov)), "rate typed on this product (does not follow today's rate)");
    const m = metalById(mid), bv = m && all[`${mid}:${m.base}`];
    const pp = m && m.purities.find((x) => x.k === k), p0 = m && m.purities.find((x) => x.k === m.base);
    if (blank(bv) || !(num(bv) > 0) || !pp || !p0) return pRate(mid, k);
    const sell = r2(((num(bv) * num(pp.pct)) / (num(p0.pct) || 100)) * (1 + num(pp.adj) / 100));
    return out(sell, `${m.base} rate typed on this product ${inr(num(bv), 2)}/g × ${fx(pp.pct, 1)}/${fx(p0.pct, 1)} purity = ${inr(sell, 2)}/g (does not follow today's rate)`);
  }
  const rateIsToday = (m) => !!m.updated && String(m.updated).slice(0, 10) === todayS();
  function rateExplain(mid, k) {
    const m = metalById(mid), r = pRate(mid, k), p = purity(mid, k), p0 = purity(mid, m && m.base);
    if (!r) return "No rate";
    return `${m.name} ${m.base} ${inr(m.rate)} ${UNIT_L[m.unit]} → ${inr(basePerG(m), 2)}/g × ${fx(p.pct, 1)}/${fx(p0 ? p0.pct : 100, 1)} purity × (1 + ${fx(M.rates.premium, 2)}% premium) = ${inr(r.sell, 2)}/g`;
  }

  // ---------- making ----------
  function ruleOk(r, mid, k, catId) {
    const c = catById(catId); const ids = c ? [c.id, c.parent].filter(Boolean) : [];
    return r && r.on !== false && (!r.metals.length || r.metals.includes(mid)) && (!r.purities.length || r.purities.includes(`${mid}:${k}`)) && (!r.types.length || r.types.some((t) => ids.includes(t)));
  }
  function ruleFor(catId, mid, k) {
    const c = catById(catId), R = M.making.rules;
    if (c && c.rule) { const r = R.find((x) => x.id === c.rule); if (r && r.on !== false) return { r, why: `set on ${c.name}`, tied: [] }; }
    const L = R.filter((r) => ruleOk(r, mid, k, catId));
    const sc = (r) => (r.purities.length ? 1000 : 0) + (r.types.length ? 500 : 0) + (r.metals.length ? 1 : 0);
    L.sort((a, b) => sc(b) - sc(a) || num(b.tie) - num(a.tie));
    // rules that match just as well; only their order in the list decided it
    const tied = L.slice(1).filter((r) => sc(r) === sc(L[0]) && num(r.tie) === num(L[0].tie));
    return L[0] ? { r: L[0], why: L.length > 1 ? `most specific of ${L.length} matching rules` : "only matching rule", tied } : { r: null, why: "no rule matches", tied };
  }
  function slabRate(r, w) {
    const L = (r.slabs || []).slice().sort((a, b) => num(a.upto) - num(b.upto));
    for (const s of L) if (w <= num(s.upto)) return num(s.rate);
    return L.length ? num(L[L.length - 1].rate) : 0;
  }
  function makingOf(r, w, metalV) {
    if (!r) return { v: 0, how: "no making rule" };
    let v = 0, how = "";
    if (r.method === "slab") { const rt = slabRate(r, w); v = rt * w; how = `${fx(w, 3)} g × ${inr(rt)}/g (weight slab)`; }
    else if (r.method === "perG") { v = num(r.perG) * w; how = `${fx(w, 3)} g × ${inr(r.perG)}/g`; }
    else if (r.method === "pct") { v = (metalV * num(r.pct)) / 100; how = `${fx(r.pct, 2)}% of metal value`; }
    else { v = num(r.flat); how = "flat per piece"; }
    if (v < num(r.min)) { how += ` → minimum ${inr(r.min)}`; v = num(r.min); }
    return { v, how };
  }

  // ---------- stones ----------
  const sellOf = (row, t) => num(row.cost) * (1 + (blank(row.mk) ? num(t.markup) : num(row.mk)) / 100);
  const findRow = (stId, shape, q, gId) => M.stones.rows.find((r) => r.st === stId && r.shape === shape && r.q === q && r.g === gId);
  function stoneRate(stId, shape, q, gId) {
    const t = stoneT(stId); if (!t) return null;
    const own = findRow(stId, shape, q, gId);
    if (own && num(own.cost)) return { cost: num(own.cost), sell: sellOf(own, t), how: `rate list: ${shape}` };
    if (shape !== "Round") {
      const b = findRow(stId, "Round", q, gId), sh = shapeBy(shape);
      if (b && num(b.cost) && sh) { const k = num(sh.pct) / 100; return { cost: num(b.cost) * k, sell: sellOf(b, t) * k, how: `Round rate × ${fx(sh.pct, 0)}% for ${shape}` }; }
    }
    return null;
  }

  // ---------- price helpers ----------
  function roundP(v) {
    const r = M.settings.rounding;
    if (r === "99") return Math.ceil((v + 1) / 100) * 100 - 1;
    if (r === "exact") return r2(v);
    const n = num(r) || 1; return Math.round(v / n) * n;
  }
  const wastageWeb = (c) => (c && c.wastageWeb && c.wastageWeb !== "default" ? c.wastageWeb : M.settings.wastageWeb);
  const floorPctOfCat = (c) => (!blank(c.floor) ? num(c.floor) : num(M.settings.marginFloor));

  // ---------- product model ----------
  const catSizes = (p) => { const ch = chartById(catById(p.cat).chart); return ch ? ch.sizes.map((s) => String(s.l)) : []; };
  const sizeLabelOf = (c) => c.sizeLabel || (chartById(c.chart) || {}).name || "Size";
  function selPurities(p) {
    const out = [];
    for (const mid in p.metals || {}) { const s = p.metals[mid]; if (s && s.on && metalById(mid)) for (const k of s.purities || []) if (purity(mid, k)) out.push(mid + ":" + k); }
    return out;
  }
  function physVariants(p) {
    const out = [], all = catSizes(p);
    const sizes = all.length && (p.sizes || []).length ? all.filter((s) => p.sizes.includes(s)) : ["—"];
    for (const mid in p.metals || {}) {
      const sel = p.metals[mid]; if (!sel || !sel.on || !metalById(mid)) continue;
      for (const k of sel.purities || []) for (const col of sel.colours || []) for (const sz of sizes) {
        const key = `${mid}:${k}|${col}|${sz}`, v = (p.variants || {})[key] || {};
        const pieces = Array.isArray(v.pieces) ? v.pieces : [];
        out.push({ key, mid, k, col, sz, off: !!v.off, stock: v.stock || "mto", pieces, inStock: pieces.filter((x) => x.status === "in").length });
      }
    }
    return out;
  }
  const REF_DENS = () => num((purity("gold", "18K") || {}).dens) || 15.6;
  function wtOf(p, mid) {
    const x = (p.wt || {})[mid] || { w: "", pur: "", step: "" };
    return { w: x.w, pur: x.pur || (((p.metals || {})[mid] || {}).purities || [])[0] || "", step: x.step ?? "" };
  }
  function chartStep(p, mid) {
    const ch = chartById(catById(p.cat).chart); if (!ch) return null;
    const W = wtOf(p, mid), bp = purity(mid, W.pur); const k = bp && num(bp.dens) ? num(bp.dens) / REF_DENS() : 1;
    return ch.mode === "grams" ? { mode: "grams", step: num(ch.step) * k, txt: `+${fx(num(ch.step) * k, 3)} g per size` }
      : ch.mode === "pct" ? { mode: "pct", step: num(ch.step), txt: `${fx(ch.step, 2)}% per size` }
      : { mode: "length", step: 0, txt: "weight follows length" };
  }
  function baseW(p, mid, k, sz) {
    const W = wtOf(p, mid), bp = purity(mid, W.pur), tp = purity(mid, k), all = catSizes(p);
    let w = num(W.w), how = `Base ${fx(w, 3)} g in ${metalById(mid) ? metalById(mid).name : mid} ${W.pur}${p.baseSize ? ", size " + p.baseSize : ""}`;
    if (sz !== "—" && all.length) {
      const i = all.indexOf(String(sz)), b = all.indexOf(String(p.baseSize)), cs = chartStep(p, mid);
      if (i >= 0 && b >= 0 && i !== b && cs) {
        const d = i - b, n = `${Math.abs(d)} size step${Math.abs(d) > 1 ? "s" : ""}`;
        if (!blank(W.step)) { w += d * num(W.step); how += ` ${d > 0 ? "+" : "−"} ${n} × ${fx(W.step, 3)} g (this product)`; }
        else if (cs.mode === "grams") { w += d * cs.step; how += ` ${d > 0 ? "+" : "−"} ${n} × ${fx(cs.step, 3)} g (size chart)`; }
        else if (cs.mode === "pct") { w *= 1 + (d * cs.step) / 100; how += ` ${d > 0 ? "+" : "−"} ${n} × ${fx(cs.step, 2)}% (size chart)`; }
        else if (num(p.baseSize)) { w *= num(sz) / num(p.baseSize); how += ` × ${sz} ÷ ${p.baseSize} (length)`; }
      }
    }
    if (bp && tp && bp !== tp && num(bp.dens)) { w = (w * num(tp.dens)) / num(bp.dens); how += ` × density ${tp.dens}/${bp.dens} for ${k}`; }
    return { w: Math.max(w, 0), how };
  }
  const rw = (w) => { const f = 10 ** (num(M.settings.weightDp) || 3); return Math.round((Number(w) || 0) * f) / f; };
  function weight(p, mid, k, sz) {
    const ov = (p.overrides || {})[`${mid}:${k}|${sz}`];
    return rw(ov !== undefined && ov !== "" ? num(ov) : baseW(p, mid, k, sz).w);
  }
  function weightExplain(p, mid, k, sz) {
    const ov = (p.overrides || {})[`${mid}:${k}|${sz}`];
    if (ov !== undefined && ov !== "") return `Weighed by hand: ${fx(num(ov), 3)} g`;
    return baseW(p, mid, k, sz).how;
  }

  // ---------- stone groups ----------
  function ctFromMm(mm, shape = "Round") {
    const m = num(mm); if (!m) return 0;
    const ex = ctForMm(shape, m); if (ex !== null) return ex;
    const L = M.stones.mm.filter((r) => r.shape === "Round").sort((a, b) => num(a.mm) - num(b.mm)); if (!L.length) return 0;
    let best = L[0]; for (const r of L) if (Math.abs(num(r.mm) - m) < Math.abs(num(best.mm) - m)) best = r;
    return num(best.ct);
  }
  function normGroup(g) {
    const role = g.role === "side" || g.role === "accent" ? g.role : "centre", pcs = g.pcs ?? 1;
    const ctEach = g.ctEach !== undefined ? g.ctEach : g.mm ? ctFromMm(g.mm, g.shape) : 0;
    return {
      pos: g.pos || g.name || "Stone group", role, slot: g.slot || "", where: g.where || "", shape: g.shape || "Round",
      setting: g.setting || (role === "centre" ? "4-prong" : "Pavé"), mm: g.mm ?? "", ctEach, pcs, scale: !!g.scale, pcsStep: g.pcsStep ?? 0,
      price: ["choice", "same", "fixed"].includes(g.price) ? g.price : role === "centre" ? "choice" : "same", st: g.st || "lgd", q: g.q || "",
    };
  }
  const groups = (p) => ((p.stones || {}).groups || []).map(normGroup);
  const pairMult = (p) => (catById(p.cat).sold === "pair" ? 2 : 1);
  function groupsAt(p, sz) {
    const all = catSizes(p), b = all.indexOf(String(p.baseSize)), i = all.indexOf(String(sz));
    return groups(p).map((g) => {
      let pcs = num(g.pcs); if (g.scale && i >= 0 && b >= 0) pcs += (i - b) * num(g.pcsStep);
      pcs = Math.max(0, Math.round(pcs)) * pairMult(p);
      return Object.assign(g, { pcsT: pcs, ctT: pcs * num(g.ctEach) });
    });
  }
  const offerOf = (p, id) => ((p.stones || {}).offer || {})[id] || { on: false, clarity: [], colour: [], parcel: [], grades: [] };
  function choiceCt(p) { const g = groups(p).find((x) => x.price === "choice"); return g ? num(g.ctEach) || 0.01 : 0.5; }
  function offerQs(p, t, g) {
    const o = offerOf(p, t.id);
    if (t.family === "gemstone") return t.grades.filter((q) => (o.grades || []).includes(q));
    if (g && g.melee) return t.parcel.filter((q) => (o.parcel || []).includes(q));
    const out = [];
    for (const c of t.clarity.filter((x) => (o.clarity || []).includes(x))) for (const co of t.colour.filter((x) => (o.colour || []).includes(x))) out.push(`${c}-${co}`);
    return out;
  }
  function stoneOptions(p) {
    const s = p.stones || {}, o = [];
    if (!s.has) return [{ key: "NONE", label: "No stones", type: "none" }];
    const ct = choiceCt(p);
    for (const t of M.stones.types.filter((t) => t.on && (t.family !== "gemstone" || M.settings.gemstones))) {
      if (!offerOf(p, t.id).on) continue;
      const g = groupFor(t.family, ct);
      for (const q of offerQs(p, t, g)) o.push({ key: `${t.id}-${q}`, label: `${t.pub || t.name} · ${q}`, type: t.id, st: t.id, q });
    }
    if (s.natural && s.natural.on) for (const n of s.natural.list || []) if (!n.sold) o.push({ key: "ND-" + n.id, label: `Natural diamond${n.cert ? " (certified)" : ""} · ${n.ct} ct · ${n.clarity} · ${n.colour}`, type: "cert", st: "nd", n });
    if (!o.length) o.push({ key: "NONE", label: "No stone option ticked", type: "none" });
    return o;
  }
  function fitQ(t, g, want, p) {
    const qs = qualities(t, g); if (qs.includes(want)) return want;
    const o = offerOf(p, t.id);
    const pref = g && g.melee ? ((o.parcel || []).find((x) => qs.includes(x)) || ["VS-GH", "VVS-EF", "SI-GH"].find((x) => qs.includes(x)))
      : t.family === "gemstone" ? ((o.grades || []).find((x) => qs.includes(x)) || qs[0])
      : ["VS1-G", "VS1-H", "VVS1-F"].find((x) => qs.includes(x));
    return pref || qs[0] || "";
  }
  // Natural diamonds are typed on the product (price and cost for the base size). On a size with more
  // stones the typed figures grow with the carat of those spots.
  function natPart(p, sz, how, price, cost) {
    const ctOf = (size) => groupsAt(p, size).filter((g) => g.price === how).reduce((a, g) => a + g.ctT, 0);
    const base = ctOf(p.baseSize || "—"), now = ctOf(sz || p.baseSize || "—"), k = base > 0 && now > 0 ? now / base : 1;
    return { v: num(price) * k, c: num(cost) * k, missing: !num(price), src: k === 1 ? "typed on the product" : `typed on the product × ${fx(k, 2)} for this size` };
  }
  function stoneVal(p, opt, sz) {
    const out = { v: 0, cost: 0, missing: false, lines: [] };
    if (!(p.stones || {}).has || !opt) return out;
    const gs = groupsAt(p, sz || p.baseSize || "—");
    const chosen = opt.type === "none" ? M.stones.types.find((t) => offerOf(p, t.id).on) || stoneT("lgd") : stoneT(opt.st);
    const choiceGroups = gs.filter((g) => g.price === "choice"), choiceCtT = choiceGroups.reduce((a, g) => a + g.ctT, 0);
    if (opt.type === "cert" && choiceCtT > 0) {
      const np = natPart(p, sz, "choice", opt.n.price, opt.n.cost); np.v = r2(np.v); np.c = r2(np.c); out.v += np.v; out.cost += np.c; if (np.missing) out.missing = true;
      out.lines.push({ pos: choiceGroups.map((g) => g.pos).join(" + "), ct: num(opt.n.ct) || choiceCtT, v: np.v, c: np.c, stone: "Natural diamond", q: `${opt.n.clarity}-${opt.n.colour}`, src: `Natural diamond ${opt.n.clarity}-${opt.n.colour} · ${np.src}` });
      const same = gs.filter((g) => g.price === "same" && g.ctT);
      if (same.length) {
        const sm = opt.n.small || {}, sp = natPart(p, sz, "same", sm.price, sm.cost); sp.v = r2(sp.v); sp.c = r2(sp.c);
        out.v += sp.v; out.cost += sp.c; if (sp.missing) out.missing = true;
        out.lines.push({ pos: same.map((g) => g.pos).join(" + "), ct: same.reduce((a, g) => a + g.ctT, 0), v: sp.v, c: sp.c, stone: "Natural diamond", q: sm.q || "", src: sp.missing ? "Type the small natural diamonds' price on the product" : `Natural diamonds${sm.q ? " " + sm.q : ""} · ${sp.src}` });
      }
    }
    for (const g of gs) {
      if (!g.ctT) continue;
      if (!(opt.type === "cert" && (g.price === "choice" || g.price === "same"))) {
        const t = g.price === "fixed" ? stoneT(g.st) : chosen;
        if (!t) { out.missing = true; continue; }
        const grp = groupFor(t.family, g.ctEach), q = fitQ(t, grp, g.price === "choice" && opt.q ? opt.q : g.q, p);
        const hit = grp ? stoneRate(t.id, g.shape, q, grp.id) : null;
        const f = [(t.origins || [])[0], (t.treat || [])[0]].filter(Boolean).reduce((a, x) => (a * num(x.pct)) / 100, 1);
        if (!hit) { out.missing = true; out.lines.push({ pos: g.pos, ct: g.ctT, v: 0, src: `No rate for ${t.name} ${g.shape} ${q} in ${grp ? groupLabel(t.family, grp) : "any size group"}` }); }
        else {
          const each = r2(hit.sell * f), qty = t.per === "piece" ? g.pcsT : g.ctT;
          const v = r2(each * qty), c = r2(hit.cost * f * qty);
          out.v += v; out.cost += c;
          out.lines.push({ pos: g.pos, ct: g.ctT, pcs: g.pcsT, v, c, stone: t.pub || t.name, q, src: `${t.pub || t.name} ${q} · ${t.per === "piece" ? g.pcsT + " pcs × " + inr(each) : inr(each) + "/ct"} · ${hit.how} · ${groupLabel(t.family, grp)}` });
        }
      }
    }
    return out;
  }

  // ---------- making for a product ----------
  function makingFor(p, mid, k, w, metalV) {
    const cx = M.making.complexity.find((x) => x.name === p.complexity) || { name: "Standard", pct: 0 };
    let rule = null, why = "", mk;
    if (p.makingMode && p.makingOv !== "" && p.makingOv != null) {
      const v = p.makingMode === "pct" ? (metalV * num(p.makingOv)) / 100 : p.makingMode === "flat" ? num(p.makingOv) : w * num(p.makingOv);
      mk = { v, how: (p.makingMode === "pct" ? `${fx(p.makingOv, 2)}% of metal value` : p.makingMode === "flat" ? "Flat per piece" : `${fx(w, 3)} g × ${inr(p.makingOv)}/g`) + " · product override" };
      rule = ruleFor(p.cat, mid, k).r;
    } else {
      if (p.makingRule) { rule = M.making.rules.find((r) => r.id === p.makingRule) || null; why = "set on this product"; }
      if (!rule) { const rf = ruleFor(p.cat, mid, k); rule = rf.r; why = rf.why; }
      mk = makingOf(rule, w, metalV);
      if (rule) mk.how = `Rule "${rule.name}" (${why}) · ` + mk.how;
    }
    const v = mk.v * (1 + num(cx.pct) / 100);
    return { v, base: mk.v, rule, desc: mk.how + (num(cx.pct) ? ` × ${cx.name} +${fx(cx.pct, 0)}%` : ""), labour: rule ? num(rule.labour) : 55, missing: !rule && !(p.makingMode && p.makingOv !== "") };
  }
  const wastPct = (p, rule) => (!blank(p.wastOv) ? num(p.wastOv) : rule && !blank(rule.wastage) ? num(rule.wastage) : num(M.settings.wastage));

  /**
   * Pre-GST price of ONE physical piece.
   * opts.skipLab / skipHallmark are used by sets (charged once per set instead).
   */
  function priceParts(p, v, opt, opts = {}) {
    const st0 = M.settings, m = metalById(v.mid), c = catById(p.cat);
    const w = weight(p, v.mid, v.k, v.sz), r = rateFor(p, v.mid, v.k), sell = r ? r.sell : 0, costR = r ? r.cost : 0;
    const metalBase = r2(w * sell), metalCost = r2(w * costR); // every line is whole paise, so the lines add up exactly
    const mk = makingFor(p, v.mid, v.k, w, metalBase);
    mk.v = r2(mk.v);
    const labourC = r2((mk.v * mk.labour) / 100);
    const wp = wastPct(p, mk.rule), wastV = r2((metalBase * wp) / 100), wastC = r2((metalBase * Math.min(wp, num(st0.realLoss))) / 100);
    const st = stoneVal(p, opt, v.sz), others = [];
    const pl = m && (m.plating || []).find((x) => x.colour === v.col);
    if (pl) { const pv = pl.method === "flat" ? num(pl.value) : num(pl.value) * w; others.push({ label: `Plating (${pl.colour})`, v: pv, c: pl.method === "flat" ? num(pl.cost) : num(pl.cost) * w, how: pl.method === "flat" ? "flat per piece" : `${fx(w, 3)} g × ${inr(pl.value)}/g`, web: "Making" }); }
    for (const en of p.extras || []) {
      const e = M.making.extras.find((x) => x.name === en);
      if (e) { const ev = e.type === "pct" ? (mk.base * num(e.value)) / 100 : num(e.value); others.push({ label: `Extra work: ${e.name}`, v: ev, c: (ev * num(e.cost)) / 100, how: e.type === "pct" ? `${fx(e.value, 0)}% of making` : "flat", web: "Making" }); }
    }
    if (!opts.skipLab) { const lab = M.stones.labs.find((x) => x.name === p.lab); if (lab && (p.stones || {}).has) others.push({ label: `Certificate: ${lab.name}`, v: num(lab.charge), c: num(lab.charge), how: "per piece", web: "Other" }); }
    const hm = !opts.skipHallmark && m && m.huid ? num(st0.hallmarkFee) * pairMult(p) : 0;
    if (hm && st0.hallmarkIn === "price") others.push({ label: "Hallmarking (HUID)", v: hm, c: hm, how: `${inr(st0.hallmarkFee)} per piece`, web: "Other" });
    for (const o of others) { o.v = r2(o.v); o.c = r2(o.c); }
    const othV = others.reduce((a, x) => a + x.v, 0), othC = others.reduce((a, x) => a + x.c, 0) + (hm && st0.hallmarkIn === "cost" ? hm : 0);
    const pre = r2(metalBase + wastV + mk.v + st.v + othV);
    const cost = r2(metalCost + wastC + labourC + st.cost + othC);
    const warnings = [];
    if (!r) warnings.push(`No rate for ${m ? m.name : v.mid} ${v.k}`);
    if (mk.missing) warnings.push(`No making rule matches ${m ? m.name : v.mid} ${v.k} ${c.name}`);
    if (st.missing) warnings.push("Some stones have no price in Stone prices");
    if (!(w > 0)) warnings.push("No weight entered");
    return {
      w, wHow: weightExplain(p, v.mid, v.k, v.sz), rate: r ? r.sell : 0, rateHow: r && r.typed ? r.how : rateExplain(v.mid, v.k),
      metalBase, wastV, wp, makingV: mk.v, mkDesc: mk.desc, rule: mk.rule ? { id: mk.rule.id, name: mk.rule.name } : null,
      stoneV: st.v, stoneLines: st.lines, others, pre, cost,
      metalCost, wastC, labourC, hallmarkC: hm && st0.hallmarkIn === "cost" ? hm : 0,
      showWastage: wastageWeb(c) === "show", missing: !!(st.missing || !r || mk.missing || !(w > 0)), warnings,
    };
  }

  // Discounts touch the making charge only, capped by discMaxPct and the margin floor.
  function discountOnMaking(pre, cost, making, floorPct, requested) {
    const req = Math.max(0, num(requested));
    if (!req) return { disc: 0, trimmed: 0, note: "" };
    const capMk = (making * num(M.settings.discMaxPct)) / 100;
    const capFloor = Math.max(0, pre - cost / (1 - floorPct / 100));
    const want = Math.max(0, Math.min(req, capMk, capFloor));
    const disc = Math.floor(want * 100 + 1e-6) / 100; // whole paise, never past a cap
    let note = "";
    if (req > disc + 0.5) note = want === capFloor && capFloor < capMk ? `Discount limited to keep the ${fx(floorPct, 0)}% minimum margin` : `Discount limited to ${fx(M.settings.discMaxPct, 0)}% of the making charge`;
    return { disc, trimmed: req - disc, note };
  }
  // request = {type:'pct'|'flat', value, max} → requested ₹ amount on the making base
  const requestedDiscount = (making, request) => {
    if (!request || !num(request.value)) return 0;
    let d = request.type === "flat" ? num(request.value) : (making * num(request.value)) / 100;
    if (num(request.max)) d = Math.min(d, num(request.max));
    return d;
  };

  function finish(parts, { gstPct, floorPct, discount }) {
    const reqD = requestedDiscount(parts.makingV, discount);
    const d = discountOnMaking(parts.pre, parts.cost, parts.makingV, floorPct, reqD);
    const taxable = r2(parts.pre - d.disc), gst = r2((taxable * gstPct) / 100), beforeRound = r2(taxable + gst), total = roundP(beforeRound);
    const margin = r2(taxable - parts.cost), marginPct = taxable ? (margin / taxable) * 100 : 0;
    // customer view: metal / wastage / making (incl. plating, extras) / stones / other
    const web = { Metal: parts.metalBase, Wastage: parts.showWastage ? parts.wastV : 0, Making: parts.makingV + (parts.showWastage ? 0 : parts.wastV), Stones: parts.stoneV, Other: 0 };
    for (const o of parts.others) web[o.web || "Other"] = (web[o.web || "Other"] || 0) + o.v;
    if (d.disc) web.Making -= d.disc;
    const customer = Object.entries(web).filter(([, v]) => Math.abs(v) > 0.004).map(([label, v]) => ({ label, value: r2(v) }));
    return {
      pre: r2(parts.pre), discount: r2(d.disc), discountNote: d.note, taxable: r2(taxable), gstPct, gst: r2(gst),
      rounding: r2(total - beforeRound), total, cost: r2(parts.cost), margin: r2(margin), marginPct: r2(marginPct), floorPct,
      belowFloor: marginPct < floorPct - 1e-9, customer,
    };
  }

  // ============================================================
  // PRODUCT
  // ============================================================
  function resolveProductSel(p, sel = {}) {
    const pur = selPurities(p);
    let v = pur.includes(sel.v) ? sel.v : pur[0] || "";
    const [mid, k] = v.split(":");
    const cols = ((p.metals || {})[mid] || {}).colours || [];
    const col = cols.includes(sel.col) ? sel.col : cols[0] || "";
    const all = catSizes(p), sizes = all.length && (p.sizes || []).length ? all.filter((s) => p.sizes.includes(s)) : ["—"];
    const sz = sizes.includes(String(sel.sz)) ? String(sel.sz) : sizes.includes(String(p.baseSize)) ? String(p.baseSize) : sizes[0];
    const opts = stoneOptions(p), opt = opts.find((o) => o.key === sel.opt) || opts[0];
    return { v, mid, k, col, sz, opt, purities: pur, colours: cols, sizes, opts };
  }

  function priceProduct(p, sel = {}, { discount = null } = {}) {
    const s = resolveProductSel(p, sel);
    if (!s.mid) return { error: "No metal / purity offered", missing: true };
    const c = catById(p.cat);
    const parts = priceParts(p, { mid: s.mid, k: s.k, col: s.col, sz: s.sz }, s.opt);
    const tx = taxOf(p.gstOv || c.gst);
    const fin = finish(parts, { gstPct: num(tx.rate), floorPct: floorPctOfCat(c), discount: c.discountable === false ? null : discount });
    const vkey = `${s.mid}:${s.k}|${s.col}|${s.sz}`, vv = physVariants(p).find((x) => x.key === vkey) || {};
    return {
      selection: { v: s.v, col: s.col, sz: s.sz, opt: s.opt.key }, variantKey: vkey, offered: !vv.off,
      weight: rw(parts.w), weightHow: parts.wHow, rateHow: parts.rateHow, ratePerGram: r2(parts.rate),
      lines: [
        { k: "metal", label: "Metal", value: r2(parts.metalBase), cost: parts.metalCost, how: `${fx(parts.w, 3)} g × ${inr(parts.rate, 2)}/g · ${parts.rateHow}` },
        parts.wastV ? { k: "wastage", label: `Wastage / VA (${fx(parts.wp, 2)}%)`, value: r2(parts.wastV), cost: parts.wastC } : null,
        { k: "making", label: "Making charges", value: r2(parts.makingV), cost: parts.labourC, how: parts.mkDesc },
        ...parts.stoneLines.map((l) => ({ k: "stone", label: `Stones · ${l.pos}`, value: r2(l.v), cost: r2(l.c), how: l.src, ct: r2(l.ct) })),
        ...parts.others.map((o) => ({ k: "other", label: o.label, value: r2(o.v), cost: r2(o.c), how: o.how })),
      ].filter(Boolean),
      // paid by the store but not shown as a price line (admin only; publicQuote drops it)
      ownCosts: parts.hallmarkC ? [{ label: "Hallmarking (HUID), paid by you", cost: parts.hallmarkC }] : [],
      makingV: r2(parts.makingV), stoneV: r2(parts.stoneV), metalV: r2(parts.metalBase + parts.wastV),
      ...fin, warnings: parts.warnings, missing: parts.missing,
    };
  }

  function productOptions(p) {
    const pur = selPurities(p), all = catSizes(p), c = catById(p.cat);
    return {
      metals: pur.map((x) => { const [mid, k] = x.split(":"); return { value: x, metal: metalById(mid).name, purity: k, colours: (p.metals[mid].colours || []).map((col) => ({ name: col, hex: M.colourHex[col] || "#bbb" })) }; }),
      sizes: all.length ? all.filter((s) => (p.sizes || []).includes(s)) : [],
      sizeLabel: sizeLabelOf(c), baseSize: p.baseSize || "",
      sizeGuide: (chartById(c.chart) || {}).guide || "",
      stones: stoneOptions(p).filter((o) => o.type !== "none").map((o) => ({ key: o.key, label: o.label, type: o.type, quality: o.q || "" })),
      sold: c.sold, display: c.display, cat: c.id, catName: c.name,
      // public stone layout (no costs): what sits where
      stoneLayout: ((p.stones || {}).has ? groups(p) : []).map((g) => ({ pos: g.pos, role: g.role, shape: g.shape, setting: g.setting, pcs: num(g.pcs) * pairMult(p), ctEach: num(g.ctEach), mode: g.price, stone: g.price === "fixed" ? (stoneT(g.st)?.pub || stoneT(g.st)?.name || "") : "" })),
      huid: selPurities(p).some((pk) => !!metalById(pk.split(":")[0])?.huid),
    };
  }

  function fromPriceProduct(p) {
    let best = null;
    const opts = stoneOptions(p);
    for (const v of physVariants(p)) {
      if (v.off) continue;
      for (const o of opts) {
        const r = priceProduct(p, { v: `${v.mid}:${v.k}`, col: v.col, sz: v.sz, opt: o.key });
        if (!r.missing && r.total > 0 && (!best || r.total < best.total)) best = r;
      }
    }
    return best;
  }

  function validateProduct(p) {
    const e = [];
    const pur = selPurities(p);
    if (!pur.length) e.push("Pick at least one metal and purity");
    for (const mid in p.metals || {}) {
      const x = p.metals[mid]; if (!x || !x.on) continue;
      const m = metalById(mid); if (!m) continue;
      if (!(x.purities || []).length) e.push(`Pick a ${m.name} purity`);
      if (!(x.colours || []).length) e.push(`Pick a ${m.name} colour`);
      if (!(num(wtOf(p, mid).w) > 0)) e.push(`Enter the ${m.name} weight`);
    }
    for (const pk of pur) {
      const [mid, k] = pk.split(":");
      if (!rateFor(p, mid, k)) e.push(`No rate for ${metalById(mid).name} ${k}`);
      else if (!ruleFor(p.cat, mid, k).r && !p.makingRule && !(p.makingMode && p.makingOv !== "")) e.push(`No making rule matches ${metalById(mid).name} ${k} ${catById(p.cat).name}`);
    }
    if (catSizes(p).length && !(p.sizes || []).length) e.push("Pick the sizes offered");
    else if (catSizes(p).length && !(p.sizes || []).includes(String(p.baseSize))) e.push("Choose the base size");
    if ((p.stones || {}).has) {
      const gs = groups(p), opts = stoneOptions(p);
      const hasChoice = gs.some((g) => g.price === "choice");
      if (!gs.length) e.push("Add at least one stone position");
      // fixed-only stones need no customer choice; "same as the pick" needs a pick
      else if (!hasChoice && gs.some((g) => g.price === "same")) e.push("Set one stone position to the customer's choice");
      else if (hasChoice && opts[0].type === "none") e.push("Pick at least one stone the customer can choose");
      if (opts.some((o) => stoneVal(p, o).missing)) e.push("Some stones have no price in Stone prices");
    }
    return e;
  }

  // ============================================================
  // SETS (hathphool, bridal sets, couple bands…)
  // A set has shared metal/purity/colour/stone choices and components.
  // Each component is priced like a product, per unit, at its chosen size.
  // ============================================================
  function componentSpec(set, comp) {
    return Object.assign({}, comp, {
      metals: set.metals || {},
      stones: { has: !!(comp.stones || {}).has, groups: (comp.stones || {}).groups || [], offer: (set.stones || {}).offer || {}, natural: { on: false, list: [] } },
      lab: "", complexity: comp.complexity || set.complexity || "Standard",
      extras: [...new Set([...(set.extras || []), ...(comp.extras || [])])],
      variants: {},
    });
  }
  // A pseudo product used to list stone options for the whole set
  function setStoneSpec(set) {
    const gs = (set.components || []).flatMap((c) => ((c.stones || {}).has ? (c.stones.groups || []) : []));
    return { cat: ((set.components || [])[0] || {}).cat || M.cats[0].id, stones: { has: gs.length > 0, groups: gs, offer: (set.stones || {}).offer || {}, natural: { on: false, list: [] } } };
  }
  function resolveSetSel(set, sel = {}) {
    const pseudo = { cat: M.cats[0].id, metals: set.metals || {}, sizes: [] };
    const pur = selPurities(pseudo);
    const v = pur.includes(sel.v) ? sel.v : pur[0] || "";
    const [mid, k] = v.split(":");
    const cols = ((set.metals || {})[mid] || {}).colours || [];
    const col = cols.includes(sel.col) ? sel.col : cols[0] || "";
    const opts = stoneOptions(setStoneSpec(set)), opt = opts.find((o) => o.key === sel.opt) || opts[0];
    const want = sel.comps || {}, comps = {};
    // first pass: components that don't follow another
    const list = set.components || [];
    const pass = (c) => {
      const w = want[c.id] || {}, q = c.qty || { min: 1, max: 1, def: 1 };
      let on = c.optional ? (w.on !== undefined ? !!w.on : c.defaultOn !== false) : true;
      let count;
      if (c.follows) { const f = comps[c.follows]; count = f && f.on ? f.count : 0; if (!count) on = false; }
      else count = Math.min(Math.max(Math.round(num(w.count ?? q.def ?? q.min ?? 1)) || num(q.min) || 1, num(q.min) || 1), num(q.max) || 1);
      if (!on) count = 0;
      const sizes = catSizes(c).length && (c.sizes || []).length ? catSizes(c).filter((s) => c.sizes.includes(s)) : ["—"];
      const pick = (s) => (sizes.includes(String(s)) ? String(s) : sizes.includes(String(c.baseSize)) ? String(c.baseSize) : sizes[0]);
      const wsz = Array.isArray(w.sizes) ? w.sizes : w.size !== undefined ? [w.size] : [];
      const unitSizes = Array.from({ length: count }, (_, i) => pick(c.perUnitSize === false ? wsz[0] : wsz[i] ?? wsz[0]));
      comps[c.id] = { on, count, sizes: unitSizes, sizeOptions: sizes[0] === "—" ? [] : sizes };
    };
    for (const c of list) if (!c.follows) pass(c);
    for (const c of list) if (c.follows) pass(c);
    return { v, mid, k, col, opt, opts, purities: pur, colours: cols, comps };
  }

  function priceSet(set, sel = {}, { discount = null } = {}) {
    const s = resolveSetSel(set, sel);
    if (!s.mid) return { error: "No metal / purity offered", missing: true };
    const tot = { metalBase: 0, wastV: 0, makingV: 0, stoneV: 0, pre: 0, cost: 0, others: [], showWastage: false, w: 0 };
    const components = [], warnings = [];
    let missing = false;
    for (const c of set.components || []) {
      const cs = s.comps[c.id];
      if (!cs || !cs.on || !cs.count) { components.push({ id: c.id, name: c.name, included: false, count: 0, value: 0 }); continue; }
      const spec = componentSpec(set, c), units = [];
      for (const sz of cs.sizes) {
        const parts = priceParts(spec, { mid: s.mid, k: s.k, col: s.col, sz }, s.opt, { skipLab: true });
        units.push({ size: sz === "—" ? "" : sz, weight: rw(parts.w), value: r2(parts.pre) });
        tot.metalBase += parts.metalBase; tot.wastV += parts.wastV; tot.makingV += parts.makingV; tot.stoneV += parts.stoneV;
        tot.pre += parts.pre; tot.cost += parts.cost; tot.w += parts.w;
        tot.showWastage = tot.showWastage || parts.showWastage;
        for (const o of parts.others) tot.others.push(o);
        if (parts.missing) { missing = true; for (const wn of parts.warnings) warnings.push(`${c.name}: ${wn}`); }
      }
      components.push({ id: c.id, name: c.name, cat: c.cat, included: true, count: cs.count, units, value: r2(units.reduce((a, u) => a + u.value, 0)), weight: rw(units.reduce((a, u) => a + u.weight, 0)) });
    }
    // certificate charged once per set
    const lab = M.stones.labs.find((x) => x.name === set.lab);
    if (lab && components.some((c) => c.included)) { tot.others.push({ label: `Certificate: ${lab.name}`, v: num(lab.charge), c: num(lab.charge), how: "per set", web: "Other" }); tot.pre += num(lab.charge); tot.cost += num(lab.charge); }
    // merge identical "other" lines (e.g. hallmark per piece)
    const merged = {};
    for (const o of tot.others) { const m0 = merged[o.label] || (merged[o.label] = { label: o.label, v: 0, c: 0, web: o.web, how: o.how }); m0.v += o.v; m0.c += o.c; }
    tot.others = Object.values(merged);
    const tx = taxOf(set.gstOv || "gst3");
    const fin = finish(tot, { gstPct: num(tx.rate), floorPct: num(M.settings.marginFloor), discount });
    if (!components.some((c) => c.included)) warnings.push("Nothing selected");
    return {
      selection: { v: s.v, col: s.col, opt: s.opt.key, comps: Object.fromEntries(Object.entries(s.comps).map(([id, x]) => [id, { on: x.on, count: x.count, sizes: x.sizes }])) },
      components, weight: rw(tot.w),
      lines: [
        { k: "metal", label: "Metal", value: r2(tot.metalBase), how: rateExplain(s.mid, s.k) },
        tot.wastV ? { k: "wastage", label: "Wastage / VA", value: r2(tot.wastV) } : null,
        { k: "making", label: "Making charges", value: r2(tot.makingV) },
        tot.stoneV ? { k: "stone", label: "Stones", value: r2(tot.stoneV) } : null,
        ...tot.others.map((o) => ({ k: "other", label: o.label, value: r2(o.v), how: o.how })),
      ].filter(Boolean),
      makingV: r2(tot.makingV), stoneV: r2(tot.stoneV), metalV: r2(tot.metalBase + tot.wastV),
      ...fin, warnings, missing,
    };
  }

  function setOptions(set) {
    const s = resolveSetSel(set, {});
    return {
      huid: s.purities.some((pk) => !!metalById(pk.split(":")[0])?.huid),
      metals: s.purities.map((x) => { const [mid, k] = x.split(":"); return { value: x, metal: metalById(mid).name, purity: k, colours: (set.metals[mid].colours || []).map((col) => ({ name: col, hex: M.colourHex[col] || "#bbb" })) }; }),
      stones: s.opts.filter((o) => o.type !== "none").map((o) => ({ key: o.key, label: o.label, type: o.type, quality: o.q || "" })),
      components: (set.components || []).map((c) => {
        const cat = catById(c.cat), ch = chartById(cat.chart);
        return {
          id: c.id, name: c.name, cat: c.cat, optional: !!c.optional, defaultOn: c.defaultOn !== false, follows: c.follows || "",
          qty: c.qty || { min: 1, max: 1, def: 1 }, perUnitSize: c.perUnitSize !== false,
          sizes: s.comps[c.id].sizeOptions, baseSize: c.baseSize || "", sizeLabel: sizeLabelOf(cat), sizeGuide: ch ? ch.guide : "", catName: cat.name, sold: cat.sold,
          stoneLayout: ((c.stones || {}).has ? (c.stones.groups || []).map(normGroup) : []).map((g) => ({ pos: g.pos, shape: g.shape, setting: g.setting, pcs: num(g.pcs) * (cat.sold === "pair" ? 2 : 1), ctEach: num(g.ctEach), mode: g.price, stone: g.price === "fixed" ? (stoneT(g.st)?.pub || stoneT(g.st)?.name || "") : "" })),
        };
      }),
    };
  }

  function fromPriceSet(set) {
    // cheapest: default counts, required parts only, cheapest metal & stone
    const s = resolveSetSel(set, {});
    let best = null;
    const comps = {};
    for (const c of set.components || []) comps[c.id] = { on: !c.optional ? true : false, count: (c.qty || {}).min || 1 };
    for (const v of s.purities) for (const o of s.opts) {
      const r = priceSet(set, { v, opt: o.key, comps });
      if (!r.missing && r.total > 0 && (!best || r.total < best.total)) best = r;
    }
    return best;
  }

  function validateSet(set) {
    const e = [];
    const pur = selPurities({ cat: M.cats[0].id, metals: set.metals || {} });
    if (!pur.length) e.push("Pick at least one metal and purity for the set");
    if (!(set.components || []).length) e.push("Add at least one component");
    const ids = new Set((set.components || []).map((c) => c.id));
    for (const c of set.components || []) {
      const label = c.name || "Component";
      for (const pk of pur) { const [mid] = pk.split(":"); if (!(num(wtOf(c, mid).w) > 0)) e.push(`${label}: enter the ${metalById(mid).name} weight`); }
      if (c.follows && !ids.has(c.follows)) e.push(`${label}: follows a component that no longer exists`);
      const q = c.qty || {};
      if (num(q.min) > num(q.max)) e.push(`${label}: minimum count is more than the maximum`);
      if (catSizes(c).length && !(c.sizes || []).length) e.push(`${label}: pick the sizes offered`);
    }
    return e;
  }

  return {
    M, metalById, purity, catById, chartById, stoneT, taxOf, pRate, rateFor, rateIsToday, rateExplain, ruleFor, groupFor, groupLabel, groupsOf,
    qualities, ctFromMm, mmOptions, stoneRate, catSizes, selPurities, physVariants, stoneOptions, weight, baseW,
    priceProduct, productOptions, fromPriceProduct, validateProduct, resolveProductSel,
    priceSet, setOptions, fromPriceSet, validateSet, resolveSetSel, componentSpec, roundP, inr,
  };
}

// What customers may see: no cost, margin, floor or internal rule notes.
export function publicQuote(q) {
  if (!q) return null;
  if (q.error) return { error: q.error, missing: true };
  const out = {
    selection: q.selection, total: q.total, pre: q.pre, discount: q.discount, taxable: q.taxable, gstPct: q.gstPct, gst: q.gst, rounding: q.rounding,
    weight: q.weight, metalV: q.metalV, makingV: q.makingV, stoneV: q.stoneV, customer: q.customer, missing: !!q.missing,
    lines: (q.lines || []).map((l) => ({ k: l.k, label: l.label, value: l.value })),
  };
  if (q.variantKey !== undefined) Object.assign(out, { variantKey: q.variantKey, offered: q.offered, ratePerGram: q.ratePerGram });
  if (q.components) out.components = q.components.map((c) => ({ id: c.id, name: c.name, included: c.included, count: c.count, value: c.value, weight: c.weight, units: c.units }));
  return out;
}

export { ROLE_L, normA, norm };
