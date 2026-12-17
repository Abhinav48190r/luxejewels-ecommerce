import { kitRepository as repo } from "../repositories/kitRepository.ts";
import { getPagination, getPaginationMeta } from "../utils/pagination.js";
import { cache } from "../utils/cache.js";
import { deleteFromCloudinary } from "../middleware/upload.js";
import { getEngine } from "../pricing/masterStore.js";
import { publicQuote } from "@luxe/shared/pricing/engine";

const KIT_CACHE_KEYS = {
  kitList: (query) => `kits:list:${JSON.stringify(query)}`,
  kitBySlug: (slug) => `kits:slug:${slug}`,
  featured: "kits:featured",
  newArrivals: "kits:new-arrivals",
  bestSellers: "kits:best-sellers",
};

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const num = (v, fallback = 0) => {
  const n = parseFloat(v);
  return isNaN(n) ? fallback : n;
};

// what a card shows: parts count, whether the set can be configured, and the price (setSpec itself is not sent)
const toCard = ({ setSpec: spec, ...k }) => ({
  ...k,
  partsCount: spec?.components?.length || 0,
  customisable: !!spec?.components?.some((c) => c.optional || Number(c.qty?.max) > Number(c.qty?.min) || (c.sizes || []).length > 1),
  displayPrice: round2(num(k.basePrice)),
  hasCalculatedPrice: true,
  livePricing: true,
});

class KitService {
  async getAllKits(query) {
    const cacheKey = KIT_CACHE_KEYS.kitList(query);
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    const { page = 1, limit = 20 } = query;
    const { skip, take } = getPagination(page, limit);
    const [total, kits] = await repo.listPage(query, skip, take);

    const result = {
      kits: kits.map(toCard),
      meta: getPaginationMeta(total, page, limit),
    };

    cache.set(cacheKey, result, 60);
    return result;
  }

  async getKitBySlug(slug) {
    const cacheKey = KIT_CACHE_KEYS.kitBySlug(slug);
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    const kit = await repo.findBySlug(slug);

    if (!kit) throw new Error("Kit not found");

    const groupedComponents = this._groupComponents(kit.components);
    // Sets made with the new form: configurator data from the engine
    let pricing = null;
    if (kit.setSpec) {
      const E = await getEngine();
      const from = E.fromPriceSet(kit.setSpec);
      pricing = { options: E.setOptions(kit.setSpec), from: from ? from.total : null, quote: publicQuote(E.priceSet(kit.setSpec, {})) };
    }

    const result = {
      ...kit,
      setSpec: undefined,
      pricing,
      groupedComponents,
      priceBreakdown: null,
    };

    cache.set(cacheKey, result, 300);
    return result;
  }

  async getKitById(id) {
    const kit = await repo.findForEditor(id);
    if (!kit) throw new Error("Kit not found");
    return kit;
  }

  async getFeaturedKits(limit = 8) {
    const cached = cache.get(KIT_CACHE_KEYS.featured);
    if (cached) return cached;
    const kits = await this._getFlaggedKits("isFeatured", limit);
    cache.set(KIT_CACHE_KEYS.featured, kits, 120);
    return kits;
  }

  async getNewArrivalKits(limit = 8) {
    const cached = cache.get(KIT_CACHE_KEYS.newArrivals);
    if (cached) return cached;
    const kits = await this._getFlaggedKits("isNewArrival", limit);
    cache.set(KIT_CACHE_KEYS.newArrivals, kits, 120);
    return kits;
  }

  async getBestSellerKits(limit = 8) {
    const cached = cache.get(KIT_CACHE_KEYS.bestSellers);
    if (cached) return cached;
    const kits = await this._getFlaggedKits("isBestSeller", limit);
    cache.set(KIT_CACHE_KEYS.bestSellers, kits, 120);
    return kits;
  }

  async _getFlaggedKits(flag, limit) {
    return (await repo.flagged(flag, limit)).map(toCard);
  }

  async deleteKit(id) {
    const kit = await repo.findById(id);
    if (!kit) throw new Error("Kit not found");
    const result = await repo.setActive(id, false);
    cache.invalidatePrefix("kits:");
    return result;
  }

  async hardDeleteKit(id) {
    const kit = await repo.findWithImageIds(id);
    if (!kit) throw new Error("Kit not found");
    const publicIds = kit.images.map((img) => img.publicId).filter(Boolean);
    const result = await repo.remove(id);
    Promise.all(publicIds.map((pid) => deleteFromCloudinary(pid))).catch(
      (err) => console.error("Cloudinary cleanup error:", err.message),
    );
    cache.invalidatePrefix("kits:");
    return result;
  }

  async toggleKitActive(id) {
    const kit = await repo.findById(id);
    if (!kit) throw new Error("Kit not found");
    const result = await repo.setActive(id, !kit.isActive);
    cache.invalidatePrefix("kits:");
    return result;
  }

  _groupComponents(components) {
    const groups = {};
    for (const c of components) {
      const key = c.groupIdentifier || `_ungrouped-${c.id}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(c);
    }
    for (const key of Object.keys(groups)) {
      groups[key].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    }
    return groups;
  }
}

export default new KitService();
