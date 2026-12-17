// Price alerts ("tell me when this drops to ₹X").
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";

const OPEN = { notifiedAt: null, cancelledAt: null };
const PRIMARY_IMAGE_URL = { where: { isPrimary: true }, take: 1, select: { url: true } };

export const priceAlertRepository = {
  activeProduct: (id: string) => prisma.product.findFirst({ where: { id, isActive: true }, select: { id: true, name: true, pricingSpec: true } }),

  openCountFor: (email: string) => prisma.priceAlert.count({ where: { email, ...OPEN } }),
  openFor: (email: string, productId: string) => prisma.priceAlert.findFirst({ where: { email, productId, ...OPEN } }),
  create: (data: Prisma.PriceAlertUncheckedCreateInput) => prisma.priceAlert.create({ data }),
  update: (id: string, data: Prisma.PriceAlertUncheckedUpdateInput) => prisma.priceAlert.update({ where: { id }, data }),
  find: (id: string) => prisma.priceAlert.findUnique({ where: { id } }),
  cancel: (id: string) => prisma.priceAlert.update({ where: { id }, data: { cancelledAt: new Date() } }),

  /** A shopper's alerts (by account or email) that were not cancelled, newest first. */
  listMine: (userId: string, email: string) =>
    prisma.priceAlert.findMany({ where: { OR: [{ userId }, { email }], cancelledAt: null }, orderBy: { createdAt: "desc" }, take: 50 }),
  productsForList: (ids: string[]) =>
    prisma.product.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, slug: true, isActive: true, pricingSpec: true, images: PRIMARY_IMAGE_URL },
    }),

  /** Alerts still waiting to fire (oldest batch the checker handles in one pass). */
  waiting: (take: number) => prisma.priceAlert.findMany({ where: OPEN, take }),
  liveProductsForCheck: (ids: string[]) =>
    prisma.product.findMany({
      where: { id: { in: ids }, isActive: true },
      select: { id: true, name: true, slug: true, pricingSpec: true, images: PRIMARY_IMAGE_URL },
    }),
  /** Marks an alert sent; true only for the caller that claimed it (so two servers never mail twice). */
  claim: async (id: string, notifiedPrice: number) =>
    (await prisma.priceAlert.updateMany({ where: { id, notifiedAt: null }, data: { notifiedAt: new Date(), notifiedPrice } })).count > 0,

  rateLogFor: (metalName: string) => prisma.pricingRateLog.findMany({ where: { metal: metalName }, orderBy: { createdAt: "asc" } }),
};
