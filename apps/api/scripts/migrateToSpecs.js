// ============================================================
// Convert old-form products and kits to the new pricing-engine format.
//   node scripts/migrateToSpecs.js          (dry run: report only)
//   node scripts/migrateToSpecs.js --apply  (convert)
// Old per-size weights are kept as "weighed" overrides. Explicit old making %
// values are kept as overrides; everything else follows the Master Panel.
// Anything that can't be fully converted is saved as a draft.
// ============================================================
import "dotenv/config";
import { Prisma } from "@prisma/client";
import prisma from "../src/config/database.js";
import { getEngine } from "../src/pricing/masterStore.js";
import { saveSpecProduct } from "../src/pricing/productSpecService.js";
import { saveSpecSet } from "../src/pricing/setSpecService.js";
import { newComponent } from "@luxe/shared/pricing/engine";

const APPLY = process.argv.includes("--apply");
const report = [];
const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
const strip = (s) => String(s ?? "").replace(/["”″]/g, "").replace(/^US\s*/i, "").trim();

function mapCat(E, text) {
  const t = String(text || "").toLowerCase();
  const rules = [[/mangalsutra/, "mangalsutra"], [/anklet|payal/, "anklet"], [/bangle|kada/, "bangle"], [/bracelet/, "bracelet"], [/earring|stud|jhumk|drop/, "earrings"],
    [/pendant|locket/, "pendant"], [/necklace|choker/, "necklace"], [/chain/, "chain"], [/nose/, "nosepin"], [/tikka/, "maangtikka"], [/medallion/, "medallion"], [/coin|bar\b/, "coins"],
    [/ring|band|solitaire|engagement|wedding/, "ring"]];
  for (const [re, id] of rules) if (re.test(t) && E.M.cats.some((c) => c.id === id)) return id;
  return null;
}
function mapMetal(E, metalType, purity, colourText) {
  const t = String(metalType || "").toLowerCase();
  const mid = /platinum/.test(t) ? "platinum" : /silver/.test(t) ? "silver" : /gold/.test(t) ? "gold" : null;
  const m = mid && E.metalById(mid);
  if (!m) return null;
  const want = strip(purity).toUpperCase();
  let k = (m.purities.find((p) => p.k.toUpperCase() === want) || {}).k;
  const note = [];
  if (!k) { k = (m.purities.find((p) => p.use === "jewellery") || m.purities[0]).k; note.push(`purity "${purity}" not in Master Panel, used ${k}`); }
  const c = String(colourText || metalType || "").toLowerCase();
  const col = m.colours.find((x) => c.includes(x.toLowerCase())) || m.colours[0];
  return { mid, k, col, note };
}
const chartOf = (E, catId) => E.chartById(E.catById(catId).chart);

function weightsFromVariants(E, catId, mid, k, variants, fallbackW) {
  const ch = chartOf(E, catId), all = ch ? ch.sizes.map((s) => String(s.l)) : [];
  const rows = variants.map((v) => ({ sz: strip(v.size), w: num(v.metalNetWeight) || num(v.weight) })).filter((r) => r.w > 0);
  const sized = rows.filter((r) => all.includes(r.sz));
  if (!all.length || !sized.length) {
    const w = num(fallbackW) || (rows[0] || {}).w || 0;
    return { sizes: all.length ? all : [], baseSize: ch ? ch.base : "", w, overrides: {} };
  }
  const base = sized.find((r) => r.sz === String(ch.base)) || sized[0];
  const overrides = {};
  for (const r of sized) if (r.sz !== base.sz) overrides[`${mid}:${k}|${r.sz}`] = r.w;
  return { sizes: sized.map((r) => r.sz), baseSize: base.sz, w: base.w, overrides };
}

function stoneGroups(E, stones, note) {
  const groups = [];
  for (const s of stones) {
    const t = String(s.stoneType || "").toLowerCase();
    const st = /lab|lgd|cvd|hpht/.test(t) ? "lgd" : /moissan/.test(t) ? "moi" : /ruby/.test(t) ? "ruby" : /sapphire/.test(t) ? "bsap" : /emerald/.test(t) ? "emer" : null;
    if (!st && /diamond/.test(t)) { note.push(`natural diamond ${s.clarity || ""} ${s.colorGrade || ""} left out: type it under Natural diamonds on the product`); continue; }
    if (!st || !E.stoneT(st)) { note.push(`stone "${s.stoneType}" has no matching stone type, left out`); continue; }
    const shape = (E.M.stones.shapes.find((x) => String(s.shape || "").toLowerCase().includes(x.name.toLowerCase())) || { name: "Round" }).name;
    const pcs = Math.max(1, Math.round(num(s.stoneCount)) || 1);
    const ctEach = num(s.caratPerStone) || (num(s.totalCarat) / pcs) || 0.01;
    const q = s.clarity && s.colorGrade ? `${String(s.clarity).toUpperCase()}-${String(s.colorGrade).toUpperCase()}` : "";
    groups.push({ pos: s.category === "MAIN" ? "Centre stone" : "Side stones", role: s.category === "MAIN" ? "centre" : "side", slot: "", where: "", shape, setting: s.category === "MAIN" ? "4-prong" : "Pavé", mm: "", ctEach, pcs, scale: false, pcsStep: 0, price: "fixed", st, q });
    note.push(`stone ${s.stoneType} ${q} now priced from Stone prices (old rate ₹${num(s.ratePerCarat)}/ct not used)`);
  }
  return groups;
}

// ------------------------------------------------------------ products
async function convertProduct(E, p) {
  const note = [];
  const cat = mapCat(E, `${p.jewelleryType?.name || ""} ${p.category?.name || ""} ${p.name}`) || "pendant";
  const vMetal = p.variants.find((v) => v.metalType) || {};
  const m = mapMetal(E, p.metalType || vMetal.metalType, p.metalKarat || p.metalPurity || vMetal.metalPurity, p.metalColor);
  if (!m) { note.push(`metal "${p.metalType}" not in Master Panel`); return { note, spec: null }; }
  note.push(...m.note);
  const W = weightsFromVariants(E, cat, m.mid, m.k, p.variants.filter((v) => v.isActive), p.metalNetWeight ?? p.metalWeight ?? p.weight);
  if (!(W.w > 0)) note.push("no weight found → draft");
  const groups = stoneGroups(E, p.stones, note);
  const ch = chartOf(E, cat);
  const spec = {
    cat, code: "", sub: "", complexity: "Standard", extra: "", sections: [p.isBestSeller && "Best sellers", p.isNewArrival && "New arrivals"].filter(Boolean),
    occasions: p.occasion ? [p.occasion] : [], gender: p.gender ? [p.gender] : [],
    metals: { [m.mid]: { on: true, purities: [m.k], colours: [m.col] } },
    wt: { [m.mid]: { w: W.w, pur: m.k, step: "" } },
    sizes: ch ? (W.sizes.length ? W.sizes : ch.sizes.map((s) => String(s.l))) : [], baseSize: ch ? W.baseSize || ch.base : "", overrides: W.overrides,
    stones: { has: groups.length > 0, groups, offer: {}, natural: { on: false, list: [] } },
    variants: {}, makingRule: "", makingMode: "", makingOv: "", wastOv: "", gstOv: "", lab: "", extras: [],
  };
  if (p.makingChargeValue !== null && p.makingChargeValue !== undefined) {
    const mode = { PERCENT_OF_METAL: "pct", FLAT_PER_GRAM: "perG", PER_PRODUCT_TYPE: "flat", PER_DESIGN: "flat", MATRIX: "flat" }[p.makingChargeModel] || "pct";
    spec.makingMode = mode; spec.makingOv = num(p.makingChargeValue);
    note.push(`kept old making ${mode === "pct" ? num(p.makingChargeValue) + "%" : "₹" + num(p.makingChargeValue)}`);
  }
  // a fixed-stone product needs no customer stone choice, but validation wants a "choice" spot only when stones vary
  if (groups.length) spec.stones.groups = groups;
  return { note, spec };
}

// ------------------------------------------------------------ kits
const ROLE_CAT = { RING: "ring", MENS_BAND: "ring", WOMENS_BAND: "ring", BAND: "ring", CHAIN: "fingerchain", MAIN_CHAIN: "fingerchain", BRACELET: "bracelet", MEDALLION: "medallion", NECKLACE: "necklace", EARRING: "earrings", EARRINGS: "earrings", PENDANT: "pendant", MAANG_TIKKA: "maangtikka", BANGLE: "bangle", KADA: "bangle", ANKLET: "anklet" };
async function convertKit(E, k) {
  const note = [];
  const m = mapMetal(E, k.metalType || "Gold", k.metalKarat || k.metalPurity || "18K", k.metalColor);
  if (!m) { note.push(`metal "${k.metalType}" not in Master Panel`); return { note, spec: null }; }
  note.push(...m.note);
  const comps = [];
  let ringComp = null;
  for (const c of k.components) {
    const cat = ROLE_CAT[c.role] || mapCat(E, `${c.role} ${c.componentName}`) || "pendant";
    const src = c.product; // linked product: take its weight
    const mm = mapMetal(E, c.componentMetalType || k.metalType, c.componentMetalKarat || k.metalKarat || k.metalPurity, k.metalColor) || m;
    if (mm.mid !== m.mid) note.push(`${c.componentName}: different metal than the set (${c.componentMetalType}), priced in the set's metal`);
    const W = src
      ? weightsFromVariants(E, cat, m.mid, m.k, src.variants || [], src.metalNetWeight ?? src.metalWeight ?? src.weight)
      : weightsFromVariants(E, cat, m.mid, m.k, [{ size: c.componentSize, metalNetWeight: c.metalNetWeight ?? c.componentWeight }], c.metalNetWeight ?? c.componentWeight);
    if (!(W.w > 0)) note.push(`${c.componentName}: no weight → draft`);
    const qty = Math.max(1, num(c.quantity) || 1);
    // all finger rings of a hathphool become one component with a count
    if (cat === "ring" && c.role === "RING" && ringComp) { ringComp.qty.min += qty; ringComp.qty.max += qty; ringComp.qty.def += qty; continue; }
    const comp = Object.assign(newComponent(E.M, cat, c.componentName || cat), {
      wt: { [m.mid]: { w: W.w, pur: m.k, step: "" } }, overrides: W.overrides,
      sizes: W.sizes.length ? W.sizes : (chartOf(E, cat) ? chartOf(E, cat).sizes.map((s) => String(s.l)) : []),
      baseSize: W.baseSize || (chartOf(E, cat) || {}).base || "",
      qty: { min: qty, max: qty, def: qty }, optional: !!c.isOptional, defaultOn: true,
      follows: "", stones: { has: false, groups: [] },
    });
    if (k.makingChargeValue !== null && k.makingChargeValue !== undefined) { comp.makingMode = "pct"; comp.makingOv = num(k.makingChargeValue); }
    if (c.role === "RING") ringComp = comp;
    if (cat === "fingerchain" && c.fingerSlot && ringComp) { comp.follows = ringComp.id; }
    comps.push(comp);
  }
  if (k.makingChargeValue !== null && k.makingChargeValue !== undefined) note.push(`kept old making ${num(k.makingChargeValue)}% on every part`);
  if (k.isCustomizable && ringComp && k.maxRingCount) { ringComp.qty.min = num(k.minRingCount) || 1; ringComp.qty.max = num(k.maxRingCount); note.push(`rings ${ringComp.qty.min}–${ringComp.qty.max}`); }
  const spec = {
    metals: { [m.mid]: { on: true, purities: [m.k], colours: [m.col] } }, stones: { offer: {} }, components: comps,
    complexity: "Standard", extras: [], lab: "", gstOv: "", sections: [k.isBestSeller && "Best sellers", k.isNewArrival && "New arrivals"].filter(Boolean), occasions: k.occasion ? [k.occasion] : [],
  };
  return { note, spec };
}

// ------------------------------------------------------------ run
const E = await getEngine();
const products = await prisma.product.findMany({
  where: { pricingSpec: { equals: Prisma.DbNull } },
  include: { variants: true, stones: { where: { variantId: null } }, images: { orderBy: { sortOrder: "asc" } }, collections: true, category: true, jewelleryType: true },
});
for (const p of products) {
  const { note, spec } = await convertProduct(E, p);
  let status = "skipped";
  if (spec && APPLY) {
    let code = `${E.catById(spec.cat).prefix}-${p.name.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || "OLD"}`;
    for (let i = 0; i < 5; i++) {
      try {
        spec.code = i ? `${code}${i + 1}` : code;
        const out = await saveSpecProduct(p.id, { name: p.name, categoryId: p.categoryId, description: p.description, shortDescription: p.shortDescription, isActive: p.isActive, isFeatured: p.isFeatured,
          images: p.images.map((x) => ({ url: x.url, publicId: x.publicId, altText: x.altText || p.name, isPrimary: x.isPrimary })), collectionIds: p.collections.map((x) => x.collectionId), pricingSpec: spec });
        status = out.product.isActive ? `live · from ₹${Number(out.product.basePrice).toLocaleString("en-IN")}` : `draft (${out.errors[0] || "inactive"})`;
        break;
      } catch (e) { if (e.statusCode === 409 && i < 4) continue; status = "FAILED: " + e.message; break; }
    }
  } else if (spec) {
    const errs = E.validateProduct(spec), q = E.fromPriceProduct(spec);
    status = errs.length ? `would be draft (${errs[0]})` : `would be live · from ₹${q ? q.total.toLocaleString("en-IN") : "—"}`;
  }
  report.push({ kind: "product", name: p.name, type: spec?.cat, status, note });
}

const kits = await prisma.productKit.findMany({
  where: { setSpec: { equals: Prisma.DbNull } },
  include: { components: { orderBy: { sortOrder: "asc" }, include: { product: { include: { variants: true } } } }, images: { orderBy: { sortOrder: "asc" } }, collections: true },
});
for (const k of kits) {
  const { note, spec } = await convertKit(E, k);
  let status = "skipped";
  if (spec && APPLY) {
    try {
      const out = await saveSpecSet(k.id, { name: k.name, kitType: k.kitType, categoryId: k.categoryId, description: k.description, shortDescription: k.shortDescription, isActive: k.isActive, isFeatured: k.isFeatured,
        images: k.images.map((x) => ({ url: x.url, publicId: x.publicId, altText: x.altText || k.name, isPrimary: x.isPrimary })), collectionIds: k.collections.map((x) => x.collectionId), setSpec: spec });
      status = out.kit.isActive ? `live · from ₹${Number(out.kit.basePrice).toLocaleString("en-IN")}` : `draft (${out.errors[0] || "inactive"})`;
    } catch (e) { status = "FAILED: " + e.message; }
  } else if (spec) {
    const errs = E.validateSet(spec), q = E.fromPriceSet(spec);
    status = errs.length ? `would be draft (${errs[0]})` : `would be live · from ₹${q ? q.total.toLocaleString("en-IN") : "—"}`;
  }
  report.push({ kind: "set", name: k.name, parts: spec ? spec.components.map((c) => `${c.name}${c.qty.def > 1 ? " ×" + c.qty.def : ""}${c.follows ? " (follows ring)" : ""}`).join(", ") : "", status, note });
}

// old cart lines: give them a selection + configKey so they are priced by the engine
if (APPLY) {
  const legacyCart = await prisma.cartItem.findMany({ where: { configKey: null }, include: { product: true, kit: true, variant: true } });
  let fixed = 0, removed = 0;
  for (const it of legacyCart) {
    try {
      if (it.product?.pricingSpec) {
        const want = it.variant ? { sz: strip(it.variant.size) } : {};
        const q = E.priceProduct(it.product.pricingSpec, want);
        await prisma.cartItem.update({ where: { id: it.id }, data: { customConfiguration: q.selection, configKey: `p:${it.productId}:${q.selection.v}|${q.selection.col}|${q.selection.sz}|${q.selection.opt}` } });
        fixed++;
      } else if (it.kit?.setSpec) {
        const q = E.priceSet(it.kit.setSpec, {});
        await prisma.cartItem.update({ where: { id: it.id }, data: { customConfiguration: q.selection, configKey: `k:${it.kitId}:${JSON.stringify(q.selection)}` } });
        fixed++;
      }
    } catch { await prisma.cartItem.delete({ where: { id: it.id } }); removed++; }
  }
  report.push({ kind: "cart", name: "old cart lines", status: `${fixed} converted, ${removed} removed (duplicate options)`, note: [] });
}

console.log(APPLY ? "\n=== CONVERTED ===" : "\n=== DRY RUN (nothing changed) ===");
for (const r of report) {
  console.log(`\n[${r.kind}] ${r.name}${r.type ? ` → ${r.type}` : ""}${r.parts ? ` → ${r.parts}` : ""}\n   ${r.status}`);
  for (const n of r.note) console.log(`   · ${n}`);
}
await prisma.$disconnect();
