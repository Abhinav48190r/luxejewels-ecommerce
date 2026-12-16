import prisma from "../config/database.js";
import { notifyLowStock } from "./stockService.js";
import { generateOrderNumber } from "../utils/orderNumber.js";
import cartService from "./cartService.js";
import { invalidateProductCache } from "../utils/cache.js";
import { nextStatuses, canFulfil, CLOSED, adminCanCancel, customerCanCancel } from "./orderRules.js";
import settingsService from "./settingsService.js";

const httpErr = (m, status) => { const e = new Error(m); e.statusCode = status; return e; };

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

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
      gift,
    } = orderData;

    // 1. Get the fully-computed cart (live prices from the engine; coupon on making only)
    const cart = await cartService.getCart(userId, { couponCode: couponCode || null });

    if (!cart.items || cart.items.length === 0) {
      throw new Error("Cart is empty");
    }
    // payment methods switched on in Admin → Settings
    const { payment, shipping } = await settingsService.get();
    const method = paymentMethod || "RAZORPAY";
    if (method === "COD") {
      if (!payment.codEnabled) throw httpErr("Cash on delivery isn't available right now — please pay online", 400);
      if (payment.codMaxOrder > 0 && Number(cart.totals?.finalTotal || 0) > payment.codMaxOrder) {
        throw httpErr(`Cash on delivery is available for orders up to ₹${payment.codMaxOrder.toLocaleString("en-IN")} — please pay online`, 400);
      }
    } else if (!payment.razorpayEnabled) {
      throw httpErr("Online payment isn't available right now — please choose cash on delivery", 400);
    }
    const unavailable = cart.items.filter((i) => i.available === false);
    if (unavailable.length) {
      const e = new Error(`Some items are no longer available with the chosen options: ${unavailable.map((i) => i.product?.name || i.kit?.name).join(", ")}. Please update your cart.`);
      e.statusCode = 409;
      throw e;
    }

    // 2. Get addresses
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

    // 3. Validate inventory for product items with variants
    for (const item of cart.items) {
      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        throw new Error(
          `Invalid quantity for ${item.product?.name || "item"}. Please update your cart.`,
        );
      }
      if (item.type === "PRODUCT" && item.variantId) {
        const inventory = await prisma.inventory.findUnique({
          where: { productVariantId: item.variantId },
        });
        if (!inventory || inventory.stockQuantity < item.quantity) {
          throw new Error(
            `Insufficient stock for ${item.product?.name || "item"}`,
          );
        }
      }
    }

    // 4. Totals come straight from the cart: per-item GST, coupon already applied
    //    to making charges only (validated in getCart), rounding per item.
    const cartTotals = cart.totals || {};
    const subtotal = cartTotals.subtotal || 0;
    const totalDiscount = cartTotals.discount || 0;
    const taxableValue = cartTotals.taxableValue ?? Math.max(0, subtotal - totalDiscount);
    const gst = round2(cartTotals.gst || 0);
    const shippingFee = cartTotals.shippingFee || 0;
    const total = round2(cartTotals.finalTotal ?? cartTotals.grandTotal + shippingFee);
    const appliedCoupon = cart.coupon ? cart.coupon.code : null;

    const orderNumber = await generateOrderNumber();

    // 5. Prepare order items with priceBreakdown + kitSnapshot
    const orderItemsData = cart.items.map((item) => {
      const bd = item.priceBreakdown || {};
      const isKit = item.type === "KIT";

      // Snapshot of exactly what was ordered and how it was priced
      const kitSnapshot = isKit
        ? {
            kitId: item.kit?.id,
            name: item.kit?.name,
            slug: item.kit?.slug,
            kitType: item.kit?.kitType,
            componentCount: item.kit?.componentCount,
            configLabel: item.configLabel || null,
            ...(item.snapshot || { componentBreakdowns: bd.componentBreakdowns || [] }),
          }
        : null;
      if (!isKit && item.snapshot) bd.snapshot = { ...item.snapshot, configLabel: item.configLabel };

      return {
        itemType: isKit ? "KIT_PARENT" : "STANDALONE",
        productId: item.productId || null,
        variantId: item.variantId || null,
        kitId: item.kitId || null,
        productName: isKit ? item.kit?.name : item.product?.name,
        variantSku: item.variant?.sku || null,
        kitSnapshot,
        quantity: item.quantity,
        price: round2(bd.unitTotal || item.price || 0),
        total: round2(bd.lineTotal || item.total || 0),
        priceBreakdown: bd,
      };
    });

    // 6. Create order + history + inventory update in transaction
    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          userId,
          orderNumber,
          status: "PENDING",
          paymentStatus: "PENDING",
          paymentMethod,

          // Financials — from cart totals
          subtotal: round2(subtotal),
          metalValue: round2(cartTotals.metal || 0),
          makingCharges: round2(cartTotals.making || 0),
          stoneValue: round2(cartTotals.stones || 0),
          hallmarkCharges: round2(cartTotals.hallmarking || 0),
          wastageValue: round2(cartTotals.wastage || 0),
          discount: round2(totalDiscount),
          taxableValue: round2(taxableValue),
          tax: gst,
          shippingFee: round2(shippingFee),
          total,
          // made to order: latest expected date from Settings, refined when it ships
          estimatedDelivery: new Date(Date.now() + shipping.deliveryDaysMax * 86400000),

          shippingAddress: JSON.stringify(shippingAddress),
          billingAddress: JSON.stringify(billingAddress),
          couponCode: appliedCoupon,
          customerNote: notes || null,
          isGift: !!gift,
          giftWrap: !!gift?.wrap,
          giftMessage: gift?.message?.trim() || null,
          giftHidePrices: !!gift?.hidePrices,

          orderItems: {
            create: orderItemsData,
          },
        },
        include: {
          orderItems: true,
        },
      });

      // Status history
      await tx.orderStatusHistory.create({
        data: {
          orderId: newOrder.id,
          status: "PENDING",
          note: "Order placed successfully",
        },
      });

      // Decrement inventory for product variants
      for (const item of cart.items) {
        if (item.type === "PRODUCT" && item.variantId) {
          await tx.inventory.update({
            where: { productVariantId: item.variantId },
            data: {
              stockQuantity: { decrement: item.quantity },
              soldQuantity: { increment: item.quantity },
            },
          });
        }
      }

      // Increment coupon usage
      if (appliedCoupon) {
        await tx.coupon.update({
          where: { code: appliedCoupon },
          data: { usedCount: { increment: 1 } },
        });
      }

      // Clear cart
      await tx.cartItem.deleteMany({ where: { userId } });

      return newOrder;
    });

    invalidateProductCache(); // stock changed
    // tell the store if this order pushed anything under its low-stock level (in the background)
    notifyLowStock(cart.items.filter((i) => i.type === "PRODUCT" && i.variantId).map((i) => ({ variantId: i.variantId, quantity: i.quantity })))
      .catch((e) => console.warn("low-stock alert:", e.message));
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
          // first image of each piece, for the thumbnails in "My orders"
          orderItems: {
            include: {
              product: { select: { slug: true, images: { take: 1, orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], select: { url: true } } } },
              kit: { select: { slug: true, images: { take: 1, orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], select: { url: true } } } },
            },
          },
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
  // GET ORDER BY ID (Customer-scoped)
  // ============================================
  async getOrderById(userId, orderId) {
    const order = await prisma.order.findFirst({
      where: { id: orderId, userId },
      include: {
        orderItems: {
          include: {
            product: {
              include: { images: true },
            },
            kit: {
              select: {
                id: true,
                name: true,
                slug: true,
                kitType: true,
                images: {
                  where: { isPrimary: true },
                  take: 1,
                  select: { url: true },
                },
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

    if (!order) throw new Error("Order not found");
    return order;
  }

  // ============================================
  // GET ALL ORDERS (Admin)
  // ============================================
  async getAllOrders(query) {
    const { status, paymentStatus, paymentMethod, search, page = 1 } = query;
    const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 10));

    const where = {};
    // "CONFIRMED,PROCESSING" → any of these
    const list = (v) => String(v).split(",").map((x) => x.trim()).filter(Boolean);
    if (status) where.status = list(status).length > 1 ? { in: list(status) } : list(status)[0];
    if (paymentStatus) where.paymentStatus = list(paymentStatus).length > 1 ? { in: list(paymentStatus) } : list(paymentStatus)[0];
    if (paymentMethod) where.paymentMethod = paymentMethod;

    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { orderNumber: { contains: q, mode: "insensitive" } },
        { trackingNumber: { contains: q, mode: "insensitive" } },
        { user: { phone: { contains: q } } },
        { user: { email: { contains: q, mode: "insensitive" } } },
        { user: { name: { contains: q, mode: "insensitive" } } },
      ];
    }

    const skip = (Math.max(1, parseInt(page) || 1) - 1) * limit;

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true },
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
        take: limit,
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
  // GET ORDER BY ID (Admin)
  // ============================================
  async getOrderByIdAdmin(orderId) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
        orderItems: {
          include: {
            product: {
              include: { images: true },
            },
            kit: {
              select: {
                id: true,
                name: true,
                slug: true,
                kitType: true,
                images: {
                  where: { isPrimary: true },
                  take: 1,
                  select: { url: true },
                },
              },
            },
          },
        },
        statusHistory: {
          orderBy: { createdAt: "desc" },
        },
        payment: true,
        shippingInfo: true,
      },
    });

    if (!order) throw new Error("Order not found");
    return order;
  }

  // ============================================
  // UPDATE ORDER STATUS (Admin)
  // ============================================
  async updateOrderStatus(orderId, status, paymentStatus, tracking = {}) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw httpErr("Order not found", 404);

    if (status && status !== order.status) {
      if (status === "CANCELLED") throw httpErr("Use Cancel order to cancel — it also restores stock", 400);
      if (status === "REFUNDED") throw httpErr("Use Approve refund to refund a paid order", 400);
      if (CLOSED.includes(order.status)) throw httpErr(`This order is ${order.status.toLowerCase()} and can't be changed`, 400);
      if (!canFulfil(order)) throw httpErr("This online order isn't paid yet — it can't be fulfilled until payment is received", 400);
      if (!nextStatuses(order).includes(status)) throw httpErr(`An order can't go back from ${order.status} to ${status}`, 400);
      if (status === "SHIPPED" && !String(tracking.trackingNumber || order.trackingNumber || "").trim()) {
        throw httpErr("Add the tracking number to mark this order as shipped", 400);
      }
    }
    if (paymentStatus && paymentStatus !== order.paymentStatus) {
      // online payments are set by Razorpay / the refund flow; only cash collected on delivery is marked by hand
      if (!(order.paymentMethod === "COD" && paymentStatus === "PAID")) {
        throw httpErr("Only a cash-on-delivery order can be marked as paid by hand", 400);
      }
    }

    const tn = tracking.trackingNumber != null ? String(tracking.trackingNumber).trim() : undefined;
    const tc = tracking.trackingCompany != null ? String(tracking.trackingCompany).trim() : undefined;
    const days = Number(tracking.estimatedDays) > 0 ? Math.min(60, Math.round(Number(tracking.estimatedDays))) : null;
    const eta = days ? new Date(Date.now() + days * 86400000) : undefined;
    const now = new Date();

    return await prisma.$transaction(async (tx) => {
      if (status && status !== order.status) {
        await tx.orderStatusHistory.create({
          data: {
            orderId,
            status,
            note: status === "SHIPPED" && tn ? `Shipped with ${tc || "courier"} · tracking ${tn}` : `Status changed from ${order.status} to ${status}`,
          },
        });
      }

      const codDelivered = status === "DELIVERED" && order.paymentMethod === "COD";
      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          ...(status && { status }),
          ...((paymentStatus || codDelivered) && { paymentStatus: codDelivered ? "PAID" : paymentStatus }),
          ...(tn !== undefined && { trackingNumber: tn || null }),
          ...(tc !== undefined && { trackingCompany: tc || null }),
          ...(eta && { estimatedDelivery: eta }),
          ...(status === "SHIPPED" && !order.shippedAt && { shippedAt: now }),
          ...(status === "DELIVERED" && !order.deliveredAt && { deliveredAt: now }),
        },
        include: {
          orderItems: true,
          statusHistory: { orderBy: { createdAt: "desc" } },
        },
      });

      if (tn !== undefined || status === "SHIPPED" || status === "DELIVERED") {
        const info = {
          ...(tn !== undefined && { trackingNumber: tn || null }),
          ...(tc !== undefined && { trackingCompany: tc || null }),
          ...(days && { estimatedDays: days, estimatedDelivery: eta }),
          ...(status === "SHIPPED" && { shippedAt: updatedOrder.shippedAt }),
          ...(status === "DELIVERED" && { deliveredAt: updatedOrder.deliveredAt }),
        };
        await tx.shippingInfo.upsert({
          where: { orderId },
          update: info,
          create: { orderId, shippingMethod: "STANDARD", ...info },
        });
      }

      return updatedOrder;
    });
  }

  // ============================================
  // CANCEL ORDER
  // ============================================
  async cancelOrder(orderId, { byAdmin = false } = {}) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { orderItems: true },
    });

    if (!order) throw httpErr("Order not found", 404);
    if (!(byAdmin ? adminCanCancel(order) : customerCanCancel(order))) {
      throw httpErr(order.status === "CANCELLED" ? "This order is already cancelled" : `A ${order.status.toLowerCase()} order can't be cancelled`, 400);
    }

    const cancelled = await prisma.$transaction(async (tx) => {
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

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: "CANCELLED",
          // a paid order is NOT refunded here: an admin approves the real Razorpay refund
          note: order.paymentStatus === "PAID" ? "Order cancelled — refund pending admin approval" : "Order cancelled",
        },
      });

      return await tx.order.update({
        where: { id: orderId },
        data: { status: "CANCELLED" }, // paymentStatus stays PAID until the refund is made
      });
    });

    invalidateProductCache(); // stock restored
    return cancelled;
  }

  // ============================================
  // REFUND ORDER (Admin)
  // ============================================
  async refundOrder(orderId, amount = null) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { orderItems: true, payment: true },
    });

    if (!order) throw new Error("Order not found");
    if (order.paymentStatus !== "PAID") {
      throw new Error("Order is not paid");
    }

    const refundAmount = amount || parseFloat(order.total);

    const refunded = await prisma.$transaction(async (tx) => {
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

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: "REFUNDED",
          note: `Refund of ₹${refundAmount} processed`,
        },
      });

      return await tx.order.update({
        where: { id: orderId },
        data: {
          status: "REFUNDED",
          paymentStatus: "REFUNDED",
        },
      });
    });

    invalidateProductCache(); // stock restored
    return refunded;
  }

  // ============================================
  // GET ORDER STATS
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
