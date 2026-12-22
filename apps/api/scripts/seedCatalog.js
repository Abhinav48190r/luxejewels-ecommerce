// ============================================================
// Demo catalogue for the new pricing engine.
//   node scripts/seedCatalog.js           → create products + sets (keeps existing ones)
//   node scripts/seedCatalog.js --reset   → DELETE every product and set first, then create
// Order history is kept: order lines keep their name, price and snapshot.
// Every price comes from the engine (Master Panel), never typed here.
// ============================================================
import "dotenv/config";
import prisma from "../src/config/database.js";
import { getEngine } from "../src/pricing/masterStore.js";
import { saveSpecProduct } from "../src/pricing/productSpecService.js";
import { saveSpecSet } from "../src/pricing/setSpecService.js";
import { newComponent } from "@luxe/shared/pricing/engine";
import { applyRules } from "./linkStoreCategories.js";

const RESET = process.argv.includes("--reset");
// --only "Name A,Name B" → create just these (e.g. to retry)
const ONLY = (() => { const i = process.argv.indexOf("--only"); return i > 0 ? process.argv[i + 1].split(",").map((x) => x.trim()) : null; })();
const E = await getEngine();
const M = E.M;
const ct = (mm, shape = "Round") => E.ctFromMm(mm, shape);
const chartSizes = (catId) => (E.chartById(E.catById(catId).chart)?.sizes || []).map((s) => String(s.l));

// ---------- images (re-used from the old demo catalogue + category photos) ----------
const U = (id) => `https://images.unsplash.com/photo-${id}?w=1200&q=80`;
const IMG = { ring: U("1605100804763-247f67b3557e"), necklace: U("1599643478518-a784e5dc4c8f"), earrings: U("1635767798638-3e25273a8236"), bracelet: U("1611591437281-460bfbe1220a"), pendant: U("1599459183200-59c7687a0275") };
const cats = await prisma.category.findMany();
const catImg = (slug) => cats.find((c) => c.slug === slug)?.image || null;
const gallery = (main, slug) => [main, catImg(slug)].filter(Boolean).map((url, i) => ({ url, isPrimary: i === 0 }));
// Alt text for the demo photos: the piece name, then a numbered extra view.
const withAlt = (x) => x.img.map((im, i) => ({ ...im, altText: i === 0 ? x.name : `${x.name}, view ${i + 1}` }));

// ---------- stone offers ----------
const LGD = { lgd: { on: true, clarity: ["VVS1", "VS1"], colour: ["F", "G"], parcel: ["VVS-EF", "VS-GH"], grades: [] } };
// Natural diamonds are one of a kind: typed on each product (see Aurora), never kept in the Master Panel.
const NATURAL_AURORA = { on: true, list: [{ id: "n1", cert: "", lab: "GIA", ct: 0.5, clarity: "VS1", colour: "G", cut: "Excellent", price: 95000, cost: 80000, small: { ct: "", q: "VS-GH", price: 6500, cost: 5000 }, sold: false }] };
const MOI = { moi: { on: true, clarity: ["VVS1"], colour: ["D", "E"], parcel: ["VVS-EF"], grades: [] } };
const EMER = { emer: { on: true, clarity: [], colour: [], parcel: [], grades: ["AAA", "AA"] } };
const group = (pos, role, mm, pcs, setting, price, extra = {}) => ({ pos, role, slot: "", where: "", shape: "Round", setting, mm, ctEach: ct(mm), pcs, scale: false, pcsStep: 0, price, st: "lgd", q: "", ...extra });

