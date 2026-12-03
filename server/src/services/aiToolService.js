import prisma from "../config/database.js";

class AiToolService {
  // ============================================
  // PRODUCT SEARCH
  // ============================================
  async searchProducts({ query, limit = 5, category, minPrice, maxPrice }) {
    if (!query || query.trim().length < 2) {
      throw new Error("Search query must be at least 2 characters");
    }

    const term = query.trim();
    const where = {
      isActive: true,
      OR: [
        { name: { contains: term, mode: "insensitive" } },
        { brand: { contains: term, mode: "insensitive" } },
        { shortDescription: { contains: term, mode: "insensitive" } },
        { metalType: { contains: term, mode: "insensitive" } },
        { stoneType: { contains: term, mode: "insensitive" } },
      ],
    };

    if (category) {
      where.category = { slug: category };
    }

    if (minPrice || maxPrice) {
      where.basePrice = {};
      if (minPrice) where.basePrice.gte = parseFloat(minPrice);
      if (maxPrice) where.basePrice.lte = parseFloat(maxPrice);
    }

    const products = await prisma.product.findMany({
      where,
      take: Math.min(parseInt(limit) || 5, 10),
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        basePrice: true,
        compareAtPrice: true,
        discount: true,
        metalType: true,
        stoneType: true,
        category: { select: { name: true, slug: true } },
        images: {
          where: { isPrimary: true },
          take: 1,
          select: { url: true },
        },
      },
    });

