import { reviewRepository as repo } from "../repositories/reviewRepository.ts";
import env from "../config/env.ts";
import { deleteFromCloudinary, extractPublicIdFromUrl } from "../middleware/upload.js";

// Only photos uploaded through our own review upload (Cloudinary reviews folder) are accepted.
const PHOTO_PREFIX = () => `https://res.cloudinary.com/${env.cloudinary.cloudName}/image/upload/`;
const checkPhotos = (photos) => {
  if (photos == null) return undefined;
  const list = [...new Set(photos)].slice(0, 3);
  for (const u of list) {
    if (!u.startsWith(PHOTO_PREFIX()) || !u.includes("/luxejewels/reviews/")) {
      const e = new Error("Photos must be uploaded with the review form"); e.statusCode = 400; throw e;
    }
  }
  return list;
};

class ReviewService {
  async createReview(userId, productId, reviewData) {
    const product = await repo.activeProduct(productId);
    if (!product) {
      throw new Error("Product not found");
    }

    // a review is marked verified when the shopper has bought the product
    const bought = await repo.hasBought(userId, productId);

    if (await repo.findByAuthor(userId, productId)) {
      throw new Error("You have already reviewed this product");
    }

    return await repo.create({
      userId,
      productId,
      rating: reviewData.rating,
      title: reviewData.title,
      comment: reviewData.comment,
      photos: checkPhotos(reviewData.photos) || [],
      verifiedPurchase: bought,
    });
  }

  async getProductReviews(productId, page = 1, limit = 10, { withPhotos = false, viewerId = null } = {}) {
    page = Math.max(1, parseInt(page) || 1);
    limit = Math.min(50, Math.max(1, parseInt(limit) || 10));
    const skip = (page - 1) * limit;

    const [{ reviews, total, verifiedCount, photoCount, ratingBreakdown, averageRating }, mine] = await Promise.all([
      repo.productPage(productId, skip, limit, withPhotos),
      // a signed-in shopper's own review, so the page offers "Edit" instead of a second review
      viewerId ? repo.findByAuthor(viewerId, productId) : null,
    ]);

    return {
      reviews,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        averageRating: parseFloat(averageRating.toFixed(1)),
        ratingBreakdown,
        verifiedCount,
        photoCount,
        mine: mine ? { id: mine.id, rating: mine.rating, title: mine.title, comment: mine.comment, photos: mine.photos, verifiedPurchase: mine.verifiedPurchase } : null,
      },
    };
  }

  async updateReview(userId, reviewId, updateData) {
    const review = await repo.findOwn(userId, reviewId);

    if (!review) {
      throw new Error("Review not found");
    }

    const data = { ...updateData };
    if (data.photos !== undefined) data.photos = checkPhotos(data.photos);
    // the shopper may have bought the piece since writing the review
    data.verifiedPurchase = await repo.hasBought(userId, review.productId);
    const updated = await repo.update(reviewId, data);
    // photos taken off the review are removed from Cloudinary (best effort)
    if (data.photos) {
      for (const url of (review.photos || []).filter((u) => !data.photos.includes(u))) {
        const id = extractPublicIdFromUrl(url);
        if (id) deleteFromCloudinary(id).catch(() => {});
      }
    }
    return updated;
  }

  // customers delete their own review; admins (moderation) any review
  async deleteReview(userId, reviewId, { asAdmin = false } = {}) {
    const review = asAdmin ? await repo.findById(reviewId) : await repo.findOwn(userId, reviewId);

    if (!review) {
      throw new Error("Review not found");
    }

    await repo.remove(reviewId);
    // remove its photos from Cloudinary (best effort)
    for (const url of review.photos || []) {
      const id = extractPublicIdFromUrl(url);
      if (id) deleteFromCloudinary(id).catch(() => {});
    }

    return { message: "Review deleted successfully" };
  }

  async getAllReviews(query) {
    const { productId, userId } = query;
    const rating = parseInt(query.rating);
    const search = String(query.search || "").trim();
    const page = Math.max(1, parseInt(query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(query.limit) || 10));

    const skip = (page - 1) * limit;
    const { reviews, total, all, avgRating, verified } = await repo.moderationPage(
      {
        productId: productId || undefined,
        userId: userId || undefined,
        rating: rating >= 1 && rating <= 5 ? rating : undefined,
        verifiedOnly: query.verified === "true",
        search: search || undefined,
      },
      skip,
      limit,
    );

    return {
      reviews,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        stats: { total: all, avgRating: Math.round(avgRating * 10) / 10, verified },
      },
    };
  }
}

export default new ReviewService();
