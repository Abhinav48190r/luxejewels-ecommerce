import { Router } from "express";
import orderController from "../controllers/orderController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import validate from "../middleware/validationMiddleware.js";
import { createOrderSchema } from "../validators/orderValidator.js";
import { orderPerUserLimiter, orderPerIpLimiter } from "../middleware/rateLimiter.js";

const router = Router();

// All order routes require authentication
router.use(requireAuth);

// ============================================
// CUSTOMER ROUTES
// ============================================

// Create a new order
router.post("/", orderPerIpLimiter, orderPerUserLimiter, validate(createOrderSchema), orderController.createOrder);

// Get logged-in user's orders
router.get("/my-orders", orderController.getMyOrders);

// Cancel own order (must be before /:id route)
router.post("/:id/cancel", orderController.cancelMyOrder);

// Get single order by ID
router.get("/:id", orderController.getOrderById);

export default router;
