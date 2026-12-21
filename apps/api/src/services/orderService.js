import { orderRepository as repo } from "../repositories/orderRepository.ts";
import { notifyLowStock } from "./stockService.js";
import { generateOrderNumber } from "../utils/orderNumber.js";
import cartService from "./cartService.js";
import { invalidateProductCache } from "../utils/cache.js";
import { nextStatuses, canFulfil, CLOSED, ADMIN_CANCELLABLE, CUSTOMER_CANCELLABLE, INVOICE_AT } from "@luxe/shared/orderRules";
import { mailOrder } from "./orderMailService.ts";
import settingsService from "./settingsService.js";
import { codLimit, beforeCodOrder } from "./codRules.js";
import { panRequired, panInputSchema, maskPan } from "@luxe/shared/pan";
import { encryptPan } from "../lib/panCrypto.ts";
import { AppError, conflict } from "../lib/errors.ts";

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
      pan,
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
      const limit = codLimit(payment.codMaxOrder);
      if (Number(cart.totals?.finalTotal || 0) > limit) {
        throw httpErr(`Cash on delivery is available for orders up to ₹${limit.toLocaleString("en-IN")} — please pay online`, 400);
      }
      const check = await beforeCodOrder({ userId, total: Number(cart.totals?.finalTotal || 0) });
      if (!check.ok) throw httpErr(check.message, 400);
    } else if (!payment.razorpayEnabled) {
      throw httpErr("Online payment isn't available right now — please choose cash on delivery", 400);
    }
    const unavailable = cart.items.filter((i) => i.available === false);
    const short = unavailable.find((i) => i.problem);
    if (short) throw conflict(`${short.product.name}: ${short.problem}. Please update your bag.`, { code: "OUT_OF_STOCK" });
    if (unavailable.length) {
      const e = new Error(`Some items are no longer available with the chosen options: ${unavailable.map((i) => i.product?.name || i.kit?.name).join(", ")}. Please update your cart.`);
      e.statusCode = 409;
      throw e;
    }

    // 2. Get addresses
    const shippingAddress = await repo.addressOf(userId, shippingAddressId);
    if (!shippingAddress) {
      throw new Error("Shipping address not found");
    }

    const billingAddress = billingAddressId
      ? await repo.addressOf(userId, billingAddressId)
      : shippingAddress;

    // 3. Quantities; stock itself is taken inside the order transaction (repo.place), where
    //    the check and the write are one step, so two orders can't both take the last piece
    for (const item of cart.items) {
      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        throw httpErr(`Invalid quantity for ${item.product?.name || "item"}. Please update your cart.`, 400);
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

    // PAN (or Form 60) only above ₹2,00,000 (Income Tax Rule 114B); smaller orders don't keep it
    let panRecord = null;
    if (panRequired(total)) {
      const check = panInputSchema.safeParse(pan || {});
      if (!pan || !check.success) {
        throw new AppError(400, "Orders above ₹2,00,000 need your PAN (or a Form 60 declaration if you don't have one)", {
          code: "PAN_REQUIRED",
          details: check.success ? undefined : check.error.issues.map((i) => ({ field: `pan.${String(i.path[0] ?? "number")}`, message: i.message })),
        });
      }
      const p = check.data;
      panRecord = p.form60
        ? { form60: true, name: p.name || null }
        : { form60: false, encrypted: encryptPan(p.number), last4: p.number.slice(-4), name: p.name };
    }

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

    // 6. Create order + history + stock + coupon use + empty bag, in one transaction
    const stockLines = cart.items
      .filter((i) => i.type === "PRODUCT" && i.variantId)
      .map((i) => ({ variantId: i.variantId, quantity: i.quantity, name: i.product?.name, makeDays: i.delivery?.makeDays || 0 }));
    const placeWith = async (orderNumber) => repo.place({
      userId,
      stock: stockLines,
      shipDays: shipping.deliveryDaysMax,
      couponCode: appliedCoupon,
      couponPerUserLimit: cart.coupon?.perUserLimit ?? null,
      pan: panRecord,
      data: {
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
    });
    // order numbers are random; on the rare clash, try a new one
    let order;
    for (let attempt = 1; ; attempt++) {
      try {
        order = await placeWith(generateOrderNumber());
        break;
      } catch (e) {
        const clash = e?.code === "P2002" && String(e?.meta?.target || "").includes("orderNumber");
        if (!clash || attempt >= 3) throw e;
      }
    }

    invalidateProductCache(); // stock changed
    // an online order is confirmed by mail once it is paid (paymentService)
    if (method === "COD") mailOrder("placed", order.id);
    // tell the store if this order pushed anything under its low-stock level (in the background)
    notifyLowStock(stockLines)
      .catch((e) => console.warn("low-stock alert:", e.message));
    return order;
  }

  // ============================================
  // GET ORDERS BY USER
  // ============================================
  async getOrdersByUser(userId, page = 1, limit = 10) {
    page = Math.max(1, parseInt(page) || 1);
    limit = Math.min(50, Math.max(1, parseInt(limit) || 10));
    const skip = (page - 1) * limit;
    const [orders, total] = await repo.pageForUser(userId, skip, limit);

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
    const order = await repo.findForCustomer(userId, orderId);
    if (!order) throw new Error("Order not found");
    return order;
  }

  // ============================================
  // GET ALL ORDERS (Admin)
  // ============================================
  async getAllOrders(query) {
    const { status, paymentStatus, paymentMethod, search, page = 1 } = query;
    const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 10));

    // "CONFIRMED,PROCESSING" → any of these
    const list = (v) => (v ? String(v).split(",").map((x) => x.trim()).filter(Boolean) : []);
    const q = search ? String(search).trim() : "";
    const skip = (Math.max(1, parseInt(page) || 1) - 1) * limit;

    const [orders, total] = await repo.adminPage(
      { status: list(status), paymentStatus: list(paymentStatus), paymentMethod: paymentMethod || undefined, search: q || undefined },
      skip,
      limit,
    );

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
    const order = await repo.findForAdmin(orderId);
    if (!order) throw new Error("Order not found");
    // staff see that a PAN was given and its last 4 characters, never the full number
    const pan = await repo.panOf(orderId);
    return { ...order, pan: pan ? { masked: pan.last4 ? maskPan(pan.last4) : null, name: pan.name, form60: pan.form60 } : null };
  }

  // ============================================
  // UPDATE ORDER STATUS (Admin)
  // ============================================
  async updateOrderStatus(orderId, status, paymentStatus, tracking = {}) {
    const order = await repo.findById(orderId);
    if (!order) throw httpErr("Order not found", 404);

    if (status && status !== order.status) {
      if (status === "CANCELLED") throw httpErr("Use Cancel order to cancel — it also restores stock", 400);
      if (status === "REFUNDED") throw httpErr("Use Approve refund to refund a paid order", 400);
      if (CLOSED.includes(order.status)) throw httpErr(`This order is ${order.status.toLowerCase()} and can't be changed`, 400);
      if (!canFulfil(order)) throw httpErr("This online order isn't paid yet — it can't be fulfilled until payment is received", 400);
      if (!nextStatuses(order).includes(status)) {
        throw httpErr(status === "DELIVERED" ? "Mark the order as shipped, with its courier and tracking number, before marking it delivered" : `An order can't go from ${order.status} to ${status}`, 400);
      }
    }
    // a parcel on its way always has a courier and a tracking (AWB) number
    if ((status || order.status) === "SHIPPED") {
      const given = (next, saved) => String(next ?? saved ?? "").trim();
      if (!given(tracking.trackingNumber, order.trackingNumber)) throw httpErr("Add the tracking number to mark this order as shipped", 400);
      if (!given(tracking.trackingCompany, order.trackingCompany)) throw httpErr("Add the courier to mark this order as shipped", 400);
    }
    if (paymentStatus && paymentStatus !== order.paymentStatus) {
      if (["CANCELLED", "REFUNDED"].includes(order.status)) throw httpErr(`This order is ${order.status.toLowerCase()} — its payment can't be marked`, 400);
      // online payments are set by Razorpay / the refund flow; only cash collected on delivery is marked by hand
      if (!(order.paymentMethod === "COD" && paymentStatus === "PAID")) {
        throw httpErr("Only a cash-on-delivery order can be marked as paid by hand", 400);
      }
    }

    const tn = tracking.trackingNumber != null ? String(tracking.trackingNumber).trim().slice(0, 60) : undefined;
    const tc = tracking.trackingCompany != null ? String(tracking.trackingCompany).trim().slice(0, 60) : undefined;
    const days = Number(tracking.estimatedDays) > 0 ? Math.min(60, Math.round(Number(tracking.estimatedDays))) : null;
    const eta = days ? new Date(Date.now() + days * 86400000) : undefined;
    const now = new Date();
    const statusChanged = status && status !== order.status;
    const codDelivered = status === "DELIVERED" && order.paymentMethod === "COD";

    const { store } = await settingsService.get();
    const updated = await repo.applyUpdate({
      orderId,
      from: order.status,
      invoiceStore: statusChanged && INVOICE_AT.includes(status) ? store : null,
      history: statusChanged
        ? {
            status,
            note: status === "SHIPPED" && tn ? `Shipped with ${tc || "courier"} · tracking ${tn}` : `Status changed from ${order.status} to ${status}`,
          }
        : null,
      data: {
        ...(status && { status }),
        ...((paymentStatus || codDelivered) && { paymentStatus: codDelivered ? "PAID" : paymentStatus }),
        ...(tn !== undefined && { trackingNumber: tn || null }),
        ...(tc !== undefined && { trackingCompany: tc || null }),
        ...(eta && { estimatedDelivery: eta }),
        ...(status === "SHIPPED" && !order.shippedAt && { shippedAt: now }),
        ...(status === "DELIVERED" && !order.deliveredAt && { deliveredAt: now }),
      },
      shipping:
        tn !== undefined || status === "SHIPPED" || status === "DELIVERED"
          ? (updated) => ({
              ...(tn !== undefined && { trackingNumber: tn || null }),
              ...(tc !== undefined && { trackingCompany: tc || null }),
              ...(days && { estimatedDays: days, estimatedDelivery: eta }),
              ...(status === "SHIPPED" && { shippedAt: updated.shippedAt }),
              ...(status === "DELIVERED" && { deliveredAt: updated.deliveredAt }),
            })
          : null,
    });
    if (statusChanged && status === "SHIPPED") mailOrder("shipped", orderId);
    if (statusChanged && status === "DELIVERED") mailOrder("delivered", orderId);
    return updated;
  }

  // ============================================
  // CANCEL ORDER
  // ============================================
  async cancelOrder(orderId, { byAdmin = false } = {}) {
    const order = await repo.findWithItems(orderId);

    if (!order) throw httpErr("Order not found", 404);
    const allowed = byAdmin ? ADMIN_CANCELLABLE : CUSTOMER_CANCELLABLE;
    if (!allowed.includes(order.status)) {
      throw httpErr(order.status === "CANCELLED" ? "This order is already cancelled" : `A ${order.status.toLowerCase()} order can't be cancelled`, 400);
    }

    // a paid order is NOT refunded here: an admin approves the real Razorpay refund,
    // so paymentStatus stays PAID until then
    const note = order.paymentStatus === "PAID" ? "Order cancelled — refund pending admin approval" : "Order cancelled";
    const cancelled = await repo.cancel(orderId, {
      from: allowed,
      stock: order.orderItems.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      couponCode: order.couponCode,
      note,
    });

    invalidateProductCache(); // stock restored
    mailOrder("cancelled", orderId);
    return cancelled;
  }

  // ============================================
  // GET ORDER STATS
  // ============================================
  async getOrderStats() {
    const s = await repo.stats();
    return {
      totalOrders: s.total,
      pendingOrders: s.pending,
      confirmedOrders: s.confirmed,
      shippedOrders: s.shipped,
      deliveredOrders: s.delivered,
      cancelledOrders: s.cancelled,
      totalRevenue: parseFloat(s.paidRevenue || 0),
    };
  }
}

export default new OrderService();