// ---------- categories ----------
async function category(name, slug, image) {
  const found = cats.find((c) => c.slug === slug);
  if (found) return found.id;
  const c = await prisma.category.create({ data: { name, slug, isActive: true, image, description: `${name} crafted in hallmarked gold, silver and platinum.` } });
  cats.push(c);
  return c.id;
}
const CAT = {
  rings: await category("Rings", "rings"), engagement: await category("Engagement Rings", "engagement-rings"), wedding: await category("Wedding Jewelry", "wedding-jewelry"),
  earrings: await category("Earrings", "earrings"), necklaces: await category("Necklaces", "necklaces"), pendants: await category("Pendants", "pendants"),
  bracelets: await category("Bracelets", "bracelets"), mens: await category("Men's Jewelry", "mens-jewelry"),
  bangles: await category("Bangles & Kadas", "bangles-kadas", IMG.bracelet), anklets: await category("Anklets", "anklets", IMG.bracelet),
  mangalsutra: await category("Mangalsutra", "mangalsutra", IMG.necklace), nosepins: await category("Nose Pins", "nose-pins", IMG.earrings),
};
// Men's / Wedding / Engagement list products by their rule; every product is filed by its jewellery type
await applyRules();
const cols = await prisma.collection.findMany({ select: { id: true, name: true } });
const COL = (...names) => cols.filter((c) => names.some((n) => c.name.toLowerCase().includes(n.toLowerCase()))).map((c) => c.id);

// ---------- product spec builder ----------
function product({ cat, metals, wt, sizes, baseSize, stones, offer = {}, natural = { on: false, list: [] }, complexity = "Standard", sections = [], occasions = [], gender = [], extras = [], sub = "" }) {
  const all = chartSizes(cat);
  return {
    cat, code: "", sub, complexity, extra: "", sections, occasions, gender,
    metals, wt, sizes: all.length ? sizes || all : [], baseSize: all.length ? String(baseSize ?? E.chartById(E.catById(cat).chart).base) : "", overrides: {},
    stones: { has: !!(stones && stones.length), groups: stones || [], offer, natural },
    variants: {}, makingRule: "", makingMode: "", makingOv: "", wastOv: "", gstOv: "", lab: "", extras,
  };
}
const gold = (purities, colours = ["Yellow"]) => ({ gold: { on: true, purities, colours } });

