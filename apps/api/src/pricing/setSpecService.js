// ============================================================
// Save sets (hathphool, bridal sets, couple bands…) built with the set form (setSpec).
// Prices come only from the engine. Legacy kit columns are kept in sync for old screens.
// ============================================================
import { kitRepository as repo } from "../repositories/kitRepository.ts";
import { summaryOf } from "@luxe/shared/summary";
import { deleteFromCloudinary } from "../middleware/upload.js";
import cache from "../utils/cache.js";
import { getEngine } from "./masterStore.js";
import { num } from "@luxe/shared/pricing/engine";
import { galleryProblem, cleanGallery } from "@luxe/shared/images";
import { storeCategoryForSet } from "@luxe/shared/storeCategory";

export const KIT_TYPES = ["HATH_PHOOL", "COUPLE_BANDS", "RING_BRACELET_SET", "NECKLACE_EARRING_SET", "NECKLACE_SET", "BRIDAL_SET", "BANGLE_SET", "ANKLET_SET", "CUSTOM_BUNDLE"];

function httpError(msg, status) { const e = new Error(msg); e.statusCode = status; return e; }

export async function saveSpecSet(id, body) {
  const E = await getEngine();
  const spec = body.setSpec;
  if (!spec || typeof spec !== "object" || !Array.isArray(spec.components)) throw httpError("setSpec is required", 400);
  const name = String(body.name || "").trim();
  if (!name) throw httpError("Set name is required", 400);
  const kitType = KIT_TYPES.includes(body.kitType) ? body.kitType : "CUSTOM_BUNDLE";
  const imageProblem = galleryProblem(body.images);
  if (imageProblem) throw httpError(imageProblem, 400);
  const existing = id ? await repo.findWithImageIds(id) : null;
  if (id && !existing) throw httpError("Set not found", 404);

  // component ids must be unique; "follows" must point to an existing component
  const ids = spec.components.map((c) => c.id);
  if (new Set(ids).size !== ids.length) throw httpError("Two components have the same id", 400);

  // The store category follows the set type; a custom bundle keeps whatever it had.
  const storeCat = storeCategoryForSet(kitType, await repo.storeCategories());
  const categoryId = storeCat ? storeCat.id : existing?.categoryId ?? null;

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
    name, kitType, categoryId,
    description: body.description || "", shortDescription: String(body.shortDescription || "").trim().slice(0, 300) || summaryOf(body.description),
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
  const slug = await repo.uniqueSlug(name, id || null);
  const images = cleanGallery(body.images);
  const collectionIds = Array.isArray(body.collectionIds) ? body.collectionIds : [];

  const kit = await repo.saveFromSpec({ id: id || null, fields: { ...fields, slug }, images, collectionIds });

  if (existing) {
    const keep = new Set(images.map((i) => i.publicId).filter(Boolean));
    const drop = existing.images.map((i) => i.publicId).filter((pid) => pid && !keep.has(pid));
    Promise.all(drop.map((pid) => deleteFromCloudinary(pid))).catch((e) => console.error("Cloudinary cleanup:", e.message));
  }
  cache.invalidatePrefix("kits:");
  return { kit, warnings, errors };
}
