import { activeOnly } from "../middleware/activeOnly.js";
import { Router } from "express";
import productController from "../controllers/productController.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import validate from "../middleware/validationMiddleware.js";
import { productQuerySchema } from "../validators/productValidator.js";

const router = Router();

// ============================================
// ADMIN ROUTES — MUST COME FIRST
// ============================================

// 🆕 Form metadata — pulls all masters in one call
router.get(
  "/admin/form-metadata",
  requireAuth,
  requireAdmin,
  productController.getFormMetadata,
);

router.get(
  "/admin/:id",
  requireAuth,
  requireAdmin,
  productController.getProductById,
);

// Products are created/edited with the 6-step editor: /api/admin/products/spec

router.delete(
  "/:id",
  requireAuth,
  requireAdmin,
  productController.deleteProduct,
);

router.delete(
  "/:id/permanent",
  requireAuth,
  requireAdmin,
  productController.hardDeleteProduct,
);

router.patch(
  "/:id/toggle-active",
  requireAuth,
  requireAdmin,
  productController.toggleProductActive,
);

// ============================================
// PUBLIC ROUTES
// ============================================
router.get("/", validate(productQuerySchema), activeOnly, productController.getAllProducts);
router.get("/facets", productController.getFacets);
router.get("/featured", productController.getFeaturedProducts);
router.get("/new-arrivals", productController.getNewArrivals);
router.get("/best-sellers", productController.getBestSellers);

// Public slug route MUST be last (catch-all)
router.get("/:slug", productController.getProductBySlug);

export default router;
