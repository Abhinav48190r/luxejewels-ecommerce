import prisma from "../config/database.js";
import { generateUniqueSlug } from "../utils/slug.js";
import { getPagination, getPaginationMeta } from "../utils/pagination.js";
import { cache } from "../utils/cache.js";
import { deleteFromCloudinary } from "../middleware/upload.js";
import { getEngine } from "../pricing/masterStore.js";
import { publicQuote } from "../pricing/engine.js";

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
const GST_RATE = 0.03;
const HALLMARK_FEE = 45;
const DEFAULT_MAKING_PERCENT = 10;

const KIT_TYPE_LABELS = {
  HATH_PHOOL: "hath phool",
  COUPLE_BANDS: "couple bands",
  RING_BRACELET_SET: "ring and bracelet set",
  NECKLACE_EARRING_SET: "necklace and earring set",
  NECKLACE_SET: "necklace set",
  BRIDAL_SET: "bridal set",
  BANGLE_SET: "bangle set",
  ANKLET_SET: "anklet set",
  CUSTOM_BUNDLE: "jewelry bundle",
};

const generateKitDescription = (name, kitType) => {
  const label = KIT_TYPE_LABELS[kitType] || "jewelry kit";
  return `${name} — a beautifully crafted ${label} from LuxeJewels.`;
};

class KitService {
  // ... (getAllKits, getKitBySlug, getKitById, getFeaturedKits, etc. remain exactly same as before)

  async getAllKits(query) {
    const cacheKey = KIT_CACHE_KEYS.kitList(query);
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    const {
      search,
      kitType,
      category,
      collection,
      minPrice,
      maxPrice,
      metalType,
      metalPurity,
      ringCount,
      occasion,
      brand,
      isActive = "true",
      isFeatured,
      isBestSeller,
      isNewArrival,
      isCustomizable,
      sort = "newest",
      page = 1,
      limit = 20,
    } = query;

    const where = {};
    if (isActive === "true") where.isActive = true;
    if (isActive === "false") where.isActive = false;

    if (search) {
      const term = search.trim();
      where.OR = [
        { name: { contains: term, mode: "insensitive" } },
        { brand: { contains: term, mode: "insensitive" } },
        { metalType: { contains: term, mode: "insensitive" } },
        { stoneType: { contains: term, mode: "insensitive" } },
        { shortDescription: { contains: term, mode: "insensitive" } },
      ];
    }

    if (kitType) where.kitType = kitType;
    if (metalType) where.metalType = metalType;
    if (metalPurity) where.metalPurity = metalPurity;
    if (occasion) where.occasion = occasion;
    if (brand) where.brand = brand;
    if (ringCount) where.ringCount = parseInt(ringCount);

    if (category) {
      const cat = await prisma.category.findUnique({
        where: { slug: category },
        select: { id: true },
      });
      if (cat) where.categoryId = cat.id;
    }

    if (collection) {
      where.collections = { some: { collection: { slug: collection } } };
    }

    if (minPrice || maxPrice) {
      where.basePrice = {};
      if (minPrice) where.basePrice.gte = parseFloat(minPrice);
      if (maxPrice) where.basePrice.lte = parseFloat(maxPrice);
    }

    if (isFeatured === "true") where.isFeatured = true;
    if (isBestSeller === "true") where.isBestSeller = true;
    if (isNewArrival === "true") where.isNewArrival = true;
    if (isCustomizable === "true") where.isCustomizable = true;

    const orderBy = this._getOrderBy(sort);
    const { skip, take } = getPagination(page, limit);

    const [total, kits] = await Promise.all([
      prisma.productKit.count({ where }),
      prisma.productKit.findMany({
        where,
        orderBy,
        skip,
        take,
        select: {
          id: true,
          name: true,
          slug: true,
          shortDescription: true,
          basePrice: true,
          compareAtPrice: true,
          discount: true,
          kitType: true,
          ringCount: true,
          chainCount: true,
          isCustomizable: true,
          isFeatured: true,
          isBestSeller: true,
          isNewArrival: true,
          metalType: true,
          metalKarat: true,
          metalPurity: true,
          metalNetWeight: true,
          totalMetalWeight: true,
          stoneWeight: true,
          otherWeight: true,
          makingChargeValue: true,
          wastagePercent: true,
          isHallmarked: true,
          stoneType: true,
          occasion: true,
          totalWeightGrams: true,
          totalCaratWeight: true,
          setSpec: true, // used for parts count only (stripped before sending)
          category: { select: { id: true, name: true, slug: true } },
          images: {
            where: { isPrimary: true },
            take: 1,
            select: { url: true, altText: true },
          },
          components: {
            select: {
              id: true,
              role: true,
              componentName: true,
              componentSize: true,
              metalNetWeight: true,
              componentMetalType: true,
              componentMetalKarat: true,
              makingChargeValue: true,
              wastagePercent: true,
              quantity: true,
            },
          },
          _count: { select: { components: true } },
        },
      }),
    ]);

    const kitsWithPrice = kits.map((kAll) => {
      const { setSpec: _spec, ...k } = kAll;
      return { ...k, partsCount: _spec?.components?.length || 0, customisable: !!_spec?.components?.some((c) => c.optional || Number(c.qty?.max) > Number(c.qty?.min) || (c.sizes || []).length > 1), displayPrice: round2(num(k.basePrice)), hasCalculatedPrice: true, livePricing: true };
    });

    const result = {
      kits: kitsWithPrice,
      meta: getPaginationMeta(total, page, limit),
    };

    cache.set(cacheKey, result, 60);
    return result;
  }

