import prisma from "../config/database.js";
import { generateOrderNumber } from "../utils/orderNumber.js";
import { calculatePricing } from "../utils/pricing.js";

class OrderService {
  // ============================================
  // CREATE ORDER
  // ============================================
  async createOrder(userId, orderData) {
    const {
      shippingAddressId,
      billingAddressId,
      couponCode,
      paymentMethod,
      notes,
    } = orderData;

    // Get user cart
    const cartItems = await prisma.cartItem.findMany({
      where: { userId },
      include: {
        product: true,
        variant: {
          include: {
            inventory: true,
          },
        },
      },
    });

    if (cartItems.length === 0) {
      throw new Error("Cart is empty");
    }

    // Get addresses
    const shippingAddress = await prisma.address.findFirst({
      where: { id: shippingAddressId, userId },
    });

    if (!shippingAddress) {
      throw new Error("Shipping address not found");
    }

    const billingAddress = billingAddressId
      ? await prisma.address.findFirst({
          where: { id: billingAddressId, userId },
        })
      : shippingAddress;

    // Calculate totals with pricing logic
    let baseSubtotal = 0;
    const orderItems = [];

    for (const item of cartItems) {
      const price = item.variant?.price || item.product.basePrice;
      const total = price * item.quantity;
      baseSubtotal += total;

      // Check inventory
      if (item.variant) {
        if (
          !item.variant.inventory ||
          item.variant.inventory.stockQuantity < item.quantity
        ) {
          throw new Error(`Insufficient stock for ${item.product.name}`);
        }
      }

      orderItems.push({
        productId: item.productId,
        variantId: item.variantId,
        productName: item.product.name,
        variantSku: item.variant?.sku,
        quantity: item.quantity,
        price,
        total,
      });
    }

    // Apply pricing calculation (Silverstone style)
    const pricing = calculatePricing(baseSubtotal, {
      makingChargesPercent: 10,
      gstPercent: 3,
      shippingFee: baseSubtotal >= 5000 ? 0 : 100,
    });

    // Apply coupon if provided
    let discount = pricing.discount;
    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: couponCode },
      });

      if (!coupon || !coupon.isActive) {
        throw new Error("Invalid coupon");
      }

      const now = new Date();
      if (now < coupon.startDate || now > coupon.expiryDate) {
        throw new Error("Coupon is not valid at this time");
      }

      if (coupon.usedCount >= coupon.usageLimit) {
        throw new Error("Coupon has reached its usage limit");
      }

      if (coupon.discountType === "PERCENTAGE") {
        discount = (pricing.subtotal * coupon.discountValue) / 100;
        if (coupon.maximumDiscount) {
          discount = Math.min(discount, coupon.maximumDiscount);
        }
      } else if (coupon.discountType === "FIXED") {
        discount = coupon.discountValue;
      }
    }

    // Calculate final totals
    const subtotal = pricing.subtotal;
    const finalDiscount = discount;
    const gst = ((subtotal - finalDiscount) * 3) / 100;
    const shippingFee = pricing.shippingFee;
    const total = subtotal - finalDiscount + gst + shippingFee;

    // Generate order number
    const orderNumber = await generateOrderNumber();

    // Create order with transaction
    const order = await prisma.$transaction(async (tx) => {
      // Create order
      const newOrder = await tx.order.create({
        data: {
          userId,
          orderNumber,
          status: "PENDING",
          subtotal: parseFloat(subtotal.toFixed(2)),
          makingCharges: parseFloat(pricing.makingCharges.toFixed(2)),
          discount: parseFloat(finalDiscount.toFixed(2)),
          tax: parseFloat(gst.toFixed(2)),
          shippingFee: parseFloat(shippingFee.toFixed(2)),
          total: parseFloat(total.toFixed(2)),
          paymentStatus: "PENDING",
          paymentMethod,
          shippingAddress: JSON.stringify(shippingAddress),
          billingAddress: JSON.stringify(billingAddress),
          couponCode,
          customerNote: notes || null,
          orderItems: {
            create: orderItems,
          },
        },
        include: {
          orderItems: true,
        },
      });

      // Add initial status history
      await tx.orderStatusHistory.create({
        data: {
          orderId: newOrder.id,
          status: "PENDING",
          note: "Order placed successfully",
        },
      });

      // Update inventory
      for (const item of orderItems) {
        if (item.variantId) {
          await tx.inventory.update({
            where: { productVariantId: item.variantId },
            data: {
              stockQuantity: {
                decrement: item.quantity,
              },
              soldQuantity: {
                increment: item.quantity,
              },
            },
          });
        }
      }

      // Update coupon usage
      if (couponCode) {
        await tx.coupon.update({
          where: { code: couponCode },
          data: {
            usedCount: {
              increment: 1,
            },
          },
        });
      }

      // Clear cart
      await tx.cartItem.deleteMany({
        where: { userId },
      });

      return newOrder;
    });

    return order;
  }

  // ============================================
  // GET ORDERS BY USER
  // ============================================
  async getOrdersByUser(userId, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: { userId },
        include: {
          orderItems: true,
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.order.count({ where: { userId } }),
    ]);

    return {
      orders,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ============================================
  // GET ORDER BY ID (Customer - scoped to user)
  // ============================================
  async getOrderById(userId, orderId) {
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
      include: {
        orderItems: {
          include: {
            product: {
              include: {
                images: true,
              },
            },
          },
        },
        statusHistory: {
          orderBy: { createdAt: "desc" },
        },
        payment: true,
      },
    });

    if (!order) {
      throw new Error("Order not found");
    }

    return order;
  }

  // ============================================
  // GET ALL ORDERS (Admin)
  // ============================================
  async getAllOrders(query) {
    const { status, paymentStatus, search, page = 1, limit = 10 } = query;

    const where = {};

    if (status) where.status = status;
    if (paymentStatus) where.paymentStatus = paymentStatus;
    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: "insensitive" } },
        { user: { email: { contains: search, mode: "insensitive" } } },
        { user: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
          orderItems: true,
          statusHistory: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
          payment: true,
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: parseInt(limit),
      }),
      prisma.order.count({ where }),
    ]);

    return {
      orders,
      meta: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    };
  }

  // ============================================
  // UPDATE ORDER STATUS (Admin)
  // ============================================
  async updateOrderStatus(orderId, status, paymentStatus) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new Error("Order not found");
    }

    return await prisma.$transaction(async (tx) => {
      // Add status history if status changed
      if (status && status !== order.status) {
        await tx.orderStatusHistory.create({
          data: {
            orderId,
            status,
            note: `Status changed from ${order.status} to ${status}`,
          },
        });
      }

      // Update order
      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          ...(status && { status }),
          ...(paymentStatus && { paymentStatus }),
          // Auto-set timestamps
          ...(status === "SHIPPED" &&
            !order.shippedAt && { shippedAt: new Date() }),
          ...(status === "DELIVERED" &&
            !order.deliveredAt && { deliveredAt: new Date() }),
        },
        include: {
          orderItems: true,
          statusHistory: {
            orderBy: { createdAt: "desc" },
          },
        },
      });

      return updatedOrder;
    });
  }

  // ============================================
  // CANCEL ORDER (used by both customer & admin)
  // ============================================
  async cancelOrder(orderId) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        orderItems: true,
      },
    });

    if (!order) {
      throw new Error("Order not found");
    }

    if (order.status !== "PENDING" && order.status !== "CONFIRMED") {
      throw new Error("Order cannot be cancelled in current status");
    }

    return await prisma.$transaction(async (tx) => {
      // Restore inventory
      for (const item of order.orderItems) {
        if (item.variantId) {
          await tx.inventory.update({
            where: { productVariantId: item.variantId },
            data: {
              stockQuantity: { increment: item.quantity },
              soldQuantity: { decrement: item.quantity },
            },
          });
        }
      }

      // Add status history
      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: "CANCELLED",
          note: "Order cancelled",
        },
      });

      // Update order
      return await tx.order.update({
        where: { id: orderId },
        data: {
          status: "CANCELLED",
          paymentStatus:
            order.paymentStatus === "PAID" ? "REFUNDED" : order.paymentStatus,
        },
      });
    });
  }

  // ============================================
  // REFUND ORDER (Admin)
  // ============================================
  async refundOrder(orderId, amount = null) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        orderItems: true,
        payment: true,
      },
    });

    if (!order) {
      throw new Error("Order not found");
    }

    if (order.paymentStatus !== "PAID") {
      throw new Error("Order is not paid");
    }

    const refundAmount = amount || parseFloat(order.total);

    return await prisma.$transaction(async (tx) => {
      // Update payment
      if (order.payment) {
        await tx.payment.update({
          where: { orderId },
          data: {
            status: "REFUNDED",
            refundReason: "Admin refund",
            refundedAt: new Date(),
          },
        });
      }

      // Restore inventory
      for (const item of order.orderItems) {
        if (item.variantId) {
          await tx.inventory.update({
            where: { productVariantId: item.variantId },
            data: {
              stockQuantity: { increment: item.quantity },
              soldQuantity: { decrement: item.quantity },
            },
          });
        }
      }

      // Add status history
      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: "REFUNDED",
          note: `Refund of ₹${refundAmount} processed`,
        },
      });

      // Update order
      return await tx.order.update({
        where: { id: orderId },
        data: {
          status: "REFUNDED",
          paymentStatus: "REFUNDED",
        },
      });
    });
  }

  // ============================================
  // GET ORDER STATS (Admin Dashboard)
  // ============================================
  async getOrderStats() {
    const [
      totalOrders,
      pendingOrders,
      confirmedOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      totalRevenue,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: "CONFIRMED" } }),
      prisma.order.count({ where: { status: "SHIPPED" } }),
      prisma.order.count({ where: { status: "DELIVERED" } }),
      prisma.order.count({ where: { status: "CANCELLED" } }),
      prisma.order.aggregate({
        where: { paymentStatus: "PAID" },
        _sum: { total: true },
      }),
    ]);

    return {
      totalOrders,
      pendingOrders,
      confirmedOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      totalRevenue: parseFloat(totalRevenue._sum.total || 0),
    };
  }
}

export default new OrderService();
