import prisma from "../config/database.js";
import { generateUniqueSlug } from "../utils/slug.js";
import { getPagination, getPaginationMeta } from "../utils/pagination.js";
import { cache, cacheKeys } from "../utils/cache.js";
import { deleteFromCloudinary } from "../middleware/upload.js";
import { getEngine } from "../pricing/masterStore.js";
import { publicQuote } from "../pricing/engine.js";

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const num = (v, fallback = 0) => {
  const n = parseFloat(v);
  return isNaN(n) ? fallback : n;
};
class ProductService {
  // Sidebar filter options with how many live products each one has
  async getFacets() {
    const key = "products:facets";
    const hit = cache.get(key);
    if (hit) return hit;
    const live = { isActive: true };
    const countFor = (variantWhere) => prisma.product.count({ where: { ...live, variants: { some: { isActive: true, ...variantWhere } } } });
    const distinct = async (field) => (await prisma.productVariant.findMany({ where: { isActive: true, product: live, [field]: { not: null } }, distinct: [field], select: { [field]: true } })).map((r) => r[field]);

    const [categories, metals, purities, colours, genders, price] = await Promise.all([
      prisma.category.findMany({ where: { isActive: true }, select: { slug: true, name: true, _count: { select: { products: { where: live } } } }, orderBy: { name: "asc" } }),
      distinct("metalType"), distinct("metalPurity"), distinct("metalColor"),
      prisma.product.groupBy({ by: ["gender"], where: { ...live, gender: { not: null } }, _count: { _all: true } }),
      prisma.product.aggregate({ where: live, _min: { basePrice: true }, _max: { basePrice: true } }),
    ]);
    const withCounts = async (field, values) => (await Promise.all(values.map(async (v) => ({ value: v, count: await countFor({ [field]: v }) })))).filter((x) => x.count > 0);
    const purityOrder = (v) => { const n = parseFloat(v); return String(v).includes("K") ? -n : n; };

    const result = {
      categories: categories.map((c) => ({ value: c.slug, label: c.name, count: c._count.products })).filter((c) => c.count > 0),
      metals: (await withCounts("metalType", metals)).sort((a, b) => b.count - a.count),
      purities: (await withCounts("metalPurity", purities)).sort((a, b) => purityOrder(a.value) - purityOrder(b.value)),
      colours: (await withCounts("metalColor", colours)).sort((a, b) => b.count - a.count),
      genders: genders.map((g) => ({ value: g.gender, count: g._count._all })).sort((a, b) => b.count - a.count),
      price: { min: Math.floor(Number(price._min.basePrice) || 0), max: Math.ceil(Number(price._max.basePrice) || 0) },
    };
    cache.set(key, result, 120);
    return result;
  }

  async getAllProducts(query) {
    const cacheKey = cacheKeys.productsList(query);
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    const {
      search,
      category,
      collection,
      minPrice,
      maxPrice,
      metalType,
      metalPurity,
      metalColor,
      stoneType,
      gender,
      size,
      certification,
      isFeatured,
      isBestSeller,
      isNewArrival,
      isActive = "true",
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
        {
          variants: { some: { sku: { contains: term, mode: "insensitive" } } },
        },
      ];
    }

    // every filter takes one value or a comma list ("rings,earrings"): any of them matches
    const list = (v) => (v ? String(v).split(",").map((x) => x.trim()).filter(Boolean) : []);

    const cats = list(category);
    if (cats.length) {
      const found = await prisma.category.findMany({ where: { slug: { in: cats } }, select: { id: true } });
      where.categoryId = { in: found.map((c) => c.id) };
    }

    const cols = list(collection);
    if (cols.length) where.collections = { some: { collection: { slug: { in: cols } } } };

    if (minPrice || maxPrice) {
      where.basePrice = {};
      if (minPrice) where.basePrice.gte = parseFloat(minPrice);
      if (maxPrice) where.basePrice.lte = parseFloat(maxPrice);
    }

