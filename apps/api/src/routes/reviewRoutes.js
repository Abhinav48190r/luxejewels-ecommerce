import { Router } from "express";
import reviewController from "../controllers/reviewController.js";
import { requireAuth, optionalAuth } from "../middleware/authMiddleware.js";
import validate from "../middleware/validationMiddleware.js";
import {
  createReviewSchema,
  updateReviewSchema,
} from "../validators/reviewValidator.js";

import rateLimit from "express-rate-limit";
import { upload, uploadBufferToCloudinary } from "../middleware/upload.js";
import { cloudinaryReady } from "../config/cloudinary.js";

const router = Router();

// Customers attach up to 3 photos to a review. Images only, 5 MB each, resized on Cloudinary.
const photoLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  message: { success: false, message: "Too many photo uploads. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});
router.post("/photos", requireAuth, photoLimiter, upload.array("photos", 3), async (req, res, next) => {
  try {
    if (!cloudinaryReady) return res.status(503).json({ success: false, message: "Photo uploads aren't set up on this server" });
    const files = req.files || [];
    if (!files.length) return res.status(400).json({ success: false, message: "Choose at least one photo" });
    const urls = [];
    for (const f of files) {
      const r = await uploadBufferToCloudinary(f.buffer, "reviews", {
        transformation: [{ width: 1600, height: 1600, crop: "limit" }, { quality: "auto:good", fetch_format: "auto" }],
      });
      urls.push(r.secure_url);
    }
    res.status(201).json({ success: true, message: "Photos uploaded", data: { urls } });
  } catch (e) {
    if (/Invalid image|Invalid file|unsupported/i.test(e.message || "")) return res.status(400).json({ success: false, message: "That file isn't a photo we can use" });
    next(e);
  }
});

// Public routes
// optionalAuth: a signed-in shopper also gets their own review back (meta.mine)
router.get("/product/:productId", optionalAuth, reviewController.getProductReviews);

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
