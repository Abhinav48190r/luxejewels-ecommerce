// ============================================================
// Save products built with the new 6-step form (pricingSpec).
// Prices come only from the engine. Legacy columns (basePrice, metal fields,
// ProductVariant rows) are kept in sync so old screens and the current cart keep working.
// Variants are upserted by SKU and never hard-deleted (orders/carts reference them).
// ============================================================
import { productRepository as repo } from "../repositories/productRepository.ts";
import { summaryOf } from "@luxe/shared/summary";
import { deleteFromCloudinary } from "../middleware/upload.js";
import { invalidateProductCache } from "../utils/cache.js";
import { getEngine } from "./masterStore.js";
import { num } from "@luxe/shared/pricing/engine";
import { galleryProblem, cleanGallery } from "@luxe/shared/images";
import { MADE_TO_ORDER_STOCK, MAKE_DAYS_MAX, SELL_MODES } from "@luxe/shared/catalogue";
import { storeCategoryFor } from "@luxe/shared/storeCategory";

const MTO_STOCK = MADE_TO_ORDER_STOCK; // made-to-order: never blocks checkout

const clean = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
export function productCode(E, spec, name) {
  if (spec.code && String(spec.code).trim()) return String(spec.code).trim().toUpperCase();
  return `${E.catById(spec.cat).prefix}-${clean(name).slice(0, 4) || "NEW"}`;
}
export function variantSku(code, v) {
  return [code, clean(v.k), clean(v.col).slice(0, 3), v.sz === "—" ? "" : clean(v.sz)].filter(Boolean).join("-");
}

/** Which stock row belongs to each metal|colour|size of a product: { "gold:18K|Yellow|12": row }. */
export function rowsByKey(E, product) {
  const code = productCode(E, product.pricingSpec, product.name);
  const bySku = new Map((product.variants || []).map((v) => [v.sku, v]));
  return Object.fromEntries(E.physVariants(product.pricingSpec).map((v) => [v.key, bySku.get(variantSku(code, v))]).filter(([, row]) => row));
}

/** For the product form: stock now and how each variant is sold, by variant key. */
export async function formStock(product) {
  if (!product?.pricingSpec) return {};
  const E = await getEngine();
  return Object.fromEntries(Object.entries(rowsByKey(E, product)).map(([key, row]) => [key, { stockQuantity: row.inventory?.stockQuantity ?? 0, madeToOrder: !!row.madeToOrder }]));
}

/** Days a piece takes to make before it can ship (0 when not set). */
export const makeDaysOf = (spec) => Math.max(0, Math.round(num(spec?.sell?.makeDays)));

// "How is this sold?" from the form. Older specs have none: their stock is left exactly as it is.
function readSell(spec) {
  const sell = spec.sell;
  if (!sell || sell.mode === undefined) return null;
  if (sell.mode === "both") sell.mode = "ready"; // the old "both" choice is gone: its ready pieces stay, and it sells out when they do
  if (!SELL_MODES.includes(sell.mode)) throw httpError("Choose how this product is sold", 400);
  const days = sell.makeDays;
  if (days !== "" && days !== undefined && days !== null && !(Number.isInteger(Number(days)) && Number(days) >= 0 && Number(days) <= MAKE_DAYS_MAX)) {
    throw httpError(`Making time must be a whole number of days, up to ${MAKE_DAYS_MAX}`, 400);
  }
  return sell.mode;
}
const readChange = (v) => {
  if (v === undefined || v === null) return 0;
  if (!Number.isInteger(v) || Math.abs(v) >= MADE_TO_ORDER_STOCK) throw httpError("Ready pieces must be a whole number", 400);
  return v;
};

function httpError(msg, status) { const e = new Error(msg); e.statusCode = status; return e; }

/**
 * body.readyChanges: { variantKey: +2 | -1 } pieces added or removed in the form. A change, not a
 * new total, so an order placed while the form was open is not undone.
 */