    // metal / purity / colour / size are offered per variant — one variant must have all the chosen ones
    const variantWhere = {};
    if (list(metalType).length) variantWhere.metalType = { in: list(metalType) };
    if (list(metalPurity).length) variantWhere.metalPurity = { in: list(metalPurity) };
    if (list(metalColor).length) variantWhere.metalColor = { in: list(metalColor) };
    if (list(size).length) variantWhere.size = { in: list(size) };
    if (Object.keys(variantWhere).length) where.variants = { some: { isActive: true, ...variantWhere } };
    if (list(gender).length) where.gender = { in: list(gender) };
    if (stoneType) where.stoneType = stoneType;
    if (certification) where.certification = certification;
    if (isFeatured === "true") where.isFeatured = true;
    if (isBestSeller === "true") where.isBestSeller = true;
    if (isNewArrival === "true") where.isNewArrival = true;

    const orderBy = this._getOrderBy(sort);
    const { skip, take } = getPagination(page, limit);

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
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
          isActive: true,
          isFeatured: true,
          isBestSeller: true,
          isNewArrival: true,
          metalType: true,
          metalPurity: true,
          metalKarat: true,
          metalNetWeight: true,
          metalWeight: true,
          weight: true,
          stoneWeight: true,
          otherWeight: true,
          grossWeight: true,
          makingChargeModel: true,
          makingChargeValue: true,
          makingChargeMin: true,
          makingChargeMax: true,
          wastagePercent: true,
          isHallmarked: true,
          stoneType: true,
          gender: true,
          category: { select: { id: true, name: true, slug: true } },
          images: {
            where: { isPrimary: true },
            take: 1,
            select: { url: true, altText: true },
          },
          variants: {
            where: { isActive: true },
            take: 1,
            orderBy: { price: "asc" },
            select: {
              id: true,
              sku: true,
              price: true,
              stockQuantity: true,
              size: true,
              imageUrl: true,
              metalNetWeight: true,
              weight: true,
              stoneWeight: true,
              otherWeight: true,
              grossWeight: true,
              makingChargeValue: true,
              wastagePercent: true,
              makingChargeModel: true,
              makingChargeMin: true,
              makingChargeMax: true,
            },
          },
          reviews: { select: { rating: true } },
          _count: { select: { reviews: true, variants: { where: { isActive: true } } } },
        },
      }),
    ]);

    const productsWithRating = products.map((p) => {
      const reviews = p.reviews || [];
      const rating =
        reviews.length > 0
          ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          : 0;
      const { reviews: _r, _count, pricingSpec: _spec, ...rest } = p;
      rest.variantCount = _count?.variants ?? 0;
      const displayPrice = num(rest.basePrice);
      return {
        ...rest,
        rating: parseFloat(rating.toFixed(1)),
        reviewCount: _count?.reviews || 0,
        displayPrice: round2(displayPrice),
        hasCalculatedPrice: true,
        livePricing: true,
      };
    });

    const result = {
      products: productsWithRating,
      meta: getPaginationMeta(total, page, limit),
    };
    cache.set(cacheKey, result, 60);
    return result;
  }

  async getProductBySlug(slug) {
    const cacheKey = cacheKeys.productBySlug(slug);
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: {
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          select: {
            id: true,
            url: true,
            altText: true,
            isPrimary: true,
            sortOrder: true,
          },
        },
        variants: {
          where: { isActive: true },
          include: {
            inventory: { select: { stockQuantity: true, soldQuantity: true } },
          },
          orderBy: { price: "asc" },
        },
        stones: { orderBy: { sortOrder: "asc" } },
        collections: {
          include: {
            collection: { select: { id: true, name: true, slug: true } },
          },
        },
        jewelleryType: true,
        productStyle: true,
        karigar: true,
        returnPolicy: true,
        materialColor: true,
        reviews: {
          orderBy: { createdAt: "desc" },
          take: 20,
          select: {
            id: true,
            rating: true,
            title: true,
            comment: true,
            verifiedPurchase: true,
            createdAt: true,
            user: { select: { id: true, name: true } },
          },
        },
        _count: { select: { reviews: true } },
      },
    });

    if (!product) throw new Error("Product not found");

    const avgRating =
      product.reviews.length > 0
        ? product.reviews.reduce((sum, r) => sum + r.rating, 0) /
          product.reviews.length
        : 0;

    const relatedProducts = await prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        isActive: true,
      },
      take: 4,
      select: {
        id: true,
        name: true,
        slug: true,
        basePrice: true,
        compareAtPrice: true,
        discount: true,
        isNewArrival: true,
        isBestSeller: true,
        category: { select: { name: true, slug: true } },
        images: { where: { isPrimary: true }, take: 1, select: { url: true } },
        variants: {
          where: { isActive: true },
          take: 1,
          orderBy: { price: "asc" },
        },
        reviews: { select: { rating: true } },
        _count: { select: { reviews: true } },
      },
    });

    const relatedWithRating = relatedProducts.map((p) => {
      const rating =
        p.reviews.length > 0
          ? parseFloat(
              (
                p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length
              ).toFixed(1),
            )
          : 0;
      const { reviews: _r, _count, ...rest } = p;
      return { ...rest, rating, reviewCount: _count.reviews };
    });

    // "Complete the look": pieces from OTHER categories that go with this one —
    // first those sharing a collection, then best sellers / featured. One per category.
    const lookSelect = {
      id: true, name: true, slug: true, basePrice: true, compareAtPrice: true, discount: true,
      isNewArrival: true, isBestSeller: true, categoryId: true,
      category: { select: { name: true, slug: true } },
      images: { where: { isPrimary: true }, take: 1, select: { url: true } },
    };
    const colIds = (await prisma.productCollection.findMany({ where: { productId: product.id }, select: { collectionId: true } })).map((c) => c.collectionId);
    const lookBase = { isActive: true, NOT: { categoryId: product.categoryId } };
    const [sameCollection, popular, inSets] = await Promise.all([
      colIds.length
        ? prisma.product.findMany({ where: { ...lookBase, collections: { some: { collectionId: { in: colIds } } } }, take: 12, select: lookSelect })
        : [],
      prisma.product.findMany({ where: lookBase, orderBy: [{ isBestSeller: "desc" }, { isFeatured: "desc" }, { createdAt: "desc" }], take: 12, select: lookSelect }),
      prisma.productKit.findMany({
        where: { isActive: true, components: { some: { productId: product.id } } },
        take: 3,
        select: { id: true, name: true, slug: true, basePrice: true, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } } },
      }),
    ]);
    const seenCat = new Set();
    const completeTheLook = [];
    for (const p of [...sameCollection, ...popular]) {
      if (completeTheLook.length >= 4 || seenCat.has(p.categoryId)) continue;
      seenCat.add(p.categoryId);
      const { categoryId: _c, ...rest } = p;
      completeTheLook.push({ ...rest, displayPrice: round2(num(rest.basePrice)) });
    }
    const partOfSets = inSets.map((k) => ({ id: k.id, name: k.name, slug: k.slug, fromPrice: round2(num(k.basePrice)), image: k.images[0]?.url || null }));

    // Products made with the new form: configurator data from the engine
    let pricing = null;
    if (product.pricingSpec) {
      const E = await getEngine();
      const sp = product.pricingSpec;
      const from = E.fromPriceProduct(sp);
      pricing = { options: E.productOptions(sp), from: from ? from.total : null, quote: publicQuote(E.priceProduct(sp, {})) };
    }

    const result = {
      ...product,
      pricingSpec: undefined,
      pricing,
      variants: product.variants,
      priceBreakdown: null,
      rating: parseFloat(avgRating.toFixed(1)),
      reviewCount: product._count.reviews,
      relatedProducts: relatedWithRating,
      completeTheLook,
      partOfSets,
    };

    cache.set(cacheKey, result, 300);
    return result;
  }

  async getProductById(id) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        variants: { include: { inventory: true }, orderBy: { price: "asc" } },
        stones: { orderBy: { sortOrder: "asc" } },
        collections: { include: { collection: true } },
        jewelleryType: true,
        productStyle: true,
        karigar: true,
        returnPolicy: true,
        materialColor: true,
      },
    });
    if (!product) throw new Error("Product not found");
    return product;
  }

  async getFeaturedProducts(limit = 8) {
    const cached = cache.get(cacheKeys.featuredProducts);
    if (cached) return cached;
    const products = await this._getFlaggedProducts("isFeatured", limit);
    cache.set(cacheKeys.featuredProducts, products, 120);
    return products;
  }

  async getNewArrivals(limit = 8) {
    const cached = cache.get(cacheKeys.newArrivals);
    if (cached) return cached;
    const products = await this._getFlaggedProducts(
      "isNewArrival",
      limit,
      "createdAt",
    );
    cache.set(cacheKeys.newArrivals, products, 120);
    return products;
  }

  async getBestSellers(limit = 8) {
    const cached = cache.get(cacheKeys.bestSellers);
    if (cached) return cached;
    const products = await this._getFlaggedProducts("isBestSeller", limit);
    cache.set(cacheKeys.bestSellers, products, 120);
    return products;
  }

  async _getFlaggedProducts(flag, limit, orderBy = "createdAt") {
    const products = await prisma.product.findMany({
      where: { [flag]: true, isActive: true },
      take: limit,
      orderBy: { [orderBy]: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        basePrice: true,
        compareAtPrice: true,
        discount: true,
        isNewArrival: true,
        isBestSeller: true,
        isFeatured: true,
        metalType: true,
        metalKarat: true,
        metalPurity: true,
        metalNetWeight: true,
        metalWeight: true,
        weight: true,
        stoneWeight: true,
        otherWeight: true,
        makingChargeModel: true,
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
        variants: {
          where: { isActive: true },
          take: 1,
          orderBy: { price: "asc" },
          select: {
            id: true,
            sku: true,
            price: true,
            imageUrl: true,
            metalNetWeight: true,
            weight: true,
            makingChargeValue: true,
            wastagePercent: true,
            makingChargeModel: true,
            makingChargeMin: true,
            makingChargeMax: true,
          },
        },
        reviews: { select: { rating: true } },
        _count: { select: { reviews: true } },
      },
    });

    return products.map((p) => {
      const rating =
        p.reviews.length > 0
          ? parseFloat(
              (
                p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length
              ).toFixed(1),
            )
          : 0;
      const { reviews: _r, _count, pricingSpec: _spec, ...rest } = p;
      const displayPrice = num(rest.basePrice);
      return {
        ...rest,
        rating,
        reviewCount: _count.reviews,
        displayPrice: round2(displayPrice),
        hasCalculatedPrice: true,
        livePricing: true,
      };
    });
  }

  async deleteProduct(id) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new Error("Product not found");
    const result = await prisma.product.update({
      where: { id },
      data: { isActive: false },
    });
    cache.invalidatePrefix("products:");
    return result;
  }

  async hardDeleteProduct(id) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: { images: { select: { publicId: true } } },
    });
    if (!product) throw new Error("Product not found");
    const publicIds = product.images.map((img) => img.publicId).filter(Boolean);
    const result = await prisma.product.delete({ where: { id } });
    Promise.all(publicIds.map((pid) => deleteFromCloudinary(pid))).catch(
      (err) => console.error("Cloudinary cleanup error:", err.message),
    );
    cache.invalidatePrefix("products:");
    return result;
  }

  async toggleProductActive(id) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new Error("Product not found");
    const result = await prisma.product.update({
      where: { id },
      data: { isActive: !product.isActive },
    });
    cache.invalidatePrefix("products:");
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
      case "popularity":
        return { orderItems: { _count: "desc" } };
      case "rating":
        return { reviews: { _count: "desc" } };
      default:
        return { createdAt: "desc" };
    }
  }
}

export default new ProductService();