const PRODUCTS = [
  { name: "Aurora Solitaire Ring", category: CAT.engagement, img: gallery(IMG.ring, "engagement-rings"), featured: true, collections: COL("Bridal", "Diamond"),
    short: "A single brilliant stone, held high in four slim prongs.",
    description: "The Aurora is our signature solitaire: one brilliant-cut stone raised in a four-prong crown so it catches light from every side, with a row of tiny pavé stones running down each shoulder. Choose your metal, colour, ring size and centre stone — laboratory-grown diamond, natural diamond or moissanite — and the price updates instantly.",
    spec: product({ cat: "ring", metals: gold(["18K", "14K"], ["Yellow", "White", "Rose"]), wt: { gold: { w: 2.8, pur: "18K", step: "" } }, sizes: ["4.5", "5", "5.5", "6", "6.5", "7", "7.5", "8", "8.5", "9"], baseSize: "6",
      stones: [group("Centre stone", "centre", 5.2, 1, "4-prong", "choice"), group("Shoulders", "side", 1.3, 12, "Pavé", "same")], offer: { ...LGD, ...MOI }, natural: NATURAL_AURORA, sections: ["Best sellers", "Bridal edit"], occasions: ["Engagement"], gender: ["Women"], sub: "Solitaire" }) },
  { name: "Celeste Halo Ring", category: CAT.rings, img: gallery(IMG.ring, "rings"), collections: COL("Diamond", "Luxury"),
    short: "A round centre stone framed by a sparkling halo.",
    description: "Celeste surrounds its centre stone with a halo of 24 micro-pavé diamonds, making it look larger and brighter. Pick laboratory-grown or natural diamonds, your gold colour and size.",
    spec: product({ cat: "ring", metals: gold(["18K", "14K"], ["White", "Yellow", "Rose"]), wt: { gold: { w: 3.2, pur: "18K", step: "" } }, sizes: ["5", "5.5", "6", "6.5", "7", "7.5", "8"], baseSize: "6",
      stones: [group("Centre stone", "centre", 4.5, 1, "4-prong", "choice"), group("Halo", "side", 1.1, 24, "Micro-pavé", "same")], offer: { ...LGD }, sections: ["Trending"], occasions: ["Anniversary", "Engagement"], gender: ["Women"], sub: "Halo" }) },
  { name: "Classic Comfort Band", category: CAT.wedding, img: gallery(IMG.ring, "wedding-jewelry"), collections: COL("Wedding"),
    short: "A plain, rounded wedding band that's comfortable all day.",
    description: "A timeless plain band with a softly rounded inside for all-day comfort. Available in 22K or 18K gold, or 950 platinum. Weight and price follow the ring size you choose.",
    spec: product({ cat: "ring", metals: { ...gold(["22K", "18K"], ["Yellow", "Rose"]), platinum: { on: true, purities: ["950"], colours: ["White"] } }, wt: { gold: { w: 4, pur: "22K", step: "" }, platinum: { w: 5.2, pur: "950", step: "" } },
      sizes: ["5", "6", "7", "8", "9", "10", "11"], baseSize: "7", sections: ["Best sellers"], occasions: ["Wedding", "Anniversary"], gender: ["Unisex"], sub: "Band" }) },
  { name: "Eternity Diamond Band", category: CAT.rings, img: gallery(IMG.ring, "rings"), collections: COL("Diamond", "Wedding"),
    short: "Diamonds all the way around — more stones on bigger sizes.",
    description: "A full eternity band with channel-set round diamonds all around the finger. Larger ring sizes hold more stones, and the price adjusts automatically.",
    spec: product({ cat: "ring", metals: gold(["18K"], ["White", "Yellow"]), wt: { gold: { w: 3.4, pur: "18K", step: "" } }, sizes: ["5", "5.5", "6", "6.5", "7", "7.5", "8"], baseSize: "6",
      stones: [group("Band (eternity)", "side", 2.0, 20, "Channel", "choice", { scale: true, pcsStep: 1 })], offer: { ...LGD }, occasions: ["Anniversary", "Wedding"], gender: ["Women"], sub: "Eternity" }) },
  { name: "Brilliant Solitaire Studs", category: CAT.earrings, img: gallery(IMG.earrings, "earrings"), featured: true, collections: COL("Diamond", "Best"),
    short: "A matched pair of round solitaires on screw backs.",
    description: "Everyday diamond studs, sold as a pair. Each earring holds one round brilliant stone in a four-prong basket with secure screw backs. Choose laboratory-grown diamond, natural diamond or moissanite.",
    spec: product({ cat: "earrings", metals: gold(["18K", "14K"], ["White", "Yellow", "Rose"]), wt: { gold: { w: 1.6, pur: "18K", step: "" } },
      stones: [group("Centre stone (each earring)", "centre", 4.1, 1, "4-prong", "choice")], offer: { ...LGD, ...MOI }, sections: ["Best sellers", "Gifts under ₹25,000"], occasions: ["Daily wear", "Birthday"], gender: ["Women"], sub: "Studs" }) },
  { name: "Temple Gold Jhumkas", category: CAT.earrings, img: gallery(IMG.earrings, "earrings"), collections: COL("Wedding", "Bridal"),
    short: "Antique-finish temple jhumkas in 22K gold.",
    description: "Bell-shaped temple jhumkas hand-finished with an antique patina and delicate meenakari. Sold as a pair in 22K gold.",
    spec: product({ cat: "earrings", metals: gold(["22K"]), wt: { gold: { w: 9.5, pur: "22K", step: "" } }, complexity: "Antique", extras: ["Enamel / meenakari"], sections: ["Bridal edit"], occasions: ["Wedding", "Festive"], gender: ["Women"], sub: "Jhumkas" }) },
  { name: "Heart Halo Pendant", category: CAT.pendants, img: gallery(IMG.pendant, "pendants"), collections: COL("New", "Diamond"),
    short: "A centre stone wrapped in a heart of tiny diamonds.",
    description: "A romantic pendant: one centre stone inside a heart-shaped halo of 16 micro-pavé diamonds. Chain sold separately.",
    spec: product({ cat: "pendant", metals: gold(["18K", "14K"], ["Rose", "Yellow", "White"]), wt: { gold: { w: 2.4, pur: "18K", step: "" } },
      stones: [group("Centre stone", "centre", 4.1, 1, "4-prong", "choice"), group("Halo", "side", 1.1, 16, "Micro-pavé", "same")], offer: { ...LGD }, sections: ["New arrivals", "Gifts under ₹25,000"], occasions: ["Anniversary", "Birthday"], gender: ["Women"], sub: "Heart" }) },
  { name: "Zambian Emerald Pendant", category: CAT.pendants, img: gallery(IMG.pendant, "pendants"), collections: COL("Luxury"),
    short: "A vivid green emerald with a diamond halo.",
    description: "A natural Zambian emerald (choose AAA or AA grade) set in a bezel and framed by a halo of laboratory-grown diamonds.",
    spec: product({ cat: "pendant", metals: gold(["18K"], ["Yellow", "White"]), wt: { gold: { w: 2.8, pur: "18K", step: "" } },
      stones: [group("Centre stone", "centre", 5.2, 1, "Bezel", "choice"), group("Halo", "side", 1.1, 16, "Micro-pavé", "fixed", { st: "lgd", q: "VS-GH" })], offer: { ...EMER }, sections: ["Trending"], occasions: ["Party", "Festive"], gender: ["Women"], sub: "Halo" }) },
  { name: "Classic Tennis Bracelet", category: CAT.bracelets, img: gallery(IMG.bracelet, "bracelets"), featured: true, collections: COL("Diamond", "Luxury"),
    short: "A continuous line of diamonds that follows your wrist size.",
    description: "Our tennis bracelet links 46 shared-prong diamonds at 7 inches; longer lengths add stones automatically. Choose laboratory-grown or natural diamonds.",
    spec: product({ cat: "bracelet", metals: gold(["18K"], ["White", "Yellow"]), wt: { gold: { w: 9, pur: "18K", step: "" } }, sizes: ["6.5", "7", "7.5"], baseSize: "7",
      stones: [group("Line stones", "side", 2.4, 46, "Shared prong", "choice", { scale: true, pcsStep: 3 })], offer: { ...LGD }, sections: ["Best sellers"], occasions: ["Anniversary", "Party"], gender: ["Women"], sub: "Tennis" }) },
  { name: "Royal Rope Chain", category: CAT.necklaces, img: gallery(IMG.necklace, "necklaces"), collections: COL("Best"),
    short: "A classic twisted rope chain in solid gold.",
    description: "A tightly twisted rope chain with a secure lobster clasp. Weight and price follow the length you pick.",
    spec: product({ cat: "chain", metals: gold(["22K", "18K"]), wt: { gold: { w: 12, pur: "22K", step: "" } }, sizes: ["16", "18", "20", "22", "24"], baseSize: "18", sections: ["Best sellers"], occasions: ["Daily wear"], gender: ["Unisex"], sub: "Rope" }) },
  { name: "Everyday Mangalsutra", category: CAT.mangalsutra, img: gallery(IMG.necklace, "necklaces"), collections: COL("Wedding"),
    short: "Black-bead mangalsutra with a small diamond pendant.",
    description: "A light, everyday mangalsutra: traditional black beads with a minimal pendant set with 12 small diamonds.",
    spec: product({ cat: "mangalsutra", metals: gold(["22K", "18K"]), wt: { gold: { w: 8.5, pur: "22K", step: "" } }, sizes: ["18", "20", "22"], baseSize: "18",
      stones: [group("Pendant stones", "accent", 1.3, 12, "4-prong", "fixed", { st: "lgd", q: "VS-GH" })], occasions: ["Wedding", "Daily wear"], gender: ["Women"], sub: "Short" }) },
  { name: "Payal Silver Anklet", category: CAT.anklets, img: gallery(IMG.bracelet, "bracelets"), collections: COL("New"),
    short: "A tinkling sterling silver payal (single anklet).",
    description: "A sterling silver payal with tiny ghungroo charms. Choose plain silver or gold plating.",
    spec: product({ cat: "anklet", metals: { silver: { on: true, purities: ["925"], colours: ["Silver", "Gold plated"] } }, wt: { silver: { w: 14, pur: "925", step: "" } }, sizes: ["9.5", "10", "10.5", "11"], baseSize: "10", sections: ["New arrivals"], occasions: ["Festive", "Daily wear"], gender: ["Women"], sub: "Payal" }) },
  { name: "Royal Gold Kada", category: CAT.bangles, img: gallery(IMG.bracelet, "bracelets"), collections: COL("Luxury"),
    short: "A heavy handmade kada in 22K gold.",
    description: "A solid, hand-finished kada with a softly rounded profile. Weight and price follow the bangle size.",
    spec: product({ cat: "bangle", metals: gold(["22K"]), wt: { gold: { w: 22, pur: "22K", step: "" } }, sizes: ["2.4", "2.6", "2.8"], baseSize: "2.6", complexity: "Handmade", occasions: ["Festive", "Wedding"], gender: ["Men", "Unisex"], sub: "Kada" }) },
  { name: "Sparkle Nose Pin", category: CAT.nosepins, img: gallery(IMG.earrings, "earrings"), collections: COL("New"),
    short: "A tiny solitaire nose pin with a screw back.",
    description: "A delicate nose pin with one small round stone and a secure screw back. Choose your stone and metal colour.",
    spec: product({ cat: "nosepin", metals: gold(["18K", "14K"], ["Yellow", "White", "Rose"]), wt: { gold: { w: 0.6, pur: "18K", step: "" } },
      stones: [group("Stone", "centre", 2.0, 1, "4-prong", "choice")], offer: { ...LGD, ...MOI }, sections: ["Gifts under ₹25,000"], occasions: ["Daily wear"], gender: ["Women"], sub: "Stud" }) },
  { name: "Men's Signet Ring", category: CAT.mens, img: gallery(IMG.ring, "mens-jewelry"), collections: COL("Luxury"),
    short: "A bold flat-top signet ring in solid gold.",
    description: "A heavy signet ring with a polished flat top, ready for engraving. Available in 22K or 18K gold.",
    spec: product({ cat: "ring", metals: gold(["22K", "18K"]), wt: { gold: { w: 7.5, pur: "22K", step: "" } }, sizes: ["8", "8.5", "9", "9.5", "10", "10.5", "11"], baseSize: "9", sections: ["Trending"], occasions: ["Birthday", "Festive"], gender: ["Men"], sub: "Men's" }) },
];

