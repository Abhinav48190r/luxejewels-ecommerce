import { Router } from "express";
import wishlistController from "../controllers/wishlistController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

// All wishlist routes require authentication
router.use(requireAuth);

router.get("/", wishlistController.getWishlist);
router.post("/add", wishlistController.addToWishlist);
router.delete("/:id", wishlistController.removeFromWishlist);
router.post("/:id/move-to-cart", wishlistController.moveToCart);

export default router;
