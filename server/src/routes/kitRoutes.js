import { activeOnly } from "../middleware/activeOnly.js";
import { Router } from "express";
import kitController from "../controllers/kitController.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import { invalidateProductsAfter } from "../middleware/invalidateCache.js";
import { saveSpecSet } from "../pricing/setSpecService.js";

const router = Router();

// ============================================
// PUBLIC ROUTES
// ============================================
router.get("/", activeOnly, kitController.getAllKits);
router.get("/featured", kitController.getFeaturedKits);
router.get("/new-arrivals", kitController.getNewArrivalKits);
router.get("/best-sellers", kitController.getBestSellerKits);

// ============================================
// ADMIN — set form (pricing engine setSpec)
// ============================================
const setSave = (getId) => async (req, res, next) => {
  try {
    const out = await saveSpecSet(getId(req), req.body || {});
    res.status(getId(req) ? 200 : 201).json({
      success: true,
      message: out.warnings.length ? out.warnings[0] : "Set saved",
      data: out.kit,
      meta: { warnings: out.warnings, errors: out.errors },
    });
  } catch (e) { next(e); }
};
router.post("/spec", requireAuth, requireAdmin, setSave(() => null));
router.put("/:id/spec", requireAuth, requireAdmin, setSave((req) => req.params.id));

// ============================================
// ADMIN ROUTES — NO validate() middleware
// ============================================


router.delete(
  "/:id",
  requireAuth,
  requireAdmin,
  invalidateProductsAfter,
  kitController.deleteKit,
);

router.delete(
  "/:id/permanent",
  requireAuth,
  requireAdmin,
  invalidateProductsAfter,
  kitController.hardDeleteKit,
);

router.patch(
  "/:id/toggle-active",
  requireAuth,
  requireAdmin,
  invalidateProductsAfter,
  kitController.toggleKitActive,
);

router.get("/admin/:id", requireAuth, requireAdmin, kitController.getKitById);

// Public slug route MUST be last
router.get("/:slug", kitController.getKitBySlug);

export default router;
