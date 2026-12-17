// ============================================================
// Save products built with the new 6-step form (pricingSpec).
// Prices come only from the engine. Legacy columns (basePrice, metal fields,
// ProductVariant rows) are kept in sync so old screens and the current cart keep working.
// Variants are upserted by SKU and never hard-deleted (orders/carts reference them).
// ============================================================
import prisma from "../config/database.js";
import { generateUniqueSlug } from "../utils/slug.js";
import { deleteFromCloudinary } from "../middleware/upload.js";
import { invalidateProductCache } from "../utils/cache.js";
import { getEngine } from "./masterStore.js";
import { num } from "@luxe/shared/pricing/engine";

const MTO_STOCK = 9999; // made-to-order: never blocks checkout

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
  const category = await prisma.category.findUnique({ where: { id: body.categoryId } });
  if (!category) throw httpError("Category not found", 400);

  const existing = id ? await prisma.product.findUnique({ where: { id }, include: { images: { select: { publicId: true } } } }) : null;
  if (id && !existing) throw httpError("Product not found", 404);

  // ---- validation: an incomplete product can only be saved as a draft
  const errors = E.validateProduct(spec);
  let isActive = body.isActive !== false;
  const warnings = [];
  if (isActive && errors.length) { isActive = false; warnings.push("Saved as draft: " + errors[0]); }

  // ---- variants priced by the engine (default stone option)
  const code = productCode(E, spec, name);
  spec.code = code;
  const pv = E.physVariants(spec);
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
  const clash = await prisma.productVariant.findMany({ where: { sku: { in: skus }, ...(id ? { NOT: { productId: id } } : {}) }, select: { sku: true } });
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
  const slug = await generateUniqueSlug(name, prisma.product, id || null);
  const images = Array.isArray(body.images) ? body.images : [];
  const collectionIds = Array.isArray(body.collectionIds) ? body.collectionIds : [];

  const product = await prisma.$transaction(async (tx) => {
    const p = id
      ? await tx.product.update({ where: { id }, data: { ...fields, slug } })
      : await tx.product.create({ data: { ...fields, slug } });

    // upsert variants by SKU; deactivate the ones no longer offered
    const current = await tx.productVariant.findMany({ where: { productId: p.id }, include: { inventory: true } });
    // new variants in one batch (a ring can have 50+ metal × colour × size variants)
    const dataOf = (r) => ({ price: r.price, size: r.size, metalType: r.metalType, metalPurity: r.metalPurity, metalColor: r.metalColor, metalNetWeight: r.metalNetWeight, weight: r.weight, isActive: r.isActive, stockQuantity: r.stock });
    const fresh = rows.filter((r) => !current.some((c) => c.sku === r.sku));
    if (fresh.length) {
      await tx.productVariant.createMany({ data: fresh.map((r) => ({ productId: p.id, sku: r.sku, ...dataOf(r) })) });
      const made = await tx.productVariant.findMany({ where: { productId: p.id, sku: { in: fresh.map((r) => r.sku) } }, select: { id: true, sku: true } });
      await tx.inventory.createMany({ data: made.map((v) => ({ productVariantId: v.id, stockQuantity: fresh.find((r) => r.sku === v.sku).stock, lowStockThreshold: 5 })) });
    }
    for (const r of rows) {
      const ex = current.find((c) => c.sku === r.sku);
      if (!ex) continue;
      await tx.productVariant.update({ where: { id: ex.id }, data: dataOf(r) });
      if (ex.inventory) await tx.inventory.update({ where: { id: ex.inventory.id }, data: { stockQuantity: r.stock } });
      else await tx.inventory.create({ data: { productVariantId: ex.id, stockQuantity: r.stock } });
    }
    const keep = new Set(skus);
    const gone = current.filter((c) => !keep.has(c.sku)).map((c) => c.id);
    if (gone.length) await tx.productVariant.updateMany({ where: { id: { in: gone } }, data: { isActive: false } });

    await tx.productImage.deleteMany({ where: { productId: p.id } });
    if (images.length) {
      await tx.productImage.createMany({
        data: images.map((img, i) => ({ productId: p.id, url: img.url, publicId: img.publicId || null, altText: img.altText || name, sortOrder: i, isPrimary: img.isPrimary ?? i === 0 })),
      });
    }
    await tx.productCollection.deleteMany({ where: { productId: p.id } });
    if (collectionIds.length) await tx.productCollection.createMany({ data: collectionIds.map((cid) => ({ productId: p.id, collectionId: cid })) });

    return tx.product.findUnique({ where: { id: p.id }, include: { images: { orderBy: { sortOrder: "asc" } }, collections: true, variants: true, category: true } });
  }, { timeout: 60000, maxWait: 10000 }); // remote DB + many variants: the 5 s default is too short

  // clean up Cloudinary images that were removed
  if (existing) {
    const keepIds = new Set(images.map((i) => i.publicId).filter(Boolean));
    const drop = existing.images.map((i) => i.publicId).filter((pid) => pid && !keepIds.has(pid));
    Promise.all(drop.map((pid) => deleteFromCloudinary(pid))).catch((e) => console.error("Cloudinary cleanup:", e.message));
  }
  invalidateProductCache();
  return { product, warnings, errors };
}
