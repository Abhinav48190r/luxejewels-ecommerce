import prisma from "../config/database.js";

class WishlistService {
  async getWishlist(userId) {
    try {
      const wishlistItems = await prisma.wishlistItem.findMany({
        where: { userId },
        include: {
          product: {
            include: {
              images: {
                where: { isPrimary: true },
                take: 1,
              },
              category: true,
              _count: {
                select: { reviews: true },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return wishlistItems.map((item) => ({
        id: item.id,
        createdAt: item.createdAt,
        product: {
          id: item.product.id,
          name: item.product.name,
          slug: item.product.slug,
          price: item.product.basePrice,
          image: item.product.images[0]?.url,
          category: item.product.category,
          rating:
            item.product.reviews?.length > 0
              ? item.product.reviews.reduce((sum, r) => sum + r.rating, 0) /
                item.product.reviews.length
              : 0,
          reviewCount: item.product._count?.reviews || 0,
        },
      }));
    } catch (error) {
      console.error("Error in getWishlist:", error);
      throw error;
    }
  }

  async addToWishlist(userId, productId) {
    // Check if product exists
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        isActive: true,
      },
    });

    if (!product) {
      throw new Error("Product not found");
    }

    // Check if already in wishlist
    const existingItem = await prisma.wishlistItem.findFirst({
      where: {
        userId,
        productId,
      },
    });

    if (existingItem) {
      throw new Error("Product already in wishlist");
    }

    return await prisma.wishlistItem.create({
      data: {
        userId,
        productId,
      },
    });
  }

  async removeFromWishlist(userId, itemId) {
    const item = await prisma.wishlistItem.findFirst({
      where: {
        id: itemId,
        userId,
      },
    });

    if (!item) {
      throw new Error("Wishlist item not found");
    }

    await prisma.wishlistItem.delete({
      where: { id: itemId },
    });

    return { message: "Item removed from wishlist" };
  }

  async moveToCart(userId, itemId) {
    const item = await prisma.wishlistItem.findFirst({
      where: {
        id: itemId,
        userId,
      },
      include: {
        product: true,
      },
    });

    if (!item) {
      throw new Error("Wishlist item not found");
    }

    // Add to cart
    const cartItem = await prisma.cartItem.create({
      data: {
        userId,
        productId: item.productId,
        quantity: 1,
      },
    });

    // Remove from wishlist
    await prisma.wishlistItem.delete({
      where: { id: itemId },
    });

    return cartItem;
  }
}

export default new WishlistService();
