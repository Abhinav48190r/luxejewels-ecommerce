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
