import prisma from "../config/database.js";

class ReviewService {
  async createReview(userId, productId, reviewData) {
    // Check if product exists
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        isActive: true,
      },
    });

    if (!product) {
      throw new Error("Product not found");
    }

    // Check if user has purchased this product
    const purchase = await prisma.order.findFirst({
      where: {
        userId,
        status: { in: ["DELIVERED", "SHIPPED", "CONFIRMED"] },
        orderItems: {
          some: {
            productId,
          },
        },
      },
    });

    // Check if user already reviewed
    const existingReview = await prisma.review.findFirst({
      where: {
        userId,
        productId,
      },
    });

    if (existingReview) {
      throw new Error("You have already reviewed this product");
    }

    return await prisma.review.create({
      data: {
        userId,
        productId,
        rating: reviewData.rating,
        title: reviewData.title,
        comment: reviewData.comment,
        verifiedPurchase: !!purchase,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  async getProductReviews(productId, page = 1, limit = 10) {
    page = Math.max(1, parseInt(page) || 1);
    limit = Math.min(50, Math.max(1, parseInt(limit) || 10));
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: { productId },
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.review.count({ where: { productId } }),
    ]);

    // Calculate rating summary
    const ratingSummary = await prisma.review.groupBy({
      by: ["rating"],
      where: { productId },
      _count: true,
    });

    // Average across ALL reviews of the product, not just the current page
    const agg = await prisma.review.aggregate({
      where: { productId },
      _avg: { rating: true },
    });
    const averageRating = agg._avg.rating || 0;

    return {
      reviews,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        averageRating: parseFloat(averageRating.toFixed(1)),
        ratingBreakdown: ratingSummary,
      },
    };
  }

  async updateReview(userId, reviewId, updateData) {
    const review = await prisma.review.findFirst({
      where: {
        id: reviewId,
        userId,
      },
    });

    if (!review) {
      throw new Error("Review not found");
    }

    return await prisma.review.update({
      where: { id: reviewId },
      data: updateData,
    });
  }

  async deleteReview(userId, reviewId) {
    const review = await prisma.review.findFirst({
      where: {
        id: reviewId,
        userId,
      },
    });

    if (!review) {
      throw new Error("Review not found");
    }

    await prisma.review.delete({
      where: { id: reviewId },
    });

    return { message: "Review deleted successfully" };
  }

  async getAllReviews(query) {
    const { productId, userId } = query;
    const rating = parseInt(query.rating);
    const search = String(query.search || "").trim();
    const page = Math.max(1, parseInt(query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(query.limit) || 10));

    const where = {};
    if (productId) where.productId = productId;
    if (userId) where.userId = userId;
    if (rating >= 1 && rating <= 5) where.rating = rating;
    if (query.verified === "true") where.verifiedPurchase = true;
    if (search) {
      where.OR = [
        { comment: { contains: search, mode: "insensitive" } },
        { title: { contains: search, mode: "insensitive" } },
        { user: { name: { contains: search, mode: "insensitive" } } },
        { product: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.review.count({ where }),
    ]);

    // stats over ALL reviews (not just this page), for the admin header cards
    const [agg, verified] = await Promise.all([
      prisma.review.aggregate({ _avg: { rating: true }, _count: { _all: true } }),
      prisma.review.count({ where: { verifiedPurchase: true } }),
    ]);

    return {
      reviews,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        stats: { total: agg._count._all, avgRating: Math.round((agg._avg.rating || 0) * 10) / 10, verified },
      },
    };
  }
}

export default new ReviewService();