    return {
      count: products.length,
      products: products.map((p) => ({
        id: p.id,
        name: p.name,
        url: `/products/${p.slug}`,
        price: parseFloat(p.basePrice),
        compareAtPrice: p.compareAtPrice ? parseFloat(p.compareAtPrice) : null,
        discount: p.discount || 0,
        metal: p.metalType,
        stone: p.stoneType,
        category: p.category?.name,
        image: p.images?.[0]?.url || null,
        shortDescription: p.shortDescription,
      })),
    };
  }

  // ============================================
  // PRODUCT RECOMMENDATION
  // ============================================
  async recommendProducts({ category, minPrice, maxPrice, limit = 5 }) {
    const where = { isActive: true };

    if (category) where.category = { slug: category };
    if (minPrice || maxPrice) {
      where.basePrice = {};
      if (minPrice) where.basePrice.gte = parseFloat(minPrice);
      if (maxPrice) where.basePrice.lte = parseFloat(maxPrice);
    }

    const products = await prisma.product.findMany({
      where,
      take: Math.min(parseInt(limit) || 5, 10),
      orderBy: [
        { isBestSeller: "desc" },
        { isFeatured: "desc" },
        { createdAt: "desc" },
      ],
      select: {
        id: true,
        name: true,
        slug: true,
        basePrice: true,
        shortDescription: true,
        category: { select: { name: true, slug: true } },
        images: { where: { isPrimary: true }, take: 1, select: { url: true } },
        reviews: { select: { rating: true } },
        _count: { select: { reviews: true } },
      },
    });

    return {
      count: products.length,
      products: products.map((p) => {
        const rating =
          p.reviews.length > 0
            ? parseFloat(
                (
                  p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length
                ).toFixed(1),
              )
            : 0;
        return {
          id: p.id,
          name: p.name,
          url: `/products/${p.slug}`,
          price: parseFloat(p.basePrice),
          rating,
          reviewCount: p._count.reviews,
          category: p.category?.name,
          image: p.images?.[0]?.url || null,
          shortDescription: p.shortDescription,
        };
      }),
    };
  }

  // ============================================
  // ORDER LOOKUP (requires email + order number)
  // ============================================
  async lookupOrder({ orderNumber, email }) {
    if (!orderNumber || !email) {
      throw new Error("Both order number and email are required for security");
    }

    const order = await prisma.order.findFirst({
      where: {
        orderNumber: orderNumber.trim(),
        user: { email: email.trim().toLowerCase() },
      },
      include: {
        orderItems: {
          select: {
            productName: true,
            variantSku: true,
            quantity: true,
            price: true,
            total: true,
          },
        },
        shippingInfo: true,
        statusHistory: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
      },
    });

    if (!order) {
      return {
        found: false,
        message:
          "No order found with that number and email. Please double-check both.",
      };
    }

    return {
      found: true,
      order: {
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        total: parseFloat(order.total),
        subtotal: parseFloat(order.subtotal),
        tax: parseFloat(order.tax),
        shippingFee: parseFloat(order.shippingFee),
        discount: parseFloat(order.discount),
        items: order.orderItems.map((i) => ({
          name: i.productName,
          sku: i.variantSku,
          quantity: i.quantity,
          price: parseFloat(i.price),
          total: parseFloat(i.total),
        })),
        tracking: order.shippingInfo
          ? {
              company: order.shippingInfo.trackingCompany,
              number: order.shippingInfo.trackingNumber,
              url: order.shippingInfo.trackingUrl,
              estimatedDelivery: order.shippingInfo.estimatedDelivery,
            }
          : null,
        createdAt: order.createdAt,
        recentUpdates: order.statusHistory.map((h) => ({
          status: h.status,
          at: h.createdAt,
          note: h.note,
        })),
      },
    };
  }

  // ============================================
  // SHIPMENT TRACKING
  // ============================================
  async trackShipment({ trackingNumber }) {
    if (!trackingNumber) {
      throw new Error("Tracking number is required");
    }

    const info = await prisma.shippingInfo.findFirst({
      where: { trackingNumber: trackingNumber.trim() },
      include: {
        order: {
          select: {
            orderNumber: true,
            status: true,
            estimatedDelivery: true,
            shippedAt: true,
            deliveredAt: true,
          },
        },
      },
    });

    if (!info) {
      return {
        found: false,
        message: "No shipment found with that tracking number.",
      };
    }

    return {
      found: true,
      shipment: {
        trackingNumber: info.trackingNumber,
        company: info.trackingCompany,
        url: info.trackingUrl,
        method: info.shippingMethod,
        estimatedDays: info.estimatedDays,
        estimatedDelivery:
          info.estimatedDelivery || info.order.estimatedDelivery,
        shippedAt: info.shippedAt || info.order.shippedAt,
        deliveredAt: info.deliveredAt || info.order.deliveredAt,
        status: info.order.status,
        orderNumber: info.order.orderNumber,
      },
    };
  }

  // ============================================
  // ADD TO CART
  // ============================================
  async addToCart({ email, productId, variantId, quantity = 1 }) {
    if (!email) throw new Error("Email is required to add items to cart");

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
      throw new Error("Quantity must be a whole number between 1 and 100");
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return {
        success: false,
        message:
          "Please sign in on the website first, then ask me to add items to your bag.",
      };
    }

    const product = await prisma.product.findFirst({
      where: { id: productId, isActive: true },
      select: { id: true, name: true },
    });
    if (!product) throw new Error("Product not found or unavailable");

    if (variantId) {
      const variant = await prisma.productVariant.findFirst({
        where: { id: variantId, productId, isActive: true },
      });
      if (!variant) throw new Error("That variant is not available");
    }

    const existing = await prisma.cartItem.findFirst({
      where: {
        userId: user.id,
        productId,
        variantId: variantId || null,
      },
    });

    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: Math.min(existing.quantity + qty, 100) },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          userId: user.id,
          productId,
          variantId: variantId || null,
          quantity: qty,
        },
      });
    }

    const count = await prisma.cartItem.count({ where: { userId: user.id } });

    return {
      success: true,
      message: `Added "${product.name}" to your bag.`,
      cartItemCount: count,
    };
  }

  // ============================================
  // VALIDATE COUPON
  // ============================================
  async validateCoupon({ code, subtotal }) {
    if (!code) throw new Error("Coupon code is required");

    const coupon = await prisma.coupon.findUnique({
      where: { code: code.trim().toUpperCase() },
    });

    if (!coupon || !coupon.isActive) {
      return { valid: false, message: "Invalid or inactive coupon code." };
    }

    const now = new Date();
    if (now < coupon.startDate) {
      return {
        valid: false,
        message: `This coupon becomes active on ${coupon.startDate.toDateString()}.`,
      };
    }
    if (now > coupon.expiryDate) {
      return { valid: false, message: "This coupon has expired." };
    }
    if (coupon.usedCount >= coupon.usageLimit) {
      return {
        valid: false,
        message: "This coupon has reached its usage limit.",
      };
    }

    const orderTotal = parseFloat(subtotal || 0);
    if (
      coupon.minimumOrderAmount &&
      orderTotal < parseFloat(coupon.minimumOrderAmount)
    ) {
      return {
        valid: false,
        message: `Minimum order of ₹${parseFloat(coupon.minimumOrderAmount).toLocaleString("en-IN")} required.`,
      };
    }

    let discount = 0;
    if (coupon.discountType === "PERCENTAGE") {
      discount = (orderTotal * parseFloat(coupon.discountValue)) / 100;
      if (coupon.maximumDiscount) {
        discount = Math.min(discount, parseFloat(coupon.maximumDiscount));
      }
    } else {
      discount = parseFloat(coupon.discountValue);
    }

    return {
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: parseFloat(coupon.discountValue),
      discountAmount: Math.round(discount * 100) / 100,
      finalTotal: Math.round((orderTotal - discount) * 100) / 100,
      message: `Coupon applied! You save ₹${discount.toFixed(2)}.`,
    };
  }
}

export default new AiToolService();
