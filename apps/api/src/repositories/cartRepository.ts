// Bag lines (CartItem) and the catalogue lookups the bag needs to price them.
import { Prisma } from "@prisma/client";
import prisma from "../config/database.js";

// what a bag line needs to be priced: product with first image + category, or a set with components
export const BAG_PRODUCT_INCLUDE = { images: { orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }], take: 1 }, category: true };
export const BAG_KIT_INCLUDE = { images: { where: { isPrimary: true }, take: 1 }, components: { include: { stones: true } } };

/** Stored when a line has no configuration (legacy products and sets). */
export const NO_CONFIG = Prisma.DbNull;

export interface CartLineData {
  productId: string | null;
  variantId: string | null;
  kitId: string | null;
  customConfiguration: Prisma.InputJsonValue | typeof Prisma.DbNull;
}

export const cartRepository = {
  linesOf: (userId: string) =>
    prisma.cartItem.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      include: { product: { include: BAG_PRODUCT_INCLUDE }, variant: true, kit: { include: BAG_KIT_INCLUDE } },
    }),

  productsForBag: (ids: string[]) =>
    ids.length ? prisma.product.findMany({ where: { id: { in: ids } }, include: BAG_PRODUCT_INCLUDE }) : Promise.resolve([]),
  kitsForBag: (ids: string[]) =>
    ids.length ? prisma.productKit.findMany({ where: { id: { in: ids } }, include: BAG_KIT_INCLUDE }) : Promise.resolve([]),

  activeKit: (id: string) => prisma.productKit.findFirst({ where: { id, isActive: true }, select: { id: true, setSpec: true } }),
  activeProduct: (id: string) => prisma.product.findFirst({ where: { id, isActive: true }, select: { id: true, name: true, pricingSpec: true } }),
  variantBySku: (productId: string, sku: string) => prisma.productVariant.findFirst({ where: { productId, sku }, select: { id: true } }),
  activeVariant: (productId: string, id: string) => prisma.productVariant.findFirst({ where: { id, productId, isActive: true }, select: { id: true } }),

  couponByCode: (code: string) => prisma.coupon.findUnique({ where: { code } }),
  /** Orders a customer has placed with this coupon (cancelled ones give the use back). */
  couponUsesBy: (userId: string, code: string) =>
    prisma.order.count({ where: { userId, couponCode: code, status: { notIn: ["CANCELLED", "REFUNDED"] } } }),

  findLine: (userId: string, id: string) => prisma.cartItem.findFirst({ where: { id, userId } }),
  findByConfig: (userId: string, configKey: string) => prisma.cartItem.findFirst({ where: { userId, configKey } }),
  createLine: (userId: string, quantity: number, configKey: string, data: CartLineData) =>
    prisma.cartItem.create({ data: { userId, quantity, configKey, ...data } }),
  setQuantity: (id: string, quantity: number) => prisma.cartItem.update({ where: { id }, data: { quantity } }),
  removeLine: (id: string) => prisma.cartItem.delete({ where: { id } }),
  clear: (userId: string) => prisma.cartItem.deleteMany({ where: { userId } }),
};
