import { Router } from "express";
import {
  searchProducts,
  recommendProducts,
  lookupOrder,
  trackShipment,
  addToCart,
  validateCoupon,
} from "../controllers/aiToolController.js";
import { requireAiApiKey } from "../middleware/aiApiKeyAuth.js";

const router = Router();

router.use(requireAiApiKey);

router.get("/products/search", searchProducts);
router.get("/products/recommend", recommendProducts);
router.get("/orders/lookup", lookupOrder);
router.get("/orders/track", trackShipment);
router.post("/cart/add", addToCart);
router.post("/coupons/validate", validateCoupon);

export default router;
