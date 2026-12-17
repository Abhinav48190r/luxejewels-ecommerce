import { Router } from "express";
import bannerController from "../controllers/bannerController.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";

const router = Router();

// ============================================
// PUBLIC ROUTES
// ============================================
// Get active banners (optionally filtered by ?position=HERO)
router.get("/", bannerController.getBanners);

// ============================================
// ADMIN ROUTES
// ============================================
router.get(
  "/admin/all",
  requireAuth,
  requireAdmin,
  bannerController.getAllBanners,
);
router.get(
  "/admin/:id",
  requireAuth,
  requireAdmin,
  bannerController.getBannerById,
);
router.post("/", requireAuth, requireAdmin, bannerController.createBanner);
router.put("/:id", requireAuth, requireAdmin, bannerController.updateBanner);
router.delete("/:id", requireAuth, requireAdmin, bannerController.deleteBanner);

export default router;