export async function saveSpecProduct(id, body, staffId = null) {
  const E = await getEngine();
  const spec = body.pricingSpec;
  if (!spec || typeof spec !== "object" || !spec.cat) throw httpError("pricingSpec is required", 400);
  const name = String(body.name || "").trim();
  if (!name) throw httpError("Product name is required", 400);
  // the store category follows the jewellery type, so the two never disagree
  const type = (E.M.cats || []).find((c) => c.id === spec.cat);
  const storeCat = storeCategoryFor(type, await repo.storeCategories());
  if (!storeCat) throw httpError(`"${type ? type.name : spec.cat}" isn't shown in any store category yet. Pick one in Master Panel, Jewellery types.`, 400);
  const imageProblem = galleryProblem(body.images);
  if (imageProblem) throw httpError(imageProblem, 400);

  const sellMode = readSell(spec);
  const readyChanges = body.readyChanges && typeof body.readyChanges === "object" ? body.readyChanges : {};

  const existing = id ? await repo.findWithImageIds(id) : null;
  if (id && !existing) throw httpError("Product not found", 404);

  // ---- validation: an incomplete product can only be saved as a draft
  const errors = E.validateProduct(spec);
  let isActive = body.isActive !== false;
  const warnings = [];
  if (isActive && errors.length) { isActive = false; warnings.push("Saved as draft: " + errors[0]); }

  // ---- variants priced by the engine (default stone option)
  const pv = E.physVariants(spec);
  let code = productCode(E, spec, name);
  // an automatic code must be free: "RG-HALO" is followed by "RG-HALO-2", "RG-HALO-3"…
  if (!id && !String(spec.code || "").trim()) {
    const base = code;
    for (let n = 2; n < 100 && (await repo.skusTakenElsewhere(pv.map((v) => variantSku(code, v)), null)).length; n++) code = `${base}-${n}`;
  }
  spec.code = code;
  const opts = E.stoneOptions(spec);
  const rows = pv.map((v) => {
    // listing price of a variant = its cheapest stone choice ("from" price)
    let q = null;
    for (const o of opts) {
      const r = E.priceProduct(spec, { v: `${v.mid}:${v.k}`, col: v.col, sz: v.sz, opt: o.key });
      if (!q || (!r.missing && (q.missing || r.total < q.total))) q = r;
    }
    const readyChange = readChange(readyChanges[v.key]);
    const startsReady = sellMode ? sellMode !== "mto" : v.stock === "ready";
    return {
      sku: variantSku(code, v), key: v.key,
      price: q.total || 0, size: v.sz === "—" ? null : v.sz,
      metalType: E.metalById(v.mid)?.name || v.mid, metalPurity: v.k, metalColor: v.col,
      metalNetWeight: q.weight || null, weight: q.weight || null,
      isActive: !v.off,
      stock: startsReady ? (sellMode ? Math.max(0, readyChange) : v.inStock) : MTO_STOCK,
      readyChange,
    };
  });
  const skus = rows.map((r) => r.sku);
  if (new Set(skus).size !== skus.length) throw httpError("Two variants would get the same SKU. Change the product code or sizes.", 400);
  const clash = await repo.skusTakenElsewhere(skus, id || null);
  if (clash.length) throw httpError(`Product code ${code} is already used by another product (SKU ${clash[0].sku}). Change the product code.`, 409);

  const from = E.fromPriceProduct(spec);
  const firstPk = E.selPurities(spec)[0] || "";
  const [fmid, fk] = firstPk.split(":");
  const wt0 = (spec.wt || {})[fmid] || {};
  const legacy = {
    basePrice: from ? from.total : 0,
    metalType: fmid ? E.metalById(fmid)?.name : null,
    metalPurity: fk || null, metalKarat: fk || null,
    metalColor: ((spec.metals || {})[fmid]?.colours || [])[0] || null,
    metalNetWeight: num(wt0.w) || null,
    isHallmarked: !!E.metalById(fmid)?.huid,
  };
  // the form sends the flags; seed and migration scripts list them in spec.sections; otherwise they stay
  const listed = Array.isArray(spec.sections) ? spec.sections : null;
  const flag = (key, section) => (typeof body[key] === "boolean" ? body[key] : listed ? listed.includes(section) : !!existing?.[key]);
  delete spec.sections;
  const fields = {
    name, categoryId: storeCat.id,
    description: body.description || "", // one description; the line under the name comes from it (scripts may still send their own)
    shortDescription: String(body.shortDescription || "").trim().slice(0, 300) || summaryOf(body.description),
    isActive, isFeatured: !!body.isFeatured,
    isBestSeller: flag("isBestSeller", "Best sellers"),
    isNewArrival: flag("isNewArrival", "New arrivals"),
    gender: (spec.gender || [])[0] || null, occasion: (spec.occasions || [])[0] || null,
    pricingSpec: spec, ...legacy,
  };
  const slug = await repo.uniqueSlug(name, id || null);
  const images = cleanGallery(body.images);
  const collectionIds = Array.isArray(body.collectionIds) ? body.collectionIds : [];

  const product = await repo.saveFromSpec({ id: id || null, fields: { ...fields, slug }, rows, images, collectionIds, sellMode, staffId });

  // clean up Cloudinary images that were removed
  if (existing) {
    const keepIds = new Set(images.map((i) => i.publicId).filter(Boolean));
    const drop = existing.images.map((i) => i.publicId).filter((pid) => pid && !keepIds.has(pid));
    repo.unusedImageIds(drop).then((ids) => Promise.all(ids.map((pid) => deleteFromCloudinary(pid)))).catch((e) => console.error("Cloudinary cleanup:", e.message));
  }
  invalidateProductCache();
  return { product: { ...product, formStock: await formStock(product) }, warnings, errors };
}
