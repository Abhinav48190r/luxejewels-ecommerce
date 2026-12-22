// Run: npm test -w @luxe/shared
import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultMaster, upgradeMaster } from "./defaults.js";
import { createEngine, newProductSpec, newComponent, newSetSpec, publicQuote } from "./engine.js";

const M = defaultMaster();
M.metals[0].rate = 100000; // gold 24K ₹1,00,000 per 10 g → ₹10,000/g for 99.9%
M.rates.premium = 0;
M.settings.rounding = "1";
const E = createEngine(M);

function ring() {
  const p = newProductSpec(M, "ring");
  p.metals = { gold: { on: true, purities: ["18K", "14K"], colours: ["Yellow", "Rose"] } };
  p.wt = { gold: { w: 3, pur: "18K", step: "" } };
  p.sizes = ["5", "6", "7"]; p.baseSize = "6";
  return p;
}

test("metal rate follows purity from one base rate", () => {
  const r18 = E.pRate("gold", "18K");
  assert.equal(Math.round(r18.sell), Math.round((10000 * 75) / 99.9));
});

test("plain 18K ring: metal + making slab + GST, no stones", () => {
  const r = ring();
  const q = E.priceProduct(r, { v: "gold:18K", col: "Yellow", sz: "6" });
  const rate = (10000 * 75) / 99.9;
  const metal = 3 * rate;
  assert.equal(Math.round(q.lines.find((l) => l.k === "metal").value), Math.round(metal));
  // slab: 3 g falls in "upto 5 g → ₹1400/g" = 4200 (> min 1500)
  assert.equal(q.makingV, 4200);
  const wast = (metal * 2) / 100;
  const pre = metal + wast + 4200;
  assert.equal(q.total, Math.round(pre * 1.03));
  assert.equal(q.missing, false);
});

test("size changes weight (+0.25 g per chart step for 18K; 6 → 7 is 2 steps via 6.5)", () => {
  const r = ring();
  const a = E.priceProduct(r, { v: "gold:18K", col: "Yellow", sz: "6" });
  const b = E.priceProduct(r, { v: "gold:18K", col: "Yellow", sz: "7" });
  assert.equal(b.weight, 3.5);
  assert.ok(b.total > a.total);
});

test("other purity converted by alloy density", () => {
  const r = ring();
  const q = E.priceProduct(r, { v: "gold:14K", col: "Yellow", sz: "6" });
  assert.equal(q.weight, Math.round(((3 * 13.4) / 15.6) * 1000) / 1000);
});

test("discount only reduces making; margin floor protects the price", () => {
  const r = ring();
  // with an 8% floor the discount is trimmed to keep the margin
  const floored = E.priceProduct(r, { v: "gold:18K", sz: "6" }, { discount: { type: "pct", value: 50 } });
  assert.ok(floored.discount < 2100);
  assert.ok(floored.marginPct >= floored.floorPct - 0.01);
  assert.match(floored.discountNote, /minimum margin/);
  // without a floor, 50% of the ₹4,200 making is given in full
  const M2 = defaultMaster(); M2.metals[0].rate = 100000; M2.rates.premium = 0; M2.settings.marginFloor = 0;
  const E2 = createEngine(M2);
  const d = E2.priceProduct(r, { v: "gold:18K", sz: "6" }, { discount: { type: "pct", value: 50 } });
  assert.equal(d.discount, 2100);
  const huge = E2.priceProduct(r, { v: "gold:18K", sz: "6" }, { discount: { type: "flat", value: 999999 } });
  assert.ok(huge.discount <= huge.makingV);
});

test("a metal rate typed on the product replaces today's rate for that purity only", () => {
  const r = ring();
  const today = E.priceProduct(r, { v: "gold:18K", sz: "6" });
  r.rateOv = { "gold:18K": 7000 };
  const typed = E.priceProduct(r, { v: "gold:18K", sz: "6" });
  assert.equal(typed.ratePerGram, 7000);
  assert.equal(typed.lines.find((l) => l.k === "metal").value, 21000); // 3 g × ₹7,000
  assert.match(typed.rateHow, /typed on this product/);
  assert.notEqual(typed.total, today.total);
  assert.equal(E.priceProduct(r, { v: "gold:14K", sz: "6" }).ratePerGram, E.pRate("gold", "14K").sell); // 14K still follows today
  r.rateOv = { "gold:18K": "" };
  assert.equal(E.priceProduct(r, { v: "gold:18K", sz: "6" }).total, today.total); // blank = today's rate
});

