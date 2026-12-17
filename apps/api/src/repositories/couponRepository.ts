// Coupons.
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";

export const couponRepository = {
  all: () => prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }),

  /** Live coupons a shopper may see: active, in date and not used up. Best first. */
  available: (now: Date, take: number) =>
    prisma.coupon.findMany({
      where: {
        isActive: true,
        startDate: { lte: now },
        expiryDate: { gte: now },
        usedCount: { lt: prisma.coupon.fields.usageLimit },
      },
      select: { id: true, code: true, discountType: true, discountValue: true, minimumOrderAmount: true, maximumDiscount: true, expiryDate: true },
      orderBy: { discountValue: "desc" },
      take,
    }),

  byCode: (code: string) => prisma.coupon.findUnique({ where: { code } }),
  byId: (id: string) => prisma.coupon.findUnique({ where: { id } }),
  create: (data: Prisma.CouponCreateInput) => prisma.coupon.create({ data }),
  update: (id: string, data: Prisma.CouponUpdateInput) => prisma.coupon.update({ where: { id }, data }),
};
