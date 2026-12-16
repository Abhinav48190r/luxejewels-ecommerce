import { Router } from "express";
import bcrypt from "bcryptjs";
import productController from "../controllers/productController.js";
import kitController from "../controllers/kitController.js";
import activityService from "../services/activityService.js";
import settingsService from "../services/settingsService.js";
import categoryController from "../controllers/categoryController.js";
import collectionController from "../controllers/collectionController.js";
import orderController from "../controllers/orderController.js";
import reviewController from "../controllers/reviewController.js";
import couponController from "../controllers/couponController.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import validate from "../middleware/validationMiddleware.js";
import { invalidateProductCache } from "../utils/cache.js";
import prisma from "../config/database.js";
import { buildXlsx, buildCsv } from "../utils/xlsx.js";
import { lowStockIds, exportRows, importCsv, EXPORT_COLUMNS } from "../services/stockService.js";
import { saveSpecProduct } from "../pricing/productSpecService.js";
import { getEngine } from "../pricing/masterStore.js";

import {
  invalidateProductsAfter,
  invalidateCategoriesAfter,
  invalidateCollectionsAfter,
} from "../middleware/invalidateCache.js";

const router = Router();

// Report period: a preset (?range=7d|30d|90d|1y) or ?from=YYYY-MM-DD&to=YYYY-MM-DD (both days included,
// server local time). Returns [startDate, endDate) plus its length in days.
const DAY_MS = 24 * 60 * 60 * 1000;
// calendar day in server local time (IST), not UTC — so midnight orders land on the right day
const localDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function parseRange(q = {}) {
  const isDay = (s) => typeof s === "string" && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s);
  if (isDay(q.from) && isDay(q.to)) {
    const [fy, fm, fd] = q.from.split("-").map(Number);
    const [ty, tm, td] = q.to.split("-").map(Number);
    const startDate = new Date(fy, fm - 1, fd);
    const endDate = new Date(ty, tm - 1, td + 1);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      const e = new Error("The start date must be on or before the end date"); e.statusCode = 400; throw e;
    }
    const daysBack = Math.round((endDate - startDate) / DAY_MS);
    if (daysBack > 366) { const e = new Error("Choose a period of one year or less"); e.statusCode = 400; throw e; }
    return { startDate, endDate, daysBack, label: `${q.from} to ${q.to}` };
  }
  const daysBack = { "7d": 7, "90d": 90, "1y": 365 }[q.range] || 30;
  const endDate = new Date();
  return { startDate: new Date(endDate.getTime() - daysBack * DAY_MS), endDate, daysBack, label: `Last ${daysBack} days` };
}

router.use(requireAuth);
router.use(requireAdmin);