  async getKitBySlug(slug) {
    const cacheKey = KIT_CACHE_KEYS.kitBySlug(slug);
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    const kit = await prisma.productKit.findUnique({
      where: { slug },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        collections: {
          include: {
            collection: { select: { id: true, name: true, slug: true } },
          },
        },
        stones: {
          where: { kitComponentId: null },
          orderBy: { sortOrder: "asc" },
        },
        components: {
          orderBy: [{ fingerSlot: "asc" }, { sortOrder: "asc" }],
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                shortDescription: true,
                basePrice: true,
                metalType: true,
                metalPurity: true,
                stoneType: true,
                images: {
                  where: { isPrimary: true },
                  take: 1,
                  select: { url: true },
                },
              },
            },
            variant: {
              select: {
                id: true,
                sku: true,
                price: true,
                size: true,
                stockQuantity: true,
              },
            },
            stones: { orderBy: { sortOrder: "asc" } },
          },
        },
      },
    });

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
    const kit = await prisma.productKit.findUnique({
      where: { id },
      include: {
        category: true,
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        collections: { include: { collection: true } },
        stones: {
          where: { kitComponentId: null },
          orderBy: { sortOrder: "asc" },
        },
        components: {
          orderBy: [{ fingerSlot: "asc" }, { sortOrder: "asc" }],
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                basePrice: true,
                images: {
                  where: { isPrimary: true },
                  take: 1,
                  select: { url: true },
                },
              },
            },
            variant: {
              select: { id: true, sku: true, price: true, size: true },
            },
            stones: { orderBy: { sortOrder: "asc" } },
          },
        },
      },
    });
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
    const kits = await this._getFlaggedKits("isNewArrival", limit, "createdAt");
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

  async _getFlaggedKits(flag, limit, orderBy = "createdAt") {
    const kits = await prisma.productKit.findMany({
      where: { [flag]: true, isActive: true },
      take: limit,
      orderBy: { [orderBy]: "desc" },
      select: {
        setSpec: true,
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        basePrice: true,
        compareAtPrice: true,
        discount: true,
        kitType: true,
        ringCount: true,
        isFeatured: true,
        isBestSeller: true,
        isNewArrival: true,
        metalType: true,
        metalKarat: true,
        metalPurity: true,
        metalNetWeight: true,
        totalMetalWeight: true,
        makingChargeValue: true,
        wastagePercent: true,
        isHallmarked: true,
        stoneType: true,
        category: { select: { name: true, slug: true } },
        images: {
          where: { isPrimary: true },
          take: 1,
          select: { url: true, altText: true },
        },
        _count: { select: { components: true } },
      },
    });

    return kits.map(({ setSpec: _spec, ...k }) => ({ ...k, partsCount: _spec?.components?.length || 0, customisable: !!_spec?.components?.some((c) => c.optional || Number(c.qty?.max) > Number(c.qty?.min) || (c.sizes || []).length > 1), displayPrice: round2(num(k.basePrice)), hasCalculatedPrice: true, livePricing: true }));
  }

  async deleteKit(id) {
    const kit = await prisma.productKit.findUnique({ where: { id } });
    if (!kit) throw new Error("Kit not found");
    const result = await prisma.productKit.update({
      where: { id },
      data: { isActive: false },
    });
    cache.invalidatePrefix("kits:");
    return result;
  }

  async hardDeleteKit(id) {
    const kit = await prisma.productKit.findUnique({
      where: { id },
      include: { images: { select: { publicId: true } } },
    });
    if (!kit) throw new Error("Kit not found");
    const publicIds = kit.images.map((img) => img.publicId).filter(Boolean);
    const result = await prisma.productKit.delete({ where: { id } });
    Promise.all(publicIds.map((pid) => deleteFromCloudinary(pid))).catch(
      (err) => console.error("Cloudinary cleanup error:", err.message),
    );
    cache.invalidatePrefix("kits:");
    return result;
  }

  async toggleKitActive(id) {
    const kit = await prisma.productKit.findUnique({ where: { id } });
    if (!kit) throw new Error("Kit not found");
    const result = await prisma.productKit.update({
      where: { id },
      data: { isActive: !kit.isActive },
    });
    cache.invalidatePrefix("kits:");
    return result;
  }

  _getOrderBy(sort) {
    switch (sort) {
      case "oldest":
        return { createdAt: "asc" };
      case "price-asc":
        return { basePrice: "asc" };
      case "price-desc":
        return { basePrice: "desc" };
      case "name-asc":
        return { name: "asc" };
      case "name-desc":
        return { name: "desc" };
      case "ring-count-asc":
        return { ringCount: "asc" };
      case "ring-count-desc":
        return { ringCount: "desc" };
      default:
        return { createdAt: "desc" };
    }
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
