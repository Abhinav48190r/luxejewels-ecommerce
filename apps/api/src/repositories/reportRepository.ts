// Read-only queries behind the dashboard, analytics and the sales report.
import prisma from "../config/database.js";

const paidBetween = (gte: Date, lt?: Date) => ({ paymentStatus: "PAID" as const, createdAt: lt ? { gte, lt } : { gte } });
const productCard = { id: true, name: true, slug: true, images: { where: { isPrimary: true }, take: 1, select: { url: true } } } as const;

export const reportRepository = {
  async dashboardSnapshot(startDate: Date, prevStartDate: Date) {
    const [
      totalOrders, totalCustomers, totalProducts, revenue, prevRevenue,
      pendingOrders, confirmedOrders, shippedOrders, deliveredOrders, cancelledOrders, refundedCount,
      recentOrders, lowStock, paidOrders, statusGroups,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.order.aggregate({ where: paidBetween(startDate), _sum: { total: true } }),
      prisma.order.aggregate({ where: paidBetween(prevStartDate, startDate), _sum: { total: true } }),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: "CONFIRMED" } }),
      prisma.order.count({ where: { status: "SHIPPED" } }),
      prisma.order.count({ where: { status: "DELIVERED" } }),
      prisma.order.count({ where: { status: "CANCELLED" } }),
      prisma.order.count({ where: { paymentStatus: "REFUNDED" } }),
      prisma.order.findMany({ take: 8, orderBy: { createdAt: "desc" }, include: { user: { select: { name: true, email: true } } } }),
      // same source and threshold as the Inventory page (orders decrement the Inventory table)
      prisma.inventory.findMany({
        where: { stockQuantity: { lte: 10 }, productVariant: { isActive: true, product: { isActive: true } }, NOT: { stockQuantity: 0, productVariant: { madeToOrder: true } } },
        take: 6,
        include: { productVariant: { select: { id: true, sku: true, product: { select: { name: true, slug: true } } } } },
        orderBy: { stockQuantity: "asc" },
      }),
      prisma.order.findMany({ where: paidBetween(startDate), select: { total: true, createdAt: true }, orderBy: { createdAt: "asc" } }),
      prisma.order.groupBy({ by: ["status"], _count: true }),
    ]);
    return {
      totalOrders, totalCustomers, totalProducts, revenue, prevRevenue,
      pendingOrders, confirmedOrders, shippedOrders, deliveredOrders, cancelledOrders, refundedCount,
      recentOrders, lowStock, paidOrders, statusGroups,
    };
  },

  async analyticsSnapshot(startDate: Date, endDate: Date, prevStartDate: Date) {
    const inPeriod = { createdAt: { gte: startDate, lt: endDate } };
    const inPrev = { createdAt: { gte: prevStartDate, lt: startDate } };
    const [revenue, prevRevenue, orders, prevOrders, customers, prevCustomers, paidOrders, newCustomers, statusGroups, paymentGroups] =
      await Promise.all([
        prisma.order.aggregate({ where: paidBetween(startDate, endDate), _sum: { total: true }, _count: true }),
        prisma.order.aggregate({ where: paidBetween(prevStartDate, startDate), _sum: { total: true }, _count: true }),
        prisma.order.count({ where: inPeriod }),
        prisma.order.count({ where: inPrev }),
        prisma.user.count({ where: { role: "CUSTOMER", ...inPeriod } }),
        prisma.user.count({ where: { role: "CUSTOMER", ...inPrev } }),
        prisma.order.findMany({ where: paidBetween(startDate, endDate), select: { total: true, createdAt: true }, orderBy: { createdAt: "asc" } }),
        prisma.user.findMany({ where: { role: "CUSTOMER", ...inPeriod }, select: { createdAt: true }, orderBy: { createdAt: "asc" } }),
        prisma.order.groupBy({ by: ["status"], where: inPeriod, _count: true }),
        prisma.order.groupBy({ by: ["paymentMethod"], where: { ...inPeriod, paymentMethod: { not: null } }, _count: true }),
      ]);
    return { revenue, prevRevenue, orders, prevOrders, customers, prevCustomers, paidOrders, newCustomers, statusGroups, paymentGroups };
  },

  /** Paid order lines in the period with the product's metal and category. */
  paidItems: (startDate: Date, endDate?: Date) =>
    prisma.orderItem.findMany({
      where: { order: paidBetween(startDate, endDate) },
      select: { quantity: true, total: true, orderId: true, productId: true, product: { select: { metalType: true, categoryId: true } } },
    }),

  /** Products ranked by quantity or revenue over paid orders in the period. */
  topSellers: (startDate: Date, endDate: Date | undefined, by: "quantity" | "total", take: number) =>
    prisma.orderItem.groupBy({
      by: ["productId"],
      // order lines of deleted products keep their history but have no productId
      where: { productId: { not: null }, order: paidBetween(startDate, endDate) },
      _sum: { quantity: true, total: true },
      orderBy: { _sum: { [by]: "desc" } },
      take,
    }),

  mostWishlisted: (take: number) =>
    prisma.wishlistItem.groupBy({
      by: ["productId"],
      where: { productId: { not: null } },
      _count: { productId: true },
      orderBy: { _count: { productId: "desc" } },
      take,
    }),

  productCards: (ids: string[]) => (ids.length ? prisma.product.findMany({ where: { id: { in: ids } }, select: productCard }) : Promise.resolve([])),

  categoryNames: (ids: string[]) =>
    ids.length ? prisma.category.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, slug: true } }) : Promise.resolve([]),

  salesOrders: (startDate: Date, endDate: Date) =>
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
};
