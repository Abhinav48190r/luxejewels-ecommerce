import { Router } from "express";
import productController from "../controllers/productController.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import validate from "../middleware/validationMiddleware.js";
import {
  createProductSchema,
  updateProductSchema,
  productQuerySchema,
} from "../validators/productValidator.js";

const router = Router();

// ============================================
// PUBLIC ROUTES
// ============================================
router.get("/", validate(productQuerySchema), productController.getAllProducts);
router.get("/featured", productController.getFeaturedProducts);
router.get("/new-arrivals", productController.getNewArrivals);
router.get("/best-sellers", productController.getBestSellers);

// ============================================
// ADMIN ROUTES
// ============================================
router.post(
  "/",
  requireAuth,
  requireAdmin,
  validate(createProductSchema),
  productController.createProduct,
);

router.put(
  "/:id",
  requireAuth,
  requireAdmin,
  validate(updateProductSchema),
  productController.updateProduct,
);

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

router.get(
  "/admin/:id",
  requireAuth,
  requireAdmin,
  productController.getProductById,
);

// Public slug route MUST be last (catch-all)
router.get("/:slug", productController.getProductBySlug);

export default router;
