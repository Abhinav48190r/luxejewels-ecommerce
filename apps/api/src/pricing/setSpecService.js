// ============================================================
// Save sets (hathphool, bridal sets, couple bands…) built with the set form (setSpec).
// Prices come only from the engine. Legacy kit columns are kept in sync for old screens.
// ============================================================
import prisma from "../config/database.js";
import { generateUniqueSlug } from "../utils/slug.js";
import { deleteFromCloudinary } from "../middleware/upload.js";
import cache from "../utils/cache.js";
import { getEngine } from "./masterStore.js";
import { num } from "@luxe/shared/pricing/engine";

export const KIT_TYPES = ["HATH_PHOOL", "COUPLE_BANDS", "RING_BRACELET_SET", "NECKLACE_EARRING_SET", "NECKLACE_SET", "BRIDAL_SET", "BANGLE_SET", "ANKLET_SET", "CUSTOM_BUNDLE"];

function httpError(msg, status) { const e = new Error(msg); e.statusCode = status; return e; }

export async function saveSpecSet(id, body) {
  const E = await getEngine();
  const spec = body.setSpec;
  if (!spec || typeof spec !== "object" || !Array.isArray(spec.components)) throw httpError("setSpec is required", 400);
  const name = String(body.name || "").trim();
  if (!name) throw httpError("Set name is required", 400);
  const kitType = KIT_TYPES.includes(body.kitType) ? body.kitType : "CUSTOM_BUNDLE";
  if (body.categoryId) {
    const c = await prisma.category.findUnique({ where: { id: body.categoryId } });
    if (!c) throw httpError("Category not found", 400);
  }
  const existing = id ? await prisma.productKit.findUnique({ where: { id }, include: { images: { select: { publicId: true } } } }) : null;
  if (id && !existing) throw httpError("Set not found", 404);

  // component ids must be unique; "follows" must point to an existing component
  const ids = spec.components.map((c) => c.id);
  if (new Set(ids).size !== ids.length) throw httpError("Two components have the same id", 400);

  const errors = E.validateSet(spec);
  let isActive = body.isActive !== false;
  const warnings = [];
  if (isActive && errors.length) { isActive = false; warnings.push("Saved as draft: " + errors[0]); }

  const from = E.fromPriceSet(spec);
  const pur = E.selPurities({ cat: E.M.cats[0].id, metals: spec.metals || {} });
  const [fmid, fk] = (pur[0] || "").split(":");
  const ring = spec.components.find((c) => c.cat === "ring" && !c.follows);
  const sections = spec.sections || [];
  const fields = {
    name, kitType, categoryId: body.categoryId || null,
    description: body.description || "", shortDescription: body.shortDescription || null,
    isActive, isFeatured: !!body.isFeatured, isCustomizable: true,
    isBestSeller: sections.includes("Best sellers"), isNewArrival: sections.includes("New arrivals"),
    occasion: (spec.occasions || [])[0] || null,
    basePrice: from ? from.total : 0,
    metalType: fmid ? E.metalById(fmid)?.name : null, metalPurity: fk || null, metalKarat: fk || null,
    metalColor: ((spec.metals || {})[fmid]?.colours || [])[0] || null,
    totalMetalWeight: from ? from.weight : null,
    ringCount: ring ? num(ring.qty?.def) || 1 : null,
    minRingCount: ring ? num(ring.qty?.min) || 1 : null,
    maxRingCount: ring ? num(ring.qty?.max) || 1 : null,
    setSpec: spec,
  };
  const slug = await generateUniqueSlug(name, prisma.productKit, id || null);
  const images = Array.isArray(body.images) ? body.images : [];
  const collectionIds = Array.isArray(body.collectionIds) ? body.collectionIds : [];

  const kit = await prisma.$transaction(async (tx) => {
    const k = id ? await tx.productKit.update({ where: { id }, data: { ...fields, slug } }) : await tx.productKit.create({ data: { ...fields, slug } });
    await tx.kitImage.deleteMany({ where: { kitId: k.id } });
    if (images.length) await tx.kitImage.createMany({ data: images.map((img, i) => ({ kitId: k.id, url: img.url, publicId: img.publicId || null, altText: img.altText || name, sortOrder: i, isPrimary: img.isPrimary ?? i === 0 })) });
    await tx.kitCollection.deleteMany({ where: { kitId: k.id } });
    if (collectionIds.length) await tx.kitCollection.createMany({ data: collectionIds.map((cid) => ({ kitId: k.id, collectionId: cid })) });
    return tx.productKit.findUnique({ where: { id: k.id }, include: { images: { orderBy: { sortOrder: "asc" } }, collections: true } });
  });

  if (existing) {
    const keep = new Set(images.map((i) => i.publicId).filter(Boolean));
    const drop = existing.images.map((i) => i.publicId).filter((pid) => pid && !keep.has(pid));
    Promise.all(drop.map((pid) => deleteFromCloudinary(pid))).catch((e) => console.error("Cloudinary cleanup:", e.message));
  }
  cache.invalidatePrefix("kits:");
  return { kit, warnings, errors };
}
