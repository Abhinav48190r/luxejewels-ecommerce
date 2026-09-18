import { Router } from "express";
import cartController from "../controllers/cartController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

// All cart routes require authentication
router.use(requireAuth);

router.get("/", cartController.getCart);
router.post("/add", cartController.addToCart);
router.put("/:id", cartController.updateCartItem);
router.delete("/:id", cartController.removeCartItem);
router.delete("/", cartController.clearCart);

export default router;