test("a 24K rate typed on the product carries to every gold purity by fineness", () => {
  const r = ring();
  const g = E.M.metals.find((m) => m.id === "gold"), pct = (k) => g.purities.find((x) => x.k === k).pct;
  const adj = (k) => 1 + (Number(g.purities.find((x) => x.k === k).adj) || 0) / 100;
  r.rateOv = { "gold:24K": 10000 };
  const p18 = E.priceProduct(r, { v: "gold:18K", sz: "6" });
  assert.equal(p18.ratePerGram, Math.round(10000 * pct("18K") / pct("24K") * adj("18K") * 100) / 100);
  assert.match(p18.rateHow, /24K rate typed on this product/);
  assert.equal(E.priceProduct(r, { v: "gold:14K", sz: "6" }).ratePerGram, Math.round(10000 * pct("14K") / pct("24K") * adj("14K") * 100) / 100);
  r.rateOv = { "gold:24K": 10000, "gold:18K": 7000 }; // a purity's own rate wins over the 24K one
  assert.equal(E.priceProduct(r, { v: "gold:18K", sz: "6" }).ratePerGram, 7000);
  r.rateOv = { "gold:24K": "" };
  assert.equal(E.priceProduct(r, { v: "gold:18K", sz: "6" }).ratePerGram, E.pRate("gold", "18K").sell);
});

test("ring with customer-choice centre stone", () => {
  const r = ring();
  r.stones = { has: true, groups: [{ pos: "Centre stone", role: "centre", shape: "Round", mm: 5.2, pcs: 1, setting: "4-prong", price: "choice" }], offer: { lgd: { on: true, clarity: ["VS1"], colour: ["G"], parcel: [], grades: [] } }, natural: { on: false, list: [] } };
  const opts = E.productOptions(r).stones;
  assert.equal(opts[0].key, "lgd-VS1-G");
  const q = E.priceProduct(r, { v: "gold:18K", sz: "6", opt: "lgd-VS1-G" });
  assert.ok(q.stoneV > 0);
  assert.equal(q.missing, false);
});

test("natural diamonds are not in the Master Panel; a saved one is dropped on load", () => {
  assert.equal(M.stones.types.some((t) => t.family === "diamond" && t.nature === "natural"), false);
  const old = defaultMaster();
  old.stones.types.push({ id: "nd", name: "Natural diamond", family: "diamond", nature: "natural", per: "ct", markup: 25, clarity: [], colour: [], parcel: [], grades: [] });
  old.stones.rows.push({ id: "rx", st: "nd", shape: "Round", q: "VS-GH", g: "d1", cost: 45000, mk: "" });
  const up = upgradeMaster(old);
  assert.equal(up.stones.types.some((t) => t.id === "nd"), false);
  assert.equal(up.stones.rows.some((r) => r.st === "nd"), false);
  assert.equal(upgradeMaster(M), M); // nothing to change: same object back
});

test("natural diamond option is priced from what is typed on the product", () => {
  const r = ring();
  const small = { pos: "Band", role: "side", shape: "Round", mm: 1.3, pcs: 10, setting: "Pavé", price: "same", scale: true, pcsStep: 2 };
  r.stones = { has: true, groups: [{ pos: "Centre stone", role: "centre", shape: "Round", mm: 5.2, pcs: 1, setting: "4-prong", price: "choice" }, small],
    offer: { lgd: { on: true, clarity: ["VS1"], colour: ["G"], parcel: ["VS-GH"], grades: [] } },
    natural: { on: true, list: [{ id: "n1", ct: 0.5, clarity: "VS1", colour: "G", cert: "", lab: "GIA", price: 90000, cost: 80000, small: { q: "VS-GH", price: 5000, cost: 4000 } }] } };
  const keys = E.productOptions(r).stones.map((o) => o.key);
  assert.ok(keys.includes("ND-n1"));
  assert.ok(!keys.some((k) => k.startsWith("nd-")));
  const q6 = E.priceProduct(r, { v: "gold:18K", sz: "6", opt: "ND-n1" });
  assert.equal(q6.stoneV, 95000);
  assert.equal(q6.missing, false);
  const q7 = E.priceProduct(r, { v: "gold:18K", sz: "7", opt: "ND-n1" }); // two chart steps up (6.5, 7): 14 small stones instead of 10, so 5000 × 1.4
  assert.equal(q7.stoneV, 97000);
  r.stones.natural.list[0].small.price = "";
  assert.equal(E.priceProduct(r, { v: "gold:18K", sz: "6", opt: "ND-n1" }).missing, true);
});

