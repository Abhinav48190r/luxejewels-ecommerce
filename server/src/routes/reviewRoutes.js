import { Router } from "express";
import reviewController from "../controllers/reviewController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import validate from "../middleware/validationMiddleware.js";
import {
  createReviewSchema,
  updateReviewSchema,
} from "../validators/reviewValidator.js";

const router = Router();

// Public routes
router.get("/product/:productId", reviewController.getProductReviews);

// Protected routes
router.post(
  "/product/:productId",
  requireAuth,
  validate(createReviewSchema),
  reviewController.createReview,
);

router.put(
  "/:id",
  requireAuth,
  validate(updateReviewSchema),
  reviewController.updateReview,
);

router.delete("/:id", requireAuth, reviewController.deleteReview);

export default router;
