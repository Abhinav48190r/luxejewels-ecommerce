// Reads and writes behind the chat assistant's tools (search, recommend, order lookup,
// shipment tracking, add to bag, coupon check).
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";

export interface AiProductFilter {
  search?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
}

const PRIMARY_IMAGE_URL = { where: { isPrimary: true }, take: 1, select: { url: true } };

function liveProducts(f: AiProductFilter): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { isActive: true };
  if (f.search) {
    const q = { contains: f.search, mode: "insensitive" as const };
    where.OR = [{ name: q }, { brand: q }, { shortDescription: q }, { metalType: q }, { stoneType: q }];
  }
  if (f.category) where.category = { slug: f.category };
  if (f.minPrice || f.maxPrice) {
    where.basePrice = {
      ...(f.minPrice && { gte: parseFloat(f.minPrice) }),
      ...(f.maxPrice && { lte: parseFloat(f.maxPrice) }),
    };
  }
  return where;
}

export const aiToolRepository = {
  /** Matching live products, newest first. */
  search: (f: AiProductFilter, take: number) =>
    prisma.product.findMany({
      where: liveProducts(f),
      take,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        basePrice: true,
        compareAtPrice: true,
        discount: true,
        metalType: true,
        stoneType: true,
        category: { select: { name: true, slug: true } },
        images: PRIMARY_IMAGE_URL,
      },
    }),

  /** Live products, best sellers and featured pieces first. */
  recommend: (f: AiProductFilter, take: number) =>
    prisma.product.findMany({
      where: liveProducts(f),
      take,
      orderBy: [{ isBestSeller: "desc" }, { isFeatured: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        basePrice: true,
        shortDescription: true,
        category: { select: { name: true, slug: true } },
        images: PRIMARY_IMAGE_URL,
        reviews: { select: { rating: true } },
        _count: { select: { reviews: true } },
      },
    }),

  /** An order only when both its number and its customer's email match. */
  orderByNumberAndEmail: (orderNumber: string, email: string) =>
    prisma.order.findFirst({
      where: { orderNumber, user: { email } },
      include: {
        orderItems: { select: { productName: true, variantSku: true, quantity: true, price: true, total: true } },
        shippingInfo: true,
        statusHistory: { orderBy: { createdAt: "desc" }, take: 5 },
      },
    }),

  shipmentByTracking: (trackingNumber: string) =>
    prisma.shippingInfo.findFirst({
      where: { trackingNumber },
      include: { order: { select: { orderNumber: true, status: true, estimatedDelivery: true, shippedAt: true, deliveredAt: true } } },
    }),

  // ---- add to bag
  accountByEmail: (email: string) => prisma.user.findUnique({ where: { email }, select: { id: true, isActive: true } }),
  activeProduct: (id: string) => prisma.product.findFirst({ where: { id, isActive: true }, select: { id: true, name: true } }),
  activeVariantExists: async (productId: string, id: string) => !!(await prisma.productVariant.findFirst({ where: { id, productId, isActive: true }, select: { id: true } })),
  bagLine: (userId: string, productId: string, variantId: string | null) => prisma.cartItem.findFirst({ where: { userId, productId, variantId } }),
  setBagQuantity: (id: string, quantity: number) => prisma.cartItem.update({ where: { id }, data: { quantity } }),
  addBagLine: (userId: string, productId: string, variantId: string | null, quantity: number) =>
    prisma.cartItem.create({ data: { userId, productId, variantId, quantity } }),
  bagLineCount: (userId: string) => prisma.cartItem.count({ where: { userId } }),

  couponByCode: (code: string) => prisma.coupon.findUnique({ where: { code } }),
};
