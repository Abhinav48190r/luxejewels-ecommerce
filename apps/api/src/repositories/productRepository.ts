// Products. Grows as product queries move here from productService (M1, D-1.21).
import prisma from "../config/database.js";

export type ProductFlags = Partial<Record<"isActive" | "isFeatured" | "isBestSeller" | "isNewArrival", boolean>>;

export const productRepository = {
  findSpec: (id: string) => prisma.product.findUnique({ where: { id }, select: { id: true, pricingSpec: true } }),
  updateFlags: (id: string, data: ProductFlags) => prisma.product.update({ where: { id }, data }),
};