// ---------- set builder ----------
const comp = (catId, name, p = {}) => {
  const c = newComponent(M, catId, name);
  const all = chartSizes(catId);
  return Object.assign(c, { sizes: all, baseSize: all.length ? E.chartById(E.catById(catId).chart).base : "", stones: { has: false, groups: [] }, ...p });
};
const setSpec = (metals, components, extra = {}) => ({ metals, stones: { offer: {} }, components, complexity: "Standard", extras: [], lab: "", gstOv: "", sections: [], occasions: [], ...extra });

const hpRing = comp("ring", "Finger ring", { qty: { min: 1, max: 5, def: 2 }, sizes: ["5", "5.5", "6", "6.5", "7", "7.5", "8"], baseSize: "6", wt: { gold: { w: 1.6, pur: "22K", step: 0.1 } } });
const necklaceComp = comp("necklace", "Necklace", { sizes: ["16", "18"], baseSize: "18", wt: { gold: { w: 14, pur: "18K" } }, stones: { has: true, groups: [group("Line stones (front)", "side", 2.4, 25, "Shared prong", "choice")] } });
const SETS = [
  { name: "Kundan Hathphool", kitType: "HATH_PHOOL", category: CAT.bracelets, img: gallery(IMG.necklace, "bracelets"), featured: true, collections: COL("Bridal", "Wedding"),
    short: "A floral medallion linked to 1–5 rings and a bracelet.",
    description: "Our hathphool joins a floral medallion to a wrist bracelet and up to five finger rings with fine chains. Choose how many rings you want and each ring's size — one chain is added for every ring — and keep or remove the medallion. The price updates as you build it.",
    spec: setSpec(gold(["22K", "18K"], ["Yellow", "Rose"]), [
      comp("medallion", "Medallion", { optional: true, defaultOn: true, wt: { gold: { w: 4.5, pur: "22K" } }, stones: { has: true, groups: [group("Centre stone", "centre", 4.1, 1, "Bezel", "choice"), group("Petal stones", "side", 1.3, 12, "Pavé", "same")] } }),
      hpRing,
      comp("fingerchain", "Finger chain", { follows: hpRing.id, sizes: ["3"], baseSize: "3", wt: { gold: { w: 0.7, pur: "22K" } } }),
      comp("bracelet", "Bracelet", { sizes: ["6.5", "7", "7.5"], baseSize: "7", wt: { gold: { w: 5.5, pur: "22K" } } }),
    ], { stones: { offer: { ...LGD, ...MOI } }, complexity: "Handmade", sections: ["Bridal edit"], occasions: ["Wedding", "Festive"] }) },
  { name: "Rajwadi Bridal Set", kitType: "BRIDAL_SET", category: CAT.wedding, img: gallery(IMG.necklace, "wedding-jewelry"), featured: true, collections: COL("Bridal", "Wedding", "Luxury"),
    short: "Necklace, jhumkas and maang tikka in antique 22K gold.",
    description: "A complete bridal look in antique-finish 22K gold: a statement necklace, matching jhumkas and a maang tikka. Add a matching ring if you like, or leave out the tikka.",
    spec: setSpec(gold(["22K"]), [
      comp("necklace", "Necklace", { sizes: ["16", "18"], baseSize: "16", wt: { gold: { w: 32, pur: "22K" } } }),
      comp("earrings", "Jhumkas", { wt: { gold: { w: 12, pur: "22K" } } }),
      comp("maangtikka", "Maang tikka", { optional: true, defaultOn: true, wt: { gold: { w: 5, pur: "22K" } } }),
      comp("ring", "Ring", { optional: true, defaultOn: false, sizes: ["5", "6", "7", "8"], baseSize: "6", wt: { gold: { w: 4, pur: "22K" } } }),
    ], { complexity: "Antique", sections: ["Bridal edit"], occasions: ["Wedding"] }) },
  { name: "Forever Couple Bands", kitType: "COUPLE_BANDS", category: CAT.wedding, img: gallery(IMG.ring, "wedding-jewelry"), collections: COL("Wedding"),
    short: "His and hers bands — each in its own size.",
    description: "Two matching bands sold together, each in its own ring size. Choose 950 platinum or 18K gold.",
    spec: setSpec({ platinum: { on: true, purities: ["950"], colours: ["White"] }, ...gold(["18K"], ["Yellow", "Rose"]) }, [
      comp("ring", "Band", { qty: { min: 2, max: 2, def: 2 }, sizes: ["5", "6", "7", "8", "9", "10", "11"], baseSize: "7", wt: { platinum: { w: 5, pur: "950" }, gold: { w: 3.8, pur: "18K" } } }),
    ], { occasions: ["Wedding", "Anniversary"] }) },
  { name: "Heritage Bangle Set", kitType: "BANGLE_SET", category: CAT.bangles, img: gallery(IMG.bracelet, "bracelets"), collections: COL("Wedding"),
    short: "2 to 8 matching bangles in 22K gold.",
    description: "Choose how many bangles you want (2–8) in one size. Each bangle is hand-finished in 22K gold.",
    spec: setSpec(gold(["22K"]), [
      comp("bangle", "Bangle", { qty: { min: 2, max: 8, def: 4 }, perUnitSize: false, sizes: ["2.4", "2.6", "2.8"], baseSize: "2.6", wt: { gold: { w: 11, pur: "22K" } } }),
    ], { complexity: "Handmade", occasions: ["Wedding", "Festive"] }) },
  { name: "Diamond Necklace & Earrings Set", kitType: "NECKLACE_EARRING_SET", category: CAT.necklaces, img: gallery(IMG.necklace, "necklaces"), collections: COL("Diamond", "Luxury"),
    short: "A diamond line necklace with matching solitaire studs.",
    description: "A front-line diamond necklace paired with solitaire studs. Choose laboratory-grown or natural diamonds for the whole set.",
    spec: setSpec(gold(["18K"], ["White", "Yellow"]), [
      necklaceComp,
      comp("earrings", "Stud earrings", { wt: { gold: { w: 1.8, pur: "18K" } }, stones: { has: true, groups: [group("Centre stone (each earring)", "centre", 4.1, 1, "4-prong", "choice")] } }),
    ], { stones: { offer: { ...LGD } }, occasions: ["Party", "Anniversary"] }) },
  { name: "Silver Payal Pair", kitType: "ANKLET_SET", category: CAT.anklets, img: gallery(IMG.bracelet, "bracelets"), collections: COL("New"),
    short: "A matching pair of sterling silver payals.",
    description: "Two matching sterling silver payals with ghungroo charms, in one length. Plain silver or gold plated.",
    spec: setSpec({ silver: { on: true, purities: ["925"], colours: ["Silver", "Gold plated"] } }, [
      comp("anklet", "Payal", { qty: { min: 2, max: 2, def: 2 }, perUnitSize: false, sizes: ["9.5", "10", "10.5", "11"], baseSize: "10", wt: { silver: { w: 14, pur: "925" } } }),
    ], { occasions: ["Festive", "Wedding"] }) },
];

