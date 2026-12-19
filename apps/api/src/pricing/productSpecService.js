// ============================================================
// Save products built with the new 6-step form (pricingSpec).
// Prices come only from the engine. Legacy columns (basePrice, metal fields,
// ProductVariant rows) are kept in sync so old screens and the current cart keep working.
// Variants are upserted by SKU and never hard-deleted (orders/carts reference them).
// ============================================================
import { productRepository as repo } from "../repositories/productRepository.ts";
import { deleteFromCloudinary } from "../middleware/upload.js";
import { invalidateProductCache } from "../utils/cache.js";
import { getEngine } from "./masterStore.js";
import { num } from "@luxe/shared/pricing/engine";
import { galleryProblem, cleanGallery } from "@luxe/shared/images";
import { MADE_TO_ORDER_STOCK } from "@luxe/shared/catalogue";

const MTO_STOCK = MADE_TO_ORDER_STOCK; // made-to-order: never blocks checkout

const clean = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
export function productCode(E, spec, name) {
  if (spec.code && String(spec.code).trim()) return String(spec.code).trim().toUpperCase();
  return `${E.catById(spec.cat).prefix}-${clean(name).slice(0, 4) || "NEW"}`;
}
export function variantSku(code, v) {
  return [code, clean(v.k), clean(v.col).slice(0, 3), v.sz === "—" ? "" : clean(v.sz)].filter(Boolean).join("-");
}

function httpError(msg, status) { const e = new Error(msg); e.statusCode = status; return e; }

export async function saveSpecProduct(id, body) {
  const E = await getEngine();
  const spec = body.pricingSpec;
  if (!spec || typeof spec !== "object" || !spec.cat) throw httpError("pricingSpec is required", 400);
  const name = String(body.name || "").trim();
  if (!name) throw httpError("Product name is required", 400);
  if (!body.categoryId) throw httpError("Category is required", 400);
  if (!(await repo.categoryExists(body.categoryId))) throw httpError("Category not found", 400);
  const imageProblem = galleryProblem(body.images);
  if (imageProblem) throw httpError(imageProblem, 400);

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
    const ready = v.stock === "ready";
    return {
      sku: variantSku(code, v), key: v.key,
      price: q.total || 0, size: v.sz === "—" ? null : v.sz,
      metalType: E.metalById(v.mid)?.name || v.mid, metalPurity: v.k, metalColor: v.col,
      metalNetWeight: q.weight || null, weight: q.weight || null,
      isActive: !v.off,
      stock: ready ? v.inStock : MTO_STOCK,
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
  const sections = spec.sections || [];
  const fields = {
    name, categoryId: body.categoryId,
    description: body.description || "", shortDescription: body.shortDescription || null,
    isActive, isFeatured: !!body.isFeatured,
    isBestSeller: sections.includes("Best sellers") || !!body.isBestSeller,
    isNewArrival: sections.includes("New arrivals") || !!body.isNewArrival,
    gender: (spec.gender || [])[0] || null, occasion: (spec.occasions || [])[0] || null,
    pricingSpec: spec, ...legacy,
  };
  const slug = await repo.uniqueSlug(name, id || null);
  const images = cleanGallery(body.images);
  const collectionIds = Array.isArray(body.collectionIds) ? body.collectionIds : [];

  const product = await repo.saveFromSpec({ id: id || null, fields: { ...fields, slug }, rows, images, collectionIds });

  // clean up Cloudinary images that were removed
  if (existing) {
    const keepIds = new Set(images.map((i) => i.publicId).filter(Boolean));
    const drop = existing.images.map((i) => i.publicId).filter((pid) => pid && !keepIds.has(pid));
    repo.unusedImageIds(drop).then((ids) => Promise.all(ids.map((pid) => deleteFromCloudinary(pid)))).catch((e) => console.error("Cloudinary cleanup:", e.message));
  }
  invalidateProductCache();
  return { product, warnings, errors };
}
