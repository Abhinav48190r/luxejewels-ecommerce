// Stock of single variants, for the product page, the bag and checkout.
import prisma from "../config/database.js";

const LEVEL = { id: true, productId: true, sku: true, madeToOrder: true, inventory: { select: { stockQuantity: true } } };

export const stockRepository = {
  bySkus: (skus: string[]) => (skus.length ? prisma.productVariant.findMany({ where: { sku: { in: skus } }, select: LEVEL }) : Promise.resolve([])),
  byIds: (ids: string[]) => (ids.length ? prisma.productVariant.findMany({ where: { id: { in: ids } }, select: LEVEL }) : Promise.resolve([])),
};
