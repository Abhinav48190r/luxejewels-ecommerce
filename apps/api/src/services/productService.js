import { productRepository as repo } from "../repositories/productRepository.ts";
import { getPagination, getPaginationMeta } from "../utils/pagination.js";
import { cache, cacheKeys } from "../utils/cache.js";
import { deleteFromCloudinary } from "../middleware/upload.js";
import { getEngine } from "../pricing/masterStore.js";
import { publicQuote } from "@luxe/shared/pricing/engine";
import { stockState } from "@luxe/shared/catalogue";
import { formStock, rowsByKey } from "../pricing/productSpecService.js";
import { deliveryOf, levelOf } from "./deliveryService.js";
import settingsService from "./settingsService.js";

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const num = (v, fallback = 0) => {
  const n = parseFloat(v);
  return isNaN(n) ? fallback : n;
};
const averageOf = (reviews) => (reviews.length > 0 ? parseFloat((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)) : 0);

class ProductService {
  // Sidebar filter options with how many live products each one has
  async getFacets() {
    const key = "products:facets";
    const hit = cache.get(key);
    if (hit) return hit;
    const { categories, metals, purities, colours, price } = await repo.facets();
    const withCounts = async (field, values) =>
      (await Promise.all(values.map(async (v) => ({ value: v, count: await repo.countWithVariant(field, v) })))).filter((x) => x.count > 0);
    const purityOrder = (v) => { const n = parseFloat(v); return String(v).includes("K") ? -n : n; };

    const result = {
      // a rule category (for / occasion) counts the products its rule lists, not the ones filed under it
      categories: (await Promise.all(categories.map(async (c) => ({ value: c.slug, label: c.name,
        count: c.gender || c.occasion ? await repo.countMatching({ category: c.slug }) : c._count.products })))).filter((c) => c.count > 0),
      metals: (await withCounts("metalType", metals)).sort((a, b) => b.count - a.count),
      purities: (await withCounts("metalPurity", purities)).sort((a, b) => purityOrder(a.value) - purityOrder(b.value)),
      colours: (await withCounts("metalColor", colours)).sort((a, b) => b.count - a.count),
      price: { min: Math.floor(Number(price._min.basePrice) || 0), max: Math.ceil(Number(price._max.basePrice) || 0) },
      ...(await this.#specFacets()),
    };
    cache.set(key, result, 120);
    return result;
  }

  // Stone, occasion and ready-to-ship options, counted with the same rules as the listing filters
  async #specFacets() {
    const E = await getEngine();
    const stoneTypes = (E.M.stones?.types || []).filter((t) => t.on !== false);
    const stones = (await Promise.all([...stoneTypes, { id: "nd", name: "Natural diamond" }].map(async (t) => ({ value: t.id, label: t.name, count: await repo.countMatching({ stone: t.id }) }))))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);
    // In the order of the Master Panel's catalogue lists; values no longer in the list come last
    const inListOrder = (options, list = []) => {
      const rank = (v) => (list.includes(v) ? list.indexOf(v) : list.length);
      return options.sort((a, b) => rank(a.value) - rank(b.value) || a.value.localeCompare(b.value));
    };
    const occasions = inListOrder((await repo.occasionCounts()).map((r) => ({ value: r.occasion, count: Number(r.count) })), E.M.lists?.occasions);
    const genders = inListOrder((await repo.genderCounts()).map((r) => ({ value: r.gender, count: Number(r.count) })), E.M.lists?.genders);
    const readyToShip = await repo.countMatching({ readyToShip: "true" });
    return { stones, occasions, genders, readyToShip };
  }

  async getAllProducts(query) {
    const cacheKey = cacheKeys.productsList(query);
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    const { page = 1, limit = 20 } = query;
    const { skip, take } = getPagination(page, limit);
    // a cursor is the last product id of the previous page (cuid: letters and digits)
    const cursor = typeof query.cursor === "string" && /^[a-z0-9]{1,40}$/i.test(query.cursor) ? query.cursor : null;
    const { total, items: products, nextCursor } = await repo.listPage(query, skip, take, cursor);
    const stock = await repo.stockStates(products.map((p) => p.id));

    const productsWithRating = products.map((p) => {
      const { reviews: _r, _count, pricingSpec: _spec, ...rest } = p;
      rest.variantCount = _count?.variants ?? 0;
      const displayPrice = num(rest.basePrice);
      return {
        ...rest,
        rating: averageOf(p.reviews || []),
        reviewCount: _count?.reviews || 0,
        displayPrice: round2(displayPrice),
        hasCalculatedPrice: true,
        livePricing: true,
        stock: stock[p.id] ?? "out",
      };
    });

    const result = {
      products: productsWithRating,
      meta: { ...getPaginationMeta(total, page, limit), nextCursor },
    };
    cache.set(cacheKey, result, 60);
    return result;
  }

  async getProductBySlug(slug) {
    const cacheKey = cacheKeys.productBySlug(slug);
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    const product = await repo.findBySlug(slug);

    if (!product) throw new Error("Product not found");

    const relatedProducts = await repo.related(product.categoryId, product.id);

    const relatedWithRating = relatedProducts.map((p) => {
      const rating = averageOf(p.reviews);
      const { reviews: _r, _count, ...rest } = p;
      return { ...rest, rating, reviewCount: _count.reviews };
    });

    // "Complete the look": pieces from OTHER categories that go with this one —
    // first those sharing a collection, then best sellers / featured. One per category.
    const { candidates, inSets } = await repo.lookAndSets(product.id, product.categoryId);
    const seenCat = new Set();
    const completeTheLook = [];
    for (const p of candidates) {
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
      const { shipping } = await settingsService.get();
      const rows = rowsByKey(E, product);
      const levels = E.physVariants(sp).filter((v) => !v.off).map((v) => ({ ...v, level: levelOf(rows[v.key]) }));
      const soldOut = levels.filter((v) => stockState(v.level) === "out").map((v) => v.key);
      let q = E.priceProduct(sp, {});
      // open on a ready piece if there is one (the listing card says "Ready to ship"), in the usual
      // metal and colour when possible; otherwise on one that can be ordered
      const isReady = (v) => stockState(v.level) === "ready";
      const usual = q.selection || {};
      const inUsual = (v) => `${v.mid}:${v.k}` === usual.v && v.col === usual.col;
      const current = levels.find((v) => v.key === q.variantKey);
      const open = (current && isReady(current) && current)
        || levels.find((v) => isReady(v) && inUsual(v)) || levels.find(isReady)
        || (!soldOut.includes(q.variantKey) && current) || levels.find((v) => !soldOut.includes(v.key));
      if (open && open.key !== q.variantKey) q = E.priceProduct(sp, { v: `${open.mid}:${open.k}`, col: open.col, sz: open.sz });
      const delivery = q.error ? null : deliveryOf(levelOf(rows[q.variantKey]), sp, shipping);
      pricing = { options: E.productOptions(sp), from: from ? from.total : null, soldOut, quote: { ...publicQuote(q), delivery } };
    }

    const result = {
      ...product,
      pricingSpec: undefined,
      gender: product.pricingSpec?.gender?.length ? product.pricingSpec.gender.join(", ") : product.gender,
      pricing,
      variants: product.variants,
      priceBreakdown: null,
      rating: averageOf(product.reviews),
      reviewCount: product._count.reviews,
      relatedProducts: relatedWithRating,
      completeTheLook,
      partOfSets,
    };

    cache.set(cacheKey, result, 300);
    return result;
  }

  async getProductById(id) {
    const product = await repo.findForEditor(id);
    if (!product) throw new Error("Product not found");
    return { ...product, formStock: await formStock(product) };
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
    const products = await this._getFlaggedProducts("isNewArrival", limit);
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

  async _getFlaggedProducts(flag, limit) {
    const products = await repo.flagged(flag, limit);

    return products.map((p) => {
      const rating = averageOf(p.reviews);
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
    const product = await repo.findById(id);
    if (!product) throw new Error("Product not found");
    const result = await repo.updateFlags(id, { isActive: false });
    cache.invalidatePrefix("products:");
    return result;
  }

  async hardDeleteProduct(id) {
    const product = await repo.findWithImageIds(id);
    if (!product) throw new Error("Product not found");
    const publicIds = product.images.map((img) => img.publicId).filter(Boolean);
    const result = await repo.remove(id);
    repo.unusedImageIds(publicIds).then((ids) => Promise.all(ids.map((pid) => deleteFromCloudinary(pid)))).catch(
      (err) => console.error("Cloudinary cleanup error:", err.message),
    );
    cache.invalidatePrefix("products:");
    return result;
  }

  async toggleProductActive(id) {
    const product = await repo.findById(id);
    if (!product) throw new Error("Product not found");
    const result = await repo.updateFlags(id, { isActive: !product.isActive });
    cache.invalidatePrefix("products:");
    return result;
  }
}

export default new ProductService();
