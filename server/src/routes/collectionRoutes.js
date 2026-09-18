import { Router } from "express";
import collectionController from "../controllers/collectionController.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";

const router = Router();

// Public routes
router.get("/", collectionController.getAllCollections);
router.get("/:slug", collectionController.getCollectionBySlug);

// Admin routes
router.post(
  "/",
  requireAuth,
  requireAdmin,
  collectionController.createCollection,
);
router.put(
  "/:id",
  requireAuth,
  requireAdmin,
  collectionController.updateCollection,
);
router.delete(
  "/:id",
  requireAuth,
  requireAdmin,
  collectionController.deleteCollection,
);

export default router;
