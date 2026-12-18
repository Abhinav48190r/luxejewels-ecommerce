import reviewService from "../services/reviewService.js";
import { sendSuccess } from "../utils/response.js";

class ReviewController {
  async createReview(req, res, next) {
    try {
      const review = await reviewService.createReview(
        req.user.id,
        req.params.productId,
        req.body,
      );
      sendSuccess(res, "Review created successfully", review, null, 201);
    } catch (error) {
      next(error);
    }
  }

  async getProductReviews(req, res, next) {
    try {
      const result = await reviewService.getProductReviews(
        req.params.productId,
        req.query.page,
        req.query.limit,
        { withPhotos: req.query.photos === "1", viewerId: req.user?.id || null },
      );
      // the answer carries the viewer's own review, so no shared cache may keep it
      if (req.user) res.set("Cache-Control", "private, no-store");
      sendSuccess(
        res,
        "Reviews retrieved successfully",
        result.reviews,
        result.meta,
      );
    } catch (error) {
      next(error);
    }
  }

  async updateReview(req, res, next) {
    try {
      const review = await reviewService.updateReview(
        req.user.id,
        req.params.id,
        req.body,
      );
      sendSuccess(res, "Review updated successfully", review);
    } catch (error) {
      next(error);
    }
  }

  async deleteReview(req, res, next) {
    try {
      const result = await reviewService.deleteReview(
        req.user.id,
        req.params.id, { asAdmin: req.user.role === "ADMIN" && req.baseUrl.startsWith("/api/admin") },
      );
      sendSuccess(res, "Review deleted successfully", result);
    } catch (error) {
      next(error);
    }
  }

  // Admin methods
  async getAllReviews(req, res, next) {
    try {
      const result = await reviewService.getAllReviews(req.query);
      sendSuccess(
        res,
        "Reviews retrieved successfully",
        result.reviews,
        result.meta,
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new ReviewController();
