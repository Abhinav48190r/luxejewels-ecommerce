// Product reviews: shopper side and moderation.
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";

const AUTHOR = { select: { id: true, name: true } };
const HAS_PHOTOS = { NOT: { photos: { isEmpty: true } } };

export interface ReviewFilter {
  productId?: string;
  userId?: string;
  rating?: number;
  verifiedOnly?: boolean;
  search?: string;
}

function moderationWhere(f: ReviewFilter): Prisma.ReviewWhereInput {
  const where: Prisma.ReviewWhereInput = {};
  if (f.productId) where.productId = f.productId;
  if (f.userId) where.userId = f.userId;
  if (f.rating) where.rating = f.rating;
  if (f.verifiedOnly) where.verifiedPurchase = true;
  if (f.search) {
    const q = { contains: f.search, mode: "insensitive" as const };
    where.OR = [{ comment: q }, { title: q }, { user: { name: q } }, { product: { name: q } }];
  }
  return where;
}

export const reviewRepository = {
  activeProduct: (id: string) => prisma.product.findFirst({ where: { id, isActive: true } }),

  /** True when the shopper has a confirmed, shipped or delivered order containing the product. */
  hasBought: async (userId: string, productId: string) =>
    !!(await prisma.order.findFirst({
      // paid online, or cash on delivery that has been delivered; cancelled and refunded orders don't count
      where: {
        userId,
        status: { notIn: ["CANCELLED", "REFUNDED"] },
        OR: [{ paymentStatus: "PAID" }, { status: "DELIVERED" }],
        orderItems: { some: { productId } },
      },
      select: { id: true },
    })),

  findByAuthor: (userId: string, productId: string) => prisma.review.findFirst({ where: { userId, productId } }),
  findOwn: (userId: string, id: string) => prisma.review.findFirst({ where: { id, userId } }),
  findById: (id: string) => prisma.review.findFirst({ where: { id } }),

  create: (data: Prisma.ReviewUncheckedCreateInput) => prisma.review.create({ data, include: { user: AUTHOR } }),
  update: (id: string, data: Prisma.ReviewUpdateInput) => prisma.review.update({ where: { id }, data }),
  remove: (id: string) => prisma.review.delete({ where: { id } }),

  /** One page of a product's reviews plus the totals shown above the list. */
  productPage: async (productId: string, skip: number, take: number, withPhotos: boolean) => {
    const where = withPhotos ? { productId, ...HAS_PHOTOS } : { productId };
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({ where, include: { user: AUTHOR }, orderBy: { createdAt: "desc" }, skip, take }),
      prisma.review.count({ where }),
    ]);
    const [verifiedCount, photoCount] = await Promise.all([
      prisma.review.count({ where: { productId, verifiedPurchase: true } }),
      prisma.review.count({ where: { productId, ...HAS_PHOTOS } }),
    ]);
    const ratingBreakdown = await prisma.review.groupBy({ by: ["rating"], where: { productId }, _count: true });
    const agg = await prisma.review.aggregate({ where: { productId }, _avg: { rating: true } });
    return { reviews, total, verifiedCount, photoCount, ratingBreakdown, averageRating: agg._avg.rating || 0 };
  },

  /** One page for moderation, plus store-wide totals for the header cards. */
  moderationPage: async (filter: ReviewFilter, skip: number, take: number) => {
    const where = moderationWhere(filter);
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: { user: { select: { id: true, name: true, email: true } }, product: { select: { id: true, name: true, slug: true } } },
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.review.count({ where }),
    ]);
    const [agg, verified] = await Promise.all([
      prisma.review.aggregate({ _avg: { rating: true }, _count: { _all: true } }),
      prisma.review.count({ where: { verifiedPurchase: true } }),
    ]);
    return { reviews, total, all: agg._count._all, avgRating: agg._avg.rating || 0, verified };
  },
};
