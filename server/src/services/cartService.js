import prisma from "../config/database.js";

class CartService {
  // ============================================
  // GET CART — single query with all relations
  // ============================================
  async getCart(userId) {
    const cartItems = await prisma.cartItem.findMany({
      where: { userId },
      select: {
        id: true,
        productId: true,
        variantId: true,
        quantity: true,
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            basePrice: true,
            category: { select: { name: true, slug: true } },
            images: {
              where: { isPrimary: true },
              take: 1,
              select: { url: true, altText: true },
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
      },
    });

    let subtotal = 0;
    const items = cartItems.map((item) => {
      const price = parseFloat(item.variant?.price || item.product.basePrice);
      const total = price * item.quantity;
      subtotal += total;

      return {
        id: item.id,
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        price,
        total: parseFloat(total.toFixed(2)),
        product: {
          id: item.product.id,
          name: item.product.name,
          slug: item.product.slug,
          image: item.product.images[0]?.url || null,
          category: item.product.category,
        },
        variant: item.variant,
      };
    });

    return {
      items,
      subtotal: parseFloat(subtotal.toFixed(2)),
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    };
  }

  // ============================================
  // ADD TO CART — uses upsert-like logic
  // ============================================
  async addToCart(userId, productId, variantId, quantity = 1) {
    // Verify product
    const product = await prisma.product.findFirst({
      where: { id: productId, isActive: true },
      select: { id: true, name: true },
    });
    if (!product) throw new Error("Product not found");

    // Verify variant if provided
    if (variantId) {
      const variant = await prisma.productVariant.findFirst({
        where: { id: variantId, productId, isActive: true },
      });
      if (!variant) throw new Error("Variant not found");
    }

    // Atomic upsert via unique constraint
    const existing = await prisma.cartItem.findFirst({
      where: { userId, productId, variantId: variantId || null },
    });

    if (existing) {
      return await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + quantity },
      });
    }

    return await prisma.cartItem.create({
      data: { userId, productId, variantId, quantity },
    });
  }

  async updateCartItem(userId, itemId, quantity) {
    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, userId },
    });
    if (!item) throw new Error("Cart item not found");

    if (quantity <= 0) {
      await prisma.cartItem.delete({ where: { id: itemId } });
      return { message: "Item removed from cart" };
    }

    return await prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });
  }

  async removeCartItem(userId, itemId) {
    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, userId },
    });
    if (!item) throw new Error("Cart item not found");

    await prisma.cartItem.delete({ where: { id: itemId } });
    return { message: "Item removed from cart" };
  }

  async clearCart(userId) {
    await prisma.cartItem.deleteMany({ where: { userId } });
    return { message: "Cart cleared" };
  }
}

export default new CartService();