function hathphool() {
  const s = newSetSpec();
  s.metals = { gold: { on: true, purities: ["22K", "18K"], colours: ["Yellow"] } };
  const med = Object.assign(newComponent(M, "medallion", "Medallion"), { id: "med", wt: { gold: { w: 4, pur: "22K" } }, optional: true, defaultOn: true });
  const rg = Object.assign(newComponent(M, "ring", "Ring"), { id: "ring", wt: { gold: { w: 1.5, pur: "22K" } }, qty: { min: 1, max: 5, def: 1 }, sizes: ["5", "6", "7"], baseSize: "6" });
  const ch = Object.assign(newComponent(M, "fingerchain", "Finger chain"), { id: "ch", wt: { gold: { w: 0.8, pur: "22K" } }, follows: "ring", sizes: ["3"], baseSize: "3" });
  const br = Object.assign(newComponent(M, "bracelet", "Bracelet"), { id: "br", wt: { gold: { w: 5, pur: "22K" } }, sizes: ["6.5", "7", "7.5"], baseSize: "7" });
  s.components = [med, rg, ch, br];
  return s;
}

test("set: chains follow ring count, sizes per ring, optional medallion", () => {
  const s = hathphool();
  assert.deepEqual(E.validateSet(s), []);
  const one = E.priceSet(s, { v: "gold:22K", comps: { ring: { count: 1 } } });
  const three = E.priceSet(s, { v: "gold:22K", comps: { ring: { count: 3, sizes: ["5", "6", "7"] } } });
  assert.equal(three.selection.comps.ch.count, 3);
  assert.deepEqual(three.selection.comps.ring.sizes, ["5", "6", "7"]);
  assert.ok(three.total > one.total);
  const noMed = E.priceSet(s, { v: "gold:22K", comps: { ring: { count: 1 }, med: { on: false } } });
  assert.ok(noMed.total < one.total);
  assert.equal(noMed.components.find((c) => c.id === "med").included, false);
});

test("set: count is clamped to min/max", () => {
  const s = hathphool();
  const r = E.priceSet(s, { v: "gold:22K", comps: { ring: { count: 99 } } });
  assert.equal(r.selection.comps.ring.count, 5);
  const r0 = E.priceSet(s, { v: "gold:22K", comps: { ring: { count: -3 } } });
  assert.equal(r0.selection.comps.ring.count, 1);
});

test("set: GST applied once on the whole set", () => {
  const s = hathphool();
  const r = E.priceSet(s, { v: "gold:22K" });
  assert.equal(r.total, Math.round(r.taxable * 1.03));
});

test("every line, GST, total, cost and margin add up to the paisa", () => {
  const X = defaultMaster();
  X.settings.rounding = "exact"; X.metals[0].rate = 141357; X.rates.premium = 1;
  const EX = createEngine(X), paise = (v) => Math.round(v * 100);
  const sum = (L, k) => L.reduce((a, l) => a + paise(l[k] || 0), 0);
  for (const w of [0.737, 1.283, 3.333, 5.419, 12.071]) for (const pk of ["18K", "14K"]) for (const value of [0, 7.3]) {
    const r = ring(); r.wt.gold.w = w;
    const q = EX.priceProduct(r, { v: `gold:${pk}`, sz: "7" }, { discount: { type: "pct", value } });
    assert.equal(paise(q.lines[0].value), Math.round(paise(q.ratePerGram) * q.weight + 1e-7), "metal = weight × rate as shown");
    assert.equal(sum(q.lines, "value"), paise(q.pre));
    assert.equal(paise(q.pre) - paise(q.discount), paise(q.taxable));
    assert.equal(paise(q.taxable) + paise(q.gst), paise(q.total));
    assert.equal(q.rounding, 0);
    assert.equal(sum(q.customer, "value"), paise(q.taxable), "what the customer sees");
    assert.equal(sum(q.lines, "cost") + sum(q.ownCosts, "cost"), paise(q.cost));
    assert.equal(paise(q.taxable) - paise(q.cost), paise(q.margin));
  }
});

test("customers never receive cost or margin", () => {
  const out = JSON.stringify(publicQuote(E.priceProduct(ring(), { v: "gold:18K", sz: "6" })));
  assert.doesNotMatch(out, /cost|margin|floor/i);
});
