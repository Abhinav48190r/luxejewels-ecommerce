import { wishlistRepository as repo } from "../repositories/wishlistRepository.ts";
import cartService from "./cartService.js";

const httpErr = (m, status) => { const e = new Error(m); e.statusCode = status; return e; };

const kitCard = (k) => ({ id: k.id, name: k.name, slug: k.slug, kitType: k.kitType, image: k.images[0]?.url || null, images: k.images, category: k.category, basePrice: k.basePrice, displayPrice: k.basePrice, isActive: k.isActive, livePricing: true });
const productCard = (p) => ({
  id: p.id, name: p.name, slug: p.slug, price: p.basePrice, basePrice: p.basePrice, displayPrice: p.basePrice,
  image: p.images[0]?.url || null, images: p.images, category: p.category, isActive: p.isActive, livePricing: true,
  reviewCount: p._count?.reviews || 0,
});

// A guest's wishlist lives in the browser as product and set ids; this caps what one request may carry.
export const GUEST_WISHLIST_MAX = 50;
const idList = (v, field) => {
  if (v == null) return [];
  if (!Array.isArray(v) || v.some((x) => typeof x !== "string" || !x || x.length > 64)) throw httpErr(`${field} must be a list of ids`, 400);
  const out = [...new Set(v)];
  if (out.length > GUEST_WISHLIST_MAX) throw httpErr(`Up to ${GUEST_WISHLIST_MAX} ${field === "kitIds" ? "sets" : "pieces"} at a time`, 400);
  return out;
};

// Wishlist holds products and sets (hathphool, bridal sets…).
class WishlistService {
  async getWishlist(userId) {
    const rows = await repo.listOf(userId);

    return rows
      .filter((r) => r.product || r.kit)
      .map((r) => (r.kit
        ? { id: r.id, type: "KIT", createdAt: r.createdAt, kit: kitCard(r.kit), product: null }
        : { id: r.id, type: "PRODUCT", createdAt: r.createdAt, product: productCard(r.product), kit: null }));
  }

  // Cards for a guest's saved ids, in the order given. Hidden or deleted pieces are left out.
  async guestItems({ productIds, kitIds } = {}) {
    const pIds = idList(productIds, "productIds");
    const kIds = idList(kitIds, "kitIds");
    const [products, kits] = await Promise.all([repo.liveProducts(pIds), repo.liveKits(kIds)]);
    const pById = new Map(products.map((p) => [p.id, p]));
    const kById = new Map(kits.map((k) => [k.id, k]));
    return [
      ...pIds.filter((id) => pById.has(id)).map((id) => ({ id, type: "PRODUCT", product: productCard(pById.get(id)), kit: null })),
      ...kIds.filter((id) => kById.has(id)).map((id) => ({ id, type: "KIT", kit: kitCard(kById.get(id)), product: null })),
    ];
  }

  // On sign-in the browser's list joins the account's. Already-saved and hidden pieces are skipped.
  async merge(userId, { productIds, kitIds } = {}) {
    const pIds = idList(productIds, "productIds");
    const kIds = idList(kitIds, "kitIds");
    const [products, kits] = await Promise.all([repo.liveProducts(pIds), repo.liveKits(kIds)]);
    const { count } = await repo.saveMany(userId, [...products.map((p) => ({ productId: p.id })), ...kits.map((k) => ({ kitId: k.id }))]);
    return { added: count, skipped: pIds.length + kIds.length - count, items: await this.getWishlist(userId) };
  }

  async addToWishlist(userId, { productId = null, kitId = null } = {}) {
    if (!productId && !kitId) throw httpErr("productId or kitId is required", 400);
    if (kitId) {
      if (!(await repo.activeKitExists(kitId))) throw httpErr("Set not found", 404);
      return (await repo.findSaved(userId, { kitId })) || repo.save(userId, { kitId });
    }
    if (!(await repo.activeProductExists(productId))) throw httpErr("Product not found", 404);
    // already saved is fine — saving twice should not be an error for the shopper
    return (await repo.findSaved(userId, { productId })) || repo.save(userId, { productId });
  }

  // id may be the wishlist row id, or the product / set id (what a product card knows)
  async removeFromWishlist(userId, id) {
    const item = await repo.findByAnyId(userId, id);
    if (!item) throw httpErr("Wishlist item not found", 404);
    await repo.remove(item.id);
    return { message: "Item removed from wishlist" };
  }

  // Adds the piece to the bag with its default options, then removes it from the wishlist
  async moveToCart(userId, id) {
    const item = await repo.findByAnyId(userId, id);
    if (!item) throw httpErr("Wishlist item not found", 404);
    const cartItem = await cartService.addToCart(userId, item.productId, null, 1, item.kitId, null);
    await repo.remove(item.id);
    return cartItem;
  }
}

export default new WishlistService();
