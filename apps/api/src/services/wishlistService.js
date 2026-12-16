import prisma from "../config/database.js";
import cartService from "./cartService.js";

const httpErr = (m, status) => { const e = new Error(m); e.statusCode = status; return e; };
const firstImage = { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 };

// Wishlist holds products and sets (hathphool, bridal sets…).
class WishlistService {
  async getWishlist(userId) {
    const rows = await prisma.wishlistItem.findMany({
      where: { userId },
      include: {
        product: { include: { images: firstImage, category: true, _count: { select: { reviews: true } } } },
        kit: { include: { images: firstImage, category: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return rows
      .filter((r) => r.product || r.kit)
      .map((r) => {
        if (r.kit) {
          const k = r.kit;
          return {
            id: r.id, type: "KIT", createdAt: r.createdAt,
            kit: { id: k.id, name: k.name, slug: k.slug, kitType: k.kitType, image: k.images[0]?.url || null, images: k.images, category: k.category, basePrice: k.basePrice, displayPrice: k.basePrice, isActive: k.isActive, livePricing: true },
            product: null,
          };
        }
        const p = r.product;
        return {
          id: r.id, type: "PRODUCT", createdAt: r.createdAt,
          product: {
            id: p.id, name: p.name, slug: p.slug, price: p.basePrice, basePrice: p.basePrice, displayPrice: p.basePrice,
            image: p.images[0]?.url || null, images: p.images, category: p.category, isActive: p.isActive, livePricing: true,
            reviewCount: p._count?.reviews || 0,
          },
          kit: null,
        };
      });
  }

  async addToWishlist(userId, { productId = null, kitId = null } = {}) {
    if (!productId && !kitId) throw httpErr("productId or kitId is required", 400);
    if (kitId) {
      const kit = await prisma.productKit.findFirst({ where: { id: kitId, isActive: true }, select: { id: true } });
      if (!kit) throw httpErr("Set not found", 404);
      const existing = await prisma.wishlistItem.findFirst({ where: { userId, kitId } });
      return existing || prisma.wishlistItem.create({ data: { userId, kitId } });
    }
    const product = await prisma.product.findFirst({ where: { id: productId, isActive: true }, select: { id: true } });
    if (!product) throw httpErr("Product not found", 404);
    // already saved is fine — saving twice should not be an error for the shopper
    const existing = await prisma.wishlistItem.findFirst({ where: { userId, productId } });
    return existing || prisma.wishlistItem.create({ data: { userId, productId } });
  }

  // id may be the wishlist row id, or the product / set id (what a product card knows)
  async removeFromWishlist(userId, id) {
    const item = await prisma.wishlistItem.findFirst({
      where: { userId, OR: [{ id }, { productId: id }, { kitId: id }] },
    });
    if (!item) throw httpErr("Wishlist item not found", 404);
    await prisma.wishlistItem.delete({ where: { id: item.id } });
    return { message: "Item removed from wishlist" };
  }

  // Adds the piece to the bag with its default options, then removes it from the wishlist
  async moveToCart(userId, id) {
    const item = await prisma.wishlistItem.findFirst({
      where: { userId, OR: [{ id }, { productId: id }, { kitId: id }] },
    });
    if (!item) throw httpErr("Wishlist item not found", 404);
    const cartItem = await cartService.addToCart(userId, item.productId, null, 1, item.kitId, null);
    await prisma.wishlistItem.delete({ where: { id: item.id } });
    return cartItem;
  }
}

export default new WishlistService();
