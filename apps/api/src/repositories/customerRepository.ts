// Customer accounts (role CUSTOMER) and the email log, for the admin Customers pages.
import prisma from "../config/database.js";

const BASE = { role: "CUSTOMER" as const };

export const customerRepository = {
  async page({ search, filter }: { search?: string; filter?: string }, skip: number, take: number) {
    const where: Record<string, unknown> = { ...BASE };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search } },
      ];
    }
    if (filter === "active") where.isActive = true;
    else if (filter === "inactive") where.isActive = false;
    else if (filter === "buyers") where.orders = { some: {} };
    const [rows, total, active, inactive, buyers] = await Promise.all([
      prisma.user.findMany({
        where,
        select: { id: true, name: true, email: true, phone: true, isActive: true, createdAt: true, _count: { select: { orders: true, addresses: true } } },
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.user.count({ where }),
      prisma.user.count({ where: { ...BASE, isActive: true } }),
      prisma.user.count({ where: { ...BASE, isActive: false } }),
      prisma.user.count({ where: { ...BASE, orders: { some: {} } } }),
    ]);
    return { rows, total, active, inactive, buyers };
  },

  /** One customer's account page: profile, addresses, latest orders and what they have paid. */
  async detail(id: string) {
    const customer = await prisma.user.findFirst({
      where: { ...BASE, id },
      select: {
        id: true, name: true, email: true, phone: true, isActive: true, createdAt: true,
        addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }], select: { id: true, fullName: true, phone: true, addressLine1: true, addressLine2: true, city: true, state: true, postalCode: true, country: true, isDefault: true } },
        orders: { orderBy: { createdAt: "desc" }, take: 20, select: { id: true, orderNumber: true, status: true, paymentStatus: true, paymentMethod: true, total: true, createdAt: true, _count: { select: { orderItems: true } } } },
        _count: { select: { orders: true, reviews: true } },
      },
    });
    if (!customer) return null;
    const [paid, wishlist] = await Promise.all([
      prisma.order.aggregate({ where: { userId: id, paymentStatus: "PAID" }, _sum: { total: true }, _count: true }),
      prisma.wishlistItem.count({ where: { userId: id } }),
    ]);
    const { orders, addresses, _count, ...profile } = customer;
    return {
      ...profile, addresses, orders,
      stats: { orders: _count.orders, paidOrders: paid._count, spent: Number(paid._sum.total ?? 0), reviews: _count.reviews, wishlist },
    };
  },

  findRole: (id: string) => prisma.user.findUnique({ where: { id }, select: { id: true, role: true } }),

  setActive: (id: string, isActive: boolean) =>
    prisma.user.update({ where: { id }, data: { isActive }, select: { id: true, name: true, email: true, isActive: true } }),

  async emailPage(kind: string | undefined, skip: number, take: number) {
    const where = kind ? { kind } : {};
    const [rows, total] = await Promise.all([
      prisma.emailLog.findMany({
        where, orderBy: { createdAt: "desc" }, skip, take,
        select: { id: true, to: true, subject: true, kind: true, status: true, error: true, previewUrl: true, createdAt: true },
      }),
      prisma.emailLog.count({ where }),
    ]);
    return { rows, total };
  },

  findEmail: (id: string) => prisma.emailLog.findUnique({ where: { id } }),
};
