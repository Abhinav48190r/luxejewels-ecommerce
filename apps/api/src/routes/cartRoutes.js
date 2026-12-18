import { Router } from "express";
import cartController from "../controllers/cartController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

// Public: price a guest bag kept in the browser (same engine and totals as a signed-in cart)
router.post("/guest-quote", cartController.guestQuote);

// Everything else needs a signed-in customer
router.use(requireAuth);

router.get("/", cartController.getCart);
router.post("/add", cartController.addToCart);
router.post("/merge", cartController.mergeGuestBag);
router.put("/:id", cartController.updateCartItem);
router.delete("/:id", cartController.removeCartItem);
router.delete("/", cartController.clearCart);

export default router;