// ============================================================ run
if (RESET) {
  const k = await prisma.productKit.deleteMany({});
  const p = await prisma.product.deleteMany({});
  console.log(`Removed ${p.count} products and ${k.count} sets (order history kept).`);
}
let ok = 0;
for (const x of PRODUCTS.filter((x) => !ONLY || ONLY.includes(x.name))) {
  try {
    const out = await saveSpecProduct(null, { name: x.name, categoryId: x.category, description: x.description, shortDescription: x.short, isActive: true, isFeatured: !!x.featured, images: withAlt(x), collectionIds: x.collections, pricingSpec: x.spec });
    const opts = E.productOptions(out.product.pricingSpec);
    console.log(`${out.product.isActive ? "✔" : "✖ draft"}  ${x.name.padEnd(32)} from ₹${Number(out.product.basePrice).toLocaleString("en-IN").padStart(9)} · ${opts.metals.length} metal · ${opts.sizes.length || "–"} sizes · ${opts.stones.length || "–"} stones${out.errors.length ? "  ⚠ " + out.errors[0] : ""}`);
    if (out.product.isActive) ok++;
  } catch (e) { console.log(`✖ ${x.name}: ${e.message}`); }
}
for (const x of SETS.filter((x) => !ONLY || ONLY.includes(x.name))) {
  try {
    const out = await saveSpecSet(null, { name: x.name, kitType: x.kitType, categoryId: x.category, description: x.description, shortDescription: x.short, isActive: true, isFeatured: !!x.featured, images: withAlt(x), collectionIds: x.collections, setSpec: x.spec });
    console.log(`${out.kit.isActive ? "✔" : "✖ draft"}  SET ${x.name.padEnd(28)} from ₹${Number(out.kit.basePrice).toLocaleString("en-IN").padStart(9)} · ${x.spec.components.length} parts${out.errors.length ? "  ⚠ " + out.errors[0] : ""}`);
    if (out.kit.isActive) ok++;
  } catch (e) { console.log(`✖ SET ${x.name}: ${e.message}`); }
}
console.log(`\n${ok}/${PRODUCTS.length + SETS.length} live.`);
await prisma.$disconnect();
