import { Router } from "express";
import bcrypt from "bcryptjs";
import productController from "../controllers/productController.js";
import categoryController from "../controllers/categoryController.js";
import collectionController from "../controllers/collectionController.js";
import orderController from "../controllers/orderController.js";
import reviewController from "../controllers/reviewController.js";
import couponController from "../controllers/couponController.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import validate from "../middleware/validationMiddleware.js";
import {
  createProductSchema,
  updateProductSchema,
} from "../validators/productValidator.js";
import prisma from "../config/database.js";

import {
  invalidateProductsAfter,
  invalidateCategoriesAfter,
  invalidateCollectionsAfter,
} from "../middleware/invalidateCache.js";

const router = Router();

router.use(requireAuth);
router.use(requireAdmin);

// ============================================
// DASHBOARD
// ============================================
router.get("/dashboard", async (req, res, next) => {
  try {
    const [
      totalOrders,
      totalCustomers,
      totalProducts,
      totalRevenue,
      pendingOrders,
      confirmedOrders,
      shippedOrders,
      deliveredOrders,
      recentOrders,
      lowStockProducts,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.order.aggregate({
        where: { paymentStatus: "PAID" },
        _sum: { total: true },
      }),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: "CONFIRMED" } }),
      prisma.order.count({ where: { status: "SHIPPED" } }),
      prisma.order.count({ where: { status: "DELIVERED" } }),
      prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true, email: true } } },
      }),
      prisma.productVariant.findMany({
        where: { stockQuantity: { lte: 5 } },
        take: 5,
        include: { product: { select: { name: true } } },
      }),
    ]);

    res.json({
      success: true,
      message: "Dashboard data retrieved",
      data: {
        totalOrders,
        totalCustomers,
        totalProducts,
        totalRevenue: parseFloat(totalRevenue._sum.total || 0),
        pendingOrders,
        confirmedOrders,
        shippedOrders,
        deliveredOrders,
        recentOrders,
        lowStockProducts: lowStockProducts.map((v) => ({
          id: v.id,
          name: v.product.name,
          sku: v.sku,
          stockQuantity: v.stockQuantity,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
});

// ============================================
// ANALYTICS
// ============================================
router.get("/analytics", async (req, res, next) => {
  try {
    const { range = "30d" } = req.query;

    const now = new Date();
    const daysBack =
      range === "7d" ? 7 : range === "90d" ? 90 : range === "1y" ? 365 : 30;
    const startDate = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);

    const [revenueData, ordersCount, customersCount] = await Promise.all([
      prisma.order.aggregate({
        where: {
          paymentStatus: "PAID",
          createdAt: { gte: startDate },
        },
        _sum: { total: true },
        _count: true,
      }),
      prisma.order.count({
        where: { createdAt: { gte: startDate } },
      }),
      prisma.user.count({
        where: { role: "CUSTOMER", createdAt: { gte: startDate } },
      }),
    ]);

    const totalRevenue = parseFloat(revenueData._sum.total || 0);
    const totalOrders = revenueData._count || 0;
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    const orders = await prisma.order.findMany({
      where: {
        paymentStatus: "PAID",
        createdAt: { gte: startDate },
      },
      select: { total: true, createdAt: true },
    });

    const revenueByDayMap = {};
    orders.forEach((o) => {
      const day = new Date(o.createdAt).toISOString().split("T")[0];
      revenueByDayMap[day] = (revenueByDayMap[day] || 0) + parseFloat(o.total);
    });

    const revenueByDay = Object.entries(revenueByDayMap)
      .map(([date, revenue]) => ({ date, revenue }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const topProductsRaw = await prisma.orderItem.groupBy({
      by: ["productId"],
      _sum: { quantity: true, total: true },
      orderBy: { _sum: { total: "desc" } },
      take: 5,
    });

    const topProducts = await Promise.all(
      topProductsRaw.map(async (item) => {
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
          select: { id: true, name: true },
        });
        return {
          id: item.productId,
          name: product?.name || "Unknown",
          soldCount: item._sum.quantity || 0,
          revenue: parseFloat(item._sum.total || 0),
        };
      }),
    );

    const topCategoriesRaw = await prisma.orderItem.findMany({
      include: {
        product: { select: { categoryId: true } },
      },
    });

    const categoryMap = {};
    topCategoriesRaw.forEach((item) => {
      const catId = item.product?.categoryId;
      if (!catId) return;
      categoryMap[catId] = (categoryMap[catId] || 0) + parseFloat(item.total);
    });

    const topCategories = await Promise.all(
      Object.entries(categoryMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(async ([catId, revenue]) => {
          const category = await prisma.category.findUnique({
            where: { id: catId },
            select: { id: true, name: true },
          });
          return {
            id: catId,
            name: category?.name || "Unknown",
            revenue,
          };
        }),
    );

    res.json({
      success: true,
      message: "Analytics retrieved",
      data: {
        totalRevenue,
        totalOrders,
        avgOrderValue,
        totalCustomers: customersCount,
        revenueChange: 0,
        ordersChange: 0,
        customersChange: 0,
        revenueByDay,
        topProducts,
        topCategories,
      },
    });
  } catch (error) {
    next(error);
  }
});

// ============================================
// INVENTORY
// ============================================
router.get("/inventory", async (req, res, next) => {
  try {
    const { search, filter, page = 1, limit = 20 } = req.query;

    const where = {};

    if (search) {
      where.OR = [
        { variant: { sku: { contains: search, mode: "insensitive" } } },
        {
          variant: {
            product: { name: { contains: search, mode: "insensitive" } },
          },
        },
      ];
    }

    if (filter === "low") {
      where.stockQuantity = { gt: 0, lte: 10 };
    } else if (filter === "out") {
      where.stockQuantity = 0;
    } else if (filter === "healthy") {
      where.stockQuantity = { gt: 10 };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [inventory, total] = await Promise.all([
      prisma.inventory.findMany({
        where,
        include: {
          productVariant: {
            include: {
              product: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: { stockQuantity: "asc" },
        skip,
        take: parseInt(limit),
      }),
      prisma.inventory.count({ where }),
    ]);

    const mapped = inventory.map((inv) => ({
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
      },
    }));

    res.json({
      success: true,
      message: "Inventory retrieved",
      data: mapped,
      meta: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
});

// Inventory update — invalidates product cache because stock affects listings
router.put(
  "/inventory/:id",
  invalidateProductsAfter,
  async (req, res, next) => {
    try {
      const { stockQuantity, lowStockThreshold } = req.body;

      const data = {};
      if (stockQuantity !== undefined)
        data.stockQuantity = parseInt(stockQuantity);
      if (lowStockThreshold !== undefined)
        data.lowStockThreshold = parseInt(lowStockThreshold);

      const inventory = await prisma.inventory.update({
        where: { id: req.params.id },
        data,
      });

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
router.get("/products/:id", productController.getProductById);

router.post(
  "/products",
  validate(createProductSchema),
  invalidateProductsAfter,
  productController.createProduct,
);

router.put(
  "/products/:id",
  validate(updateProductSchema),
  invalidateProductsAfter,
  productController.updateProduct,
);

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
router.get("/orders/:id", orderController.getOrderById);
router.put("/orders/:id/status", orderController.updateOrderStatus);
router.post("/orders/:id/cancel", orderController.cancelOrder);

// ============================================
// CUSTOMERS
// ============================================
router.get("/customers", async (req, res, next) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const where = { role: "CUSTOMER" };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [customers, total] = await Promise.all([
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
        take: parseInt(limit),
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      success: true,
      message: "Customers retrieved",
      data: customers,
      meta: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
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
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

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
// STAFF (Admin users)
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
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "A user with this email already exists",
      });
    }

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

    const data = {};
    if (name !== undefined) data.name = name;
    if (phone !== undefined) data.phone = phone;
    if (isActive !== undefined) data.isActive = isActive;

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
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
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
    res.json({
      success: true,
      message: "Activity log retrieved",
      data: [],
    });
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
