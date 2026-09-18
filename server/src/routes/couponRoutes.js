import { Router } from "express";
import couponController from "../controllers/couponController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

// Public — anyone can view available coupons
router.get("/available", couponController.getAvailableCoupons);

// Protected — validate a coupon against an order
router.post("/validate", requireAuth, couponController.validateCoupon);

export default router;