// ============================================
// DASHBOARD — Enhanced with metal-wise, best sellers, top cats
// ============================================
router.get("/dashboard", async (req, res, next) => {
  try {
    const { range = "30d" } = req.query;
    const daysBack =
      range === "7d" ? 7 : range === "90d" ? 90 : range === "1y" ? 365 : 30;
    const startDate = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);
    const prevStartDate = new Date(
      startDate.getTime() - daysBack * 24 * 60 * 60 * 1000,
    );

    const [
      totalOrders,
      totalCustomers,
      totalProducts,
      totalRevenueAgg,
      prevRevenueAgg,
      pendingOrders,
      confirmedOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      refundedCount,
      recentOrders,
      lowStockProducts,
      salesTrendRaw,
      statusGroups,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.order.aggregate({
        where: { paymentStatus: "PAID", createdAt: { gte: startDate } },
        _sum: { total: true },
      }),
      prisma.order.aggregate({
        where: {
          paymentStatus: "PAID",
          createdAt: { gte: prevStartDate, lt: startDate },
        },
        _sum: { total: true },
      }),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: "CONFIRMED" } }),
      prisma.order.count({ where: { status: "SHIPPED" } }),
      prisma.order.count({ where: { status: "DELIVERED" } }),
      prisma.order.count({ where: { status: "CANCELLED" } }),
      prisma.order.count({ where: { paymentStatus: "REFUNDED" } }),
      prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true, email: true } } },
      }),
      // same source and threshold as the Inventory page (orders decrement the Inventory table)
      prisma.inventory.findMany({
        where: { stockQuantity: { lte: 10 }, productVariant: { isActive: true, product: { isActive: true } } },
        take: 6,
        include: { productVariant: { select: { id: true, sku: true, product: { select: { name: true, slug: true } } } } },
        orderBy: { stockQuantity: "asc" },
      }),
      prisma.order.findMany({
        where: { paymentStatus: "PAID", createdAt: { gte: startDate } },
        select: { total: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.order.groupBy({ by: ["status"], _count: true }),
    ]);

    // ---- Sales trend (continuous) ----
    const dailyMap = {};
    for (let i = daysBack - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().split("T")[0];
      dailyMap[key] = { date: key, revenue: 0, orders: 0 };
    }
    salesTrendRaw.forEach((o) => {
      const key = new Date(o.createdAt).toISOString().split("T")[0];
      if (dailyMap[key]) {
        dailyMap[key].revenue += parseFloat(o.total);
        dailyMap[key].orders += 1;
      }
    });
    const salesTrend = Object.values(dailyMap).map((d) => ({
      ...d,
      revenue: Math.round(d.revenue * 100) / 100,
    }));

    // ---- Fetch paid order items for metal/category aggregation ----
    const paidItems = await prisma.orderItem.findMany({
      where: {
        order: { paymentStatus: "PAID", createdAt: { gte: startDate } },
      },
      select: {
        quantity: true,
        total: true,
        orderId: true,
        productId: true,
        product: {
          select: {
            metalType: true,
            categoryId: true,
          },
        },
      },
    });

    // ---- Metal-wise sales ----
    const metalMap = {};
    const categoryRevenueMap = {};

    paidItems.forEach((item) => {
      const metal = item.product?.metalType || "Other";
      if (!metalMap[metal]) {
        metalMap[metal] = {
          metalType: metal,
          revenue: 0,
          quantity: 0,
          orderIds: new Set(),
          productIds: new Set(),
        };
      }
      metalMap[metal].revenue += parseFloat(item.total);
      metalMap[metal].quantity += item.quantity;
      metalMap[metal].orderIds.add(item.orderId);
      if (item.productId) metalMap[metal].productIds.add(item.productId);

      const catId = item.product?.categoryId;
      if (catId) {
        categoryRevenueMap[catId] =
          (categoryRevenueMap[catId] || 0) + parseFloat(item.total);
      }
    });

    const totalMetalRev = Object.values(metalMap).reduce(
      (s, m) => s + m.revenue,
      0,
    );
    const metalTypeSales = Object.values(metalMap)
      .map((m) => ({
        metalType: m.metalType,
        revenue: Math.round(m.revenue * 100) / 100,
        quantity: m.quantity,
        productCount: m.productIds.size,
        orderCount: m.orderIds.size,
        share:
          totalMetalRev > 0
            ? Math.round((m.revenue / totalMetalRev) * 1000) / 10
            : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);

    // ---- Best selling products (by qty) ----
    const bestSellingRaw = await prisma.orderItem.groupBy({
      by: ["productId"],
      where: {
        order: { paymentStatus: "PAID", createdAt: { gte: startDate } },
        productId: { not: null },
      },
      _sum: { quantity: true, total: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    });
    const bestIds = bestSellingRaw.map((r) => r.productId).filter(Boolean);
    const bestProducts =
      bestIds.length > 0
        ? await prisma.product.findMany({
            where: { id: { in: bestIds } },
            select: {
              id: true,
              name: true,
              slug: true,
              images: {
                where: { isPrimary: true },
                take: 1,
                select: { url: true },
              },
            },
          })
        : [];
    const bestMap = Object.fromEntries(bestProducts.map((p) => [p.id, p]));
    const bestSellingProducts = bestSellingRaw
      .map((r, idx) => {
        const p = bestMap[r.productId];
        if (!p) return null;
        return {
          id: p.id,
          name: p.name,
          slug: p.slug,
          image: p.images?.[0]?.url || null,
          soldCount: r._sum.quantity || 0,
          revenue: parseFloat(r._sum.total || 0),
          rank: idx + 1,
        };
      })
      .filter(Boolean);

    // ---- Most liked products (wishlist count) ----
    const mostLikedRaw = await prisma.wishlistItem.groupBy({
      by: ["productId"],
      where: { productId: { not: null } },
      _count: { productId: true },
      orderBy: { _count: { productId: "desc" } },
      take: 5,
    });
    const likedIds = mostLikedRaw.map((r) => r.productId).filter(Boolean);
    const likedProducts =
      likedIds.length > 0
        ? await prisma.product.findMany({
            where: { id: { in: likedIds } },
            select: {
              id: true,
              name: true,
              slug: true,
              images: {
                where: { isPrimary: true },
                take: 1,
                select: { url: true },
              },
            },
          })
        : [];
    const likedMap = Object.fromEntries(likedProducts.map((p) => [p.id, p]));
    const mostLikedProducts = mostLikedRaw
      .map((r) => {
        const p = likedMap[r.productId];
        if (!p) return null;
        return {
          id: p.id,
          name: p.name,
          slug: p.slug,
          image: p.images?.[0]?.url || null,
          likeCount: r._count.productId,
        };
      })
      .filter(Boolean);

    // ---- Top categories ----
    const catIds = Object.keys(categoryRevenueMap);
    const cats =
      catIds.length > 0
        ? await prisma.category.findMany({
            where: { id: { in: catIds } },
            select: { id: true, name: true, slug: true },
          })
        : [];
    const catMap = Object.fromEntries(cats.map((c) => [c.id, c]));
    const totalCatRev = Object.values(categoryRevenueMap).reduce(
      (s, v) => s + v,
      0,
    );
    const topCategories = Object.entries(categoryRevenueMap)
      .map(([id, revenue]) => {
        const c = catMap[id];
        if (!c) return null;
        const purchaseCount = new Set(
          paidItems
            .filter((it) => it.product?.categoryId === id && it.productId)
            .map((it) => it.productId),
        ).size;
        return {
          id,
          name: c.name,
          slug: c.slug,
          revenue: Math.round(revenue * 100) / 100,
          purchaseCount,
          share:
            totalCatRev > 0
              ? Math.round((revenue / totalCatRev) * 1000) / 10
              : 0,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const totalRevenueVal = parseFloat(totalRevenueAgg._sum.total || 0);
    const prevRevenueVal = parseFloat(prevRevenueAgg._sum.total || 0);
    const revenueChange =
      prevRevenueVal > 0
        ? parseFloat(
            (
              ((totalRevenueVal - prevRevenueVal) / prevRevenueVal) *
              100
            ).toFixed(1),
          )
        : 0;

    res.json({
      success: true,
      message: "Dashboard data retrieved",
      data: {
        range,
        totalOrders,
        totalCustomers,
        totalProducts,
        totalRevenue: totalRevenueVal,
        revenueChange,
        pendingOrders,
        confirmedOrders,
        shippedOrders,
        deliveredOrders,
        cancelledOrders,
        refundedCount,
        recentOrders,
        lowStockProducts: lowStockProducts.map((inv) => ({
          id: inv.productVariant?.id || inv.id,
          name: inv.productVariant?.product?.name || "Unknown",
          slug: inv.productVariant?.product?.slug || null,
          sku: inv.productVariant?.sku,
          stockQuantity: inv.stockQuantity,
        })),
        salesTrend,
        orderStatusDistribution: statusGroups.map((g) => ({
          status: g.status,
          count: g._count,
        })),
        metalTypeSales,
        bestSellingProducts,
        mostLikedProducts,
        topCategories,
      },
    });
  } catch (error) {
    next(error);
  }
});

// ============================================
// ANALYTICS (unchanged)
// ============================================
router.get("/analytics", async (req, res, next) => {
  try {
    // preset (7d/30d/90d/1y) or a custom from/to (YYYY-MM-DD, both days included)
    const { startDate, endDate, daysBack, label } = parseRange(req.query);
    const prevStartDate = new Date(startDate.getTime() - daysBack * 24 * 60 * 60 * 1000);

    const [
      currentRevenue,
      previousRevenue,
      currentOrders,
      previousOrders,
      currentCustomers,
      previousCustomers,
      paidOrders,
      newCustomersRaw,
      statusGroups,
      paymentGroups,
    ] = await Promise.all([
      prisma.order.aggregate({
        where: { paymentStatus: "PAID", createdAt: { gte: startDate, lt: endDate } },
        _sum: { total: true },
        _count: true,
      }),
      prisma.order.aggregate({
        where: {
          paymentStatus: "PAID",
          createdAt: { gte: prevStartDate, lt: startDate },
        },
        _sum: { total: true },
        _count: true,
      }),
      prisma.order.count({ where: { createdAt: { gte: startDate, lt: endDate } } }),
      prisma.order.count({
        where: { createdAt: { gte: prevStartDate, lt: startDate } },
      }),
      prisma.user.count({
        where: { role: "CUSTOMER", createdAt: { gte: startDate, lt: endDate } },
      }),
      prisma.user.count({
        where: {
          role: "CUSTOMER",
          createdAt: { gte: prevStartDate, lt: startDate },
        },
      }),
      prisma.order.findMany({
        where: { paymentStatus: "PAID", createdAt: { gte: startDate, lt: endDate } },
        select: { total: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.user.findMany({
        where: { role: "CUSTOMER", createdAt: { gte: startDate, lt: endDate } },
        select: { createdAt: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.order.groupBy({
        by: ["status"],
        where: { createdAt: { gte: startDate, lt: endDate } },
        _count: true,
      }),
      prisma.order.groupBy({
        by: ["paymentMethod"],
        where: {
          createdAt: { gte: startDate, lt: endDate },
          paymentMethod: { not: null },
        },
        _count: true,
      }),
    ]);

    const totalRevenue = parseFloat(currentRevenue._sum.total || 0);
    const prevRevenue = parseFloat(previousRevenue._sum.total || 0);
    const paidCount = currentRevenue._count || 0;
    const avgOrderValue = paidCount > 0 ? totalRevenue / paidCount : 0;

    const pct = (curr, prev) =>
      prev > 0 ? parseFloat((((curr - prev) / prev) * 100).toFixed(1)) : 0;

    const dailyMap = {};
    for (let i = daysBack - 1; i >= 0; i--) {
      const d = new Date(endDate.getTime() - 1 - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().split("T")[0];
      dailyMap[key] = { date: key, revenue: 0, orders: 0, customers: 0 };
    }
    paidOrders.forEach((o) => {
      const key = new Date(o.createdAt).toISOString().split("T")[0];
      if (dailyMap[key]) {
        dailyMap[key].revenue += parseFloat(o.total);
        dailyMap[key].orders += 1;
      }
    });
    newCustomersRaw.forEach((c) => {
      const key = new Date(c.createdAt).toISOString().split("T")[0];
      if (dailyMap[key]) dailyMap[key].customers += 1;
    });

    const revenueByDay = Object.values(dailyMap).map((d) => ({
      ...d,
      revenue: Math.round(d.revenue * 100) / 100,
    }));

    const topProductsRaw = await prisma.orderItem.groupBy({
      by: ["productId"],
      where: {
        // order lines of deleted products keep their history but have no productId
        productId: { not: null },
        order: { paymentStatus: "PAID", createdAt: { gte: startDate, lt: endDate } },
      },
      _sum: { quantity: true, total: true },
      orderBy: { _sum: { total: "desc" } },
      take: 10,
    });

    const productIds = topProductsRaw.map((p) => p.productId).filter(Boolean);
    const products = productIds.length
      ? await prisma.product.findMany({
          where: { id: { in: productIds } },
          select: {
            id: true,
            name: true,
            slug: true,
            images: {
              where: { isPrimary: true },
              take: 1,
              select: { url: true },
            },
          },
        })
      : [];
    const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
    const topProducts = topProductsRaw.map((item) => {
      const p = productMap[item.productId];
      return {
        id: item.productId,
        name: p?.name || "Unknown",
        slug: p?.slug || null,
        image: p?.images?.[0]?.url || null,
        soldCount: item._sum.quantity || 0,
        revenue: parseFloat(item._sum.total || 0),
      };
    });

    const categoryItems = await prisma.orderItem.findMany({
      where: {
        order: { paymentStatus: "PAID", createdAt: { gte: startDate, lt: endDate } },
      },
      select: { total: true, product: { select: { categoryId: true } } },
    });

    const categoryMap = {};
    categoryItems.forEach((item) => {
      const catId = item.product?.categoryId;
      if (!catId) return;
      categoryMap[catId] = (categoryMap[catId] || 0) + parseFloat(item.total);
    });

    const categoryIds = Object.keys(categoryMap);
    const categories = categoryIds.length
      ? await prisma.category.findMany({
          where: { id: { in: categoryIds } },
          select: { id: true, name: true },
        })
      : [];
    const categoryNameMap = Object.fromEntries(
      categories.map((c) => [c.id, c.name]),
    );
    const topCategories = Object.entries(categoryMap)
      .map(([id, revenue]) => ({
        id,
        name: categoryNameMap[id] || "Unknown",
        revenue,
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);

    res.json({
      success: true,
      message: "Analytics retrieved",
      data: {
        totalRevenue,
        totalOrders: currentOrders,
        avgOrderValue,
        totalCustomers: currentCustomers,
        revenueChange: pct(totalRevenue, prevRevenue),
        ordersChange: pct(currentOrders, previousOrders),
        customersChange: pct(currentCustomers, previousCustomers),
        period: { label, from: startDate, to: endDate, days: daysBack },
        revenueByDay,
        orderStatusDistribution: statusGroups.map((g) => ({
          status: g.status,
          count: g._count,
        })),
        paymentMethodDistribution: paymentGroups.map((g) => ({
          method: g.paymentMethod || "UNKNOWN",
          count: g._count,
        })),
        topProducts,
        topCategories,
      },
    });
  } catch (error) {
    next(error);
  }
});

// ============================================
// INVENTORY (unchanged)
// ============================================
router.get("/inventory", async (req, res, next) => {
  try {
    const { search, filter } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    // removed variants (isActive=false) are not stock anyone can buy, so they're hidden
    const base = { productVariant: { isActive: true } };
    const where = { ...base };
    if (search) {
      where.OR = [
        { productVariant: { sku: { contains: search, mode: "insensitive" } } },
        {
          productVariant: {
            product: { name: { contains: search, mode: "insensitive" } },
          },
        },
      ];
    }
    // "low" = at or below each item's own alert level (Low-stock alert column)
    const lowIds = await lowStockIds();
    if (filter === "low") where.id = { in: lowIds };
    else if (filter === "out") where.stockQuantity = 0;
    else if (filter === "healthy") { where.stockQuantity = { gt: 0 }; where.id = { notIn: lowIds }; }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [inventory, total, healthy, low, out] = await Promise.all([
      prisma.inventory.findMany({
        where,
        include: {
          productVariant: {
            include: { product: { select: { id: true, name: true, slug: true } } },
          },
        },
        orderBy: { stockQuantity: "asc" },
        skip,
        take: parseInt(limit),
      }),
      prisma.inventory.count({ where }),
      prisma.inventory.count({ where: { ...base, stockQuantity: { gt: 0 }, id: { notIn: lowIds } } }),
      Promise.resolve(lowIds.length),
      prisma.inventory.count({ where: { ...base, stockQuantity: 0 } }),
    ]);

    res.json({
      success: true,
      message: "Inventory retrieved",
      data: inventory.map((inv) => ({
        id: inv.id,
        stockQuantity: inv.stockQuantity,
        reservedQuantity: inv.reservedQuantity,
        soldQuantity: inv.soldQuantity,
        lowStockThreshold: inv.lowStockThreshold,
        product: inv.productVariant?.product,
        variant: {
          id: inv.productVariant?.id,
          sku: inv.productVariant?.sku,
          size: inv.productVariant?.size,
          metalType: inv.productVariant?.metalType,
          metalPurity: inv.productVariant?.metalPurity,
          metalColor: inv.productVariant?.metalColor,
        },
      })),
      meta: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
        stats: { all: healthy + low + out, healthy, low, out },
      },
    });
  } catch (error) {
    next(error);
  }
});

// Stock sheet download: ?format=csv|xlsx
router.get("/inventory/export", async (req, res, next) => {
  try {
    const rows = await exportRows();
    const day = new Date().toISOString().slice(0, 10);
    if (req.query.format === "xlsx") {
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="stock-${day}.xlsx"`);
      return res.send(buildXlsx([{ name: "Stock", columns: EXPORT_COLUMNS, rows }]));
    }
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="stock-${day}.csv"`);
    res.send(buildCsv({ columns: EXPORT_COLUMNS, rows }));
  } catch (error) {
    next(error);
  }
});

// Stock update from CSV: body { csv }. Without ?apply=1 it only previews the changes.
router.post("/inventory/import", async (req, res, next) => {
  try {
    const csv = req.body?.csv;
    if (typeof csv !== "string" || !csv.trim()) return res.status(400).json({ success: false, message: "Choose a CSV file" });
    if (csv.length > 1024 * 1024) return res.status(400).json({ success: false, message: "The file is too big (1 MB max)" });
    const apply = req.query.apply === "1";
    const result = await importCsv(csv, { apply });
    res.json({ success: true, message: apply ? `Updated ${result.changes.length} item(s)` : "Preview ready", data: result });
  } catch (error) {
    next(error);
  }
});

router.put(
  "/inventory/:id",
  invalidateProductsAfter,
  async (req, res, next) => {
    try {
      const { stockQuantity, lowStockThreshold } = req.body;
      const data = {};
      const whole = (v) => (/^\d{1,6}$/.test(String(v).trim()) ? parseInt(v, 10) : null);
      if (stockQuantity !== undefined) {
        data.stockQuantity = whole(stockQuantity);
        if (data.stockQuantity === null) return res.status(400).json({ success: false, message: "Stock must be a whole number from 0 to 999999" });
      }
      if (lowStockThreshold !== undefined) {
        data.lowStockThreshold = whole(lowStockThreshold);
        if (data.lowStockThreshold === null) return res.status(400).json({ success: false, message: "Low-stock alert must be a whole number" });
      }
      const inventory = await prisma.inventory.update({
        where: { id: req.params.id },
        data,
      });
      invalidateProductCache(); // stock changed
      res.json({
        success: true,
        message: "Inventory updated",
        data: inventory,
      });
    } catch (error) {
      next(error);
    }
  },
);

// ============================================
// PRODUCTS
// ============================================
router.get("/products", productController.getAllProducts);
router.get("/kits", kitController.getAllKits); // admin list: may include inactive sets

// New 6-step product form (pricing engine spec)
const specSave = (getId) => async (req, res, next) => {
  try {
    const out = await saveSpecProduct(getId(req), req.body || {});
    res.status(getId(req) ? 200 : 201).json({
      success: true,
      message: out.warnings.length ? out.warnings[0] : "Product saved",
      data: out.product,
      meta: { warnings: out.warnings, errors: out.errors },
    });
  } catch (e) { next(e); }
};
router.post("/products/spec", specSave(() => null));
router.put("/products/:id/spec", specSave((req) => req.params.id));

router.get("/products/:id", productController.getProductById);
// Quick flag changes from the products list (pricing/content edits go through /products/:id/spec)
router.put("/products/:id", invalidateProductsAfter, async (req, res, next) => {
  try {
    const FLAGS = ["isActive", "isFeatured", "isBestSeller", "isNewArrival"];
    const data = {};
    for (const k of FLAGS) if (typeof req.body?.[k] === "boolean") data[k] = req.body[k];
    if (!Object.keys(data).length) return res.status(400).json({ success: false, message: "Only isActive, isFeatured, isBestSeller and isNewArrival can be changed here. Use the product editor for everything else." });
    const p = await prisma.product.findUnique({ where: { id: req.params.id }, select: { id: true, pricingSpec: true } });
    if (!p) return res.status(404).json({ success: false, message: "Product not found" });
    if (data.isActive && p.pricingSpec) {
      const E = await getEngine();
      const errs = E.validateProduct(p.pricingSpec);
      if (errs.length) return res.status(400).json({ success: false, message: `Can't publish yet: ${errs[0]}` });
    }
    const product = await prisma.product.update({ where: { id: p.id }, data });
    res.json({ success: true, message: "Product updated", data: product });
  } catch (e) { next(e); }
});
router.delete(
  "/products/:id",
  invalidateProductsAfter,
  productController.deleteProduct,
);

// ============================================
// CATEGORIES
// ============================================
router.get("/categories", categoryController.getAllCategories);
router.post(
  "/categories",
  invalidateCategoriesAfter,
  categoryController.createCategory,
);
router.put(
  "/categories/:id",
  invalidateCategoriesAfter,
  categoryController.updateCategory,
);
router.delete(
  "/categories/:id",
  invalidateCategoriesAfter,
  categoryController.deleteCategory,
);

// ============================================
// COLLECTIONS
// ============================================
router.get("/collections", collectionController.getAllCollections);
router.post(
  "/collections",
  invalidateCollectionsAfter,
  collectionController.createCollection,
);
router.put(
  "/collections/:id",
  invalidateCollectionsAfter,
  collectionController.updateCollection,
);
router.delete(
  "/collections/:id",
  invalidateCollectionsAfter,
  collectionController.deleteCollection,
);

// ============================================
// ORDERS
// ============================================
router.get("/orders", orderController.getAllOrders);
router.get("/orders/:id", orderController.getOrderByIdAdmin);
router.put("/orders/:id/status", orderController.updateOrderStatus);
router.post("/orders/:id/cancel", orderController.cancelOrder);

// ============================================
// CUSTOMERS
// ============================================
router.get("/customers", async (req, res, next) => {
  try {
    const { search, filter } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const base = { role: "CUSTOMER" };
    const where = { ...base };
    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { phone: { contains: q } },
      ];
    }
    if (filter === "active") where.isActive = true;
    else if (filter === "inactive") where.isActive = false;
    else if (filter === "buyers") where.orders = { some: {} };
    const skip = (page - 1) * limit;
    const [customers, total, active, inactive, buyers] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          isActive: true,
          createdAt: true,
          _count: { select: { orders: true, addresses: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.user.count({ where }),
      prisma.user.count({ where: { ...base, isActive: true } }),
      prisma.user.count({ where: { ...base, isActive: false } }),
      prisma.user.count({ where: { ...base, orders: { some: {} } } }),
    ]);
    res.json({
      success: true,
      message: "Customers retrieved",
      data: customers,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        stats: { all: active + inactive, active, inactive, buyers },
      },
    });
  } catch (error) {
    next(error);
  }
});

router.put("/customers/:id/status", async (req, res, next) => {
  try {
    const { isActive } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    if (user.role === "ADMIN" && !isActive) {
      const activeAdmins = await prisma.user.count({
        where: { role: "ADMIN", isActive: true },
      });
      if (activeAdmins <= 1) {
        return res.status(400).json({
          success: false,
          message: "Cannot deactivate the last active administrator",
        });
      }
    }
    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive },
      select: { id: true, name: true, email: true, isActive: true },
    });
    res.json({ success: true, message: "Status updated", data: updated });
  } catch (error) {
    next(error);
  }
});

// ============================================
// STAFF
// ============================================
router.get("/staff", async (req, res, next) => {
  try {
    const staff = await prisma.user.findMany({
      where: { role: "ADMIN" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    });
    res.json({ success: true, message: "Staff retrieved", data: staff });
  } catch (error) {
    next(error);
  }
});

router.post("/staff", async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing)
      return res.status(409).json({
        success: false,
        message: "A user with this email already exists",
      });
    const hashed = await bcrypt.hash(password, 10);
    const staff = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        phone: phone || null,
        password: hashed,
        role: "ADMIN",
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
      },
    });
    res.status(201).json({
      success: true,
      message: "Staff member created",
      data: staff,
    });
  } catch (error) {
    next(error);
  }
});

router.put("/staff/:id", async (req, res, next) => {
  try {
    const { name, phone, isActive } = req.body;
    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target || target.role !== "ADMIN") {
      return res.status(404).json({ success: false, message: "Staff member not found" });
    }
    if (isActive === false) {
      if (target.id === req.user.id) {
        return res.status(400).json({ success: false, message: "You can't deactivate your own account" });
      }
      const activeAdmins = await prisma.user.count({ where: { role: "ADMIN", isActive: true } });
      if (target.isActive && activeAdmins <= 1) {
        return res.status(400).json({ success: false, message: "At least one administrator must stay active" });
      }
    }
    const data = {};
    if (name !== undefined) data.name = String(name).trim().slice(0, 100);
    if (phone !== undefined) data.phone = phone ? String(phone).trim().slice(0, 20) : null;
    if (isActive !== undefined) data.isActive = !!isActive;
    const staff = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
      },
    });
    res.json({ success: true, message: "Staff updated", data: staff });
  } catch (error) {
    next(error);
  }
});

