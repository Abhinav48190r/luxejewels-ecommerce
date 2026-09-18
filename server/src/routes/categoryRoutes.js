import { Router } from "express";
import categoryController from "../controllers/categoryController.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";

const router = Router();

// Public routes
router.get("/", categoryController.getAllCategories);
router.get("/:slug", categoryController.getCategoryBySlug);

// Admin routes
router.post("/", requireAuth, requireAdmin, categoryController.createCategory);
router.put(
  "/:id",
  requireAuth,
  requireAdmin,
  categoryController.updateCategory,
);
router.delete(
  "/:id",
  requireAuth,
  requireAdmin,
  categoryController.deleteCategory,
);

export default router;