router.delete("/staff/:id", async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    if (user.role !== "ADMIN") {
      return res.status(400).json({ success: false, message: "This user is not a staff member" });
    }
    if (user.id === req.user.id) {
      return res.status(400).json({ success: false, message: "You can't remove your own account" });
    }
    if (user.email === "admin@luxejewels.com") {
      return res.status(400).json({
        success: false,
        message: "Cannot delete the primary administrator",
      });
    }
    const adminCount = await prisma.user.count({
      where: { role: "ADMIN", isActive: true },
    });
    if (adminCount <= 1) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete the last administrator",
      });
    }
    await prisma.user.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: "Staff member deleted" });
  } catch (error) {
    next(error);
  }
});

// ============================================
// ACTIVITY LOG (placeholder)
// ============================================
router.get("/activity", async (req, res, next) => {
  try {
    const { rows, meta } = await activityService.list(req.query);
    res.json({ success: true, message: "Activity log retrieved", data: rows, meta });
  } catch (error) {
    next(error);
  }
});

// ============================================
// SALES REPORT — ?from&to|range & format=xlsx|csv|json
// One row per order in the period; cancelled orders are listed but left out of the totals.
// ============================================
router.get("/reports/sales", async (req, res, next) => {
  try {
    const { startDate, endDate, label } = parseRange(req.query);
    const format = ["xlsx", "csv", "json"].includes(req.query.format) ? req.query.format : "json";
    const [orders, { store }] = await Promise.all([
      prisma.order.findMany({
        where: { createdAt: { gte: startDate, lt: endDate } },
        orderBy: { createdAt: "asc" },
        take: 5000,
        select: {
          orderNumber: true, createdAt: true, status: true, paymentStatus: true, paymentMethod: true, couponCode: true,
          taxableValue: true, discount: true, tax: true, shippingFee: true, total: true, shippingAddress: true, isGift: true,
          user: { select: { name: true, email: true } },
          orderItems: { where: { parentItemId: null }, select: { productName: true, quantity: true, total: true } },
        },
      }),
      settingsService.get(),
    ]);
    const n = (v) => Math.round((Number(v) || 0) * 100) / 100;
    const homeState = String(store.state || "").trim().toLowerCase();
    const rows = orders.map((o) => {
      let ship = {};
      try { ship = typeof o.shippingAddress === "string" ? JSON.parse(o.shippingAddress) : o.shippingAddress || {}; } catch { /* keep empty */ }
      const intra = String(ship.state || "").trim().toLowerCase() === homeState;
      const tax = n(o.tax);
      return {
        order: o.orderNumber,
        date: localDay(o.createdAt),
        customer: o.user?.name || "",
        email: o.user?.email || "",
        city: ship.city || "",
        state: ship.state || "",
        items: o.orderItems.reduce((s, i) => s + i.quantity, 0),
        pieces: o.orderItems.map((i) => `${i.productName} ×${i.quantity}`).join("; "),
        status: o.status,
        payment: o.paymentMethod || "",
        paid: o.paymentStatus,
        coupon: o.couponCode || "",
        gift: o.isGift ? "Yes" : "",
        // older orders did not store it: total minus GST and shipping
        taxable: n(o.taxableValue) || n(n(o.total) - tax - n(o.shippingFee)),
        discount: n(o.discount),
        cgst: intra ? n(tax / 2) : 0,
        sgst: intra ? n(tax / 2) : 0,
        igst: intra ? 0 : tax,
        shipping: n(o.shippingFee),
        total: n(o.total),
      };
    });
    const live = rows.filter((r) => r.status !== "CANCELLED");
    const sum = (k, list = live) => n(list.reduce((s, r) => s + r[k], 0));
    const byPay = {};
    for (const r of live) byPay[r.payment || "—"] = n((byPay[r.payment || "—"] || 0) + r.total);
    const pieceTotals = {};
    for (const o of orders.filter((x) => x.status !== "CANCELLED")) for (const i of o.orderItems) {
      const p = (pieceTotals[i.productName] ||= { piece: i.productName, qty: 0, sales: 0 });
      p.qty += i.quantity; p.sales = n(p.sales + Number(i.total));
    }
    const summary = {
      store: store.storeName, gstin: store.gstin, period: label,
      from: localDay(startDate), to: localDay(new Date(endDate.getTime() - 1)),
      orders: rows.length, cancelled: rows.length - live.length, liveOrders: live.length,
      paidRevenue: sum("total", live.filter((r) => r.paid === "PAID")),
      grossSales: sum("total"), taxable: sum("taxable"), discount: sum("discount"),
      cgst: sum("cgst"), sgst: sum("sgst"), igst: sum("igst"), shipping: sum("shipping"),
      avgOrder: live.length ? n(sum("total") / live.length) : 0,
      byPayment: byPay,
      topPieces: Object.values(pieceTotals).sort((a, b) => b.sales - a.sales).slice(0, 10),
    };

    const columns = [
      { key: "order", header: "Order", width: 22 }, { key: "date", header: "Date", width: 12 },
      { key: "customer", header: "Customer", width: 20 }, { key: "email", header: "Email", width: 28 },
      { key: "city", header: "City", width: 14 }, { key: "state", header: "State", width: 14 },
      { key: "items", header: "Items", width: 7 }, { key: "pieces", header: "Pieces", width: 40 },
      { key: "status", header: "Status", width: 12 }, { key: "payment", header: "Payment", width: 10 },
      { key: "paid", header: "Paid?", width: 10 }, { key: "coupon", header: "Coupon", width: 10 }, { key: "gift", header: "Gift", width: 6 },
      { key: "taxable", header: "Taxable value", width: 14, money: true }, { key: "discount", header: "Discount", width: 11, money: true },
      { key: "cgst", header: "CGST", width: 10, money: true }, { key: "sgst", header: "SGST", width: 10, money: true },
      { key: "igst", header: "IGST", width: 10, money: true }, { key: "shipping", header: "Shipping", width: 10, money: true },
      { key: "total", header: "Total", width: 13, money: true },
    ];
    const fileBase = `sales-${summary.from}-to-${summary.to}`;
    if (format === "csv") {
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${fileBase}.csv"`);
      return res.send(buildCsv({ columns, rows }));
    }
    if (format === "xlsx") {
      const summaryRows = [
        ["Store", summary.store], ["GSTIN", summary.gstin || ""], ["Period", `${summary.from} to ${summary.to}`],
        ["Orders", summary.orders], ["Cancelled", summary.cancelled], ["Gross sales (excl. cancelled)", summary.grossSales],
        ["Paid so far", summary.paidRevenue], ["Taxable value", summary.taxable], ["Discounts", summary.discount],
        ["CGST", summary.cgst], ["SGST", summary.sgst], ["IGST", summary.igst], ["Shipping charged", summary.shipping],
        ["Average order", summary.avgOrder],
        ...Object.entries(summary.byPayment).map(([k, v]) => [`Sales by ${k}`, v]),
      ].map(([k, v]) => ({ k, v }));
      const buf = buildXlsx([
        { name: "Summary", columns: [{ key: "k", header: "Item", width: 32 }, { key: "v", header: "Value", width: 22, money: true }], rows: summaryRows },
        { name: "Orders", columns, rows },
        { name: "Top pieces", columns: [{ key: "piece", header: "Piece", width: 36 }, { key: "qty", header: "Qty", width: 8 }, { key: "sales", header: "Sales (incl. GST)", width: 18, money: true }], rows: summary.topPieces },
      ]);
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="${fileBase}.xlsx"`);
      return res.send(buf);
    }
    res.json({ success: true, message: "Sales report", data: { summary, rows } });
  } catch (error) {
    next(error);
  }
});

// ============================================
// ABANDONED BAGS — signed-in customers whose bag hasn't changed for an hour or more
// ============================================
router.get("/abandoned", async (req, res, next) => {
  try {
    const { default: svc, AUTO_AFTER_H, GAP_H } = await import("../services/bagReminderService.js");
    res.json({ success: true, message: "Abandoned bags", data: await svc.list(), meta: { autoAfterHours: AUTO_AFTER_H, gapHours: GAP_H } });
  } catch (error) {
    next(error);
  }
});

router.post("/abandoned/:userId/remind", async (req, res, next) => {
  try {
    const { default: svc } = await import("../services/bagReminderService.js");
    const data = await svc.remind(req.params.userId, { auto: false });
    res.json({ success: true, message: `Reminder sent to ${data.sentTo}`, data });
  } catch (error) {
    next(error);
  }
});

// ============================================
// EMAIL LOG — what the store has sent (password codes, order mails, reminders)
// ============================================
router.get("/emails", async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const where = req.query.kind ? { kind: String(req.query.kind).slice(0, 40) } : {};
    const [rows, total] = await Promise.all([
      prisma.emailLog.findMany({
        where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit,
        select: { id: true, to: true, subject: true, kind: true, status: true, error: true, previewUrl: true, createdAt: true },
      }),
      prisma.emailLog.count({ where }),
    ]);
    res.json({ success: true, message: "Emails", data: rows, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
});

router.get("/emails/:id", async (req, res, next) => {
  try {
    const row = await prisma.emailLog.findUnique({ where: { id: req.params.id } });
    if (!row) return res.status(404).json({ success: false, message: "Email not found" });
    res.json({ success: true, message: "Email", data: row });
  } catch (error) {
    next(error);
  }
});

// ============================================
// STORE SETTINGS
// ============================================
router.get("/settings", async (req, res, next) => {
  try {
    res.json({ success: true, message: "Settings", data: await settingsService.get() });
  } catch (error) {
    next(error);
  }
});

router.put("/settings/:section", async (req, res, next) => {
  try {
    const data = await settingsService.update(req.params.section, req.body || {});
    invalidateProductCache(); // shipping / payment rules show on cached pages
    res.json({ success: true, message: "Settings saved", data });
  } catch (error) {
    next(error);
  }
});

// ============================================
// REVIEWS
// ============================================
router.get("/reviews", reviewController.getAllReviews);
router.delete("/reviews/:id", reviewController.deleteReview);

// ============================================
// COUPONS
// ============================================
router.get("/coupons", couponController.getAllCoupons);
router.post("/coupons", couponController.createCoupon);
router.put("/coupons/:id", couponController.updateCoupon);
router.delete("/coupons/:id", couponController.deleteCoupon);

export default router;
