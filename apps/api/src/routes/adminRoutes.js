// /api/admin — every route here needs a signed-in staff member whose role grants the
// route's module (config/adminAccess.ts). Each area lives in its own router.
import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  invalidateCategoriesAfter,
  invalidateCollectionsAfter,
} from "../middleware/invalidateCache.js";
import categoryController from "../controllers/categoryController.js";
import collectionController from "../controllers/collectionController.js";
import orderController from "../controllers/orderController.js";
import reviewController from "../controllers/reviewController.js";
import couponController from "../controllers/couponController.js";
import activityService from "../services/activityService.js";
import settingsService from "../services/settingsService.js";
import paymentService from "../services/paymentService.js";
import invoiceService from "../services/invoiceService.ts";
import { invalidateProductCache } from "../utils/cache.js";
import reportRoutes from "./admin/reportRoutes.js";
import inventoryRoutes from "./admin/inventoryRoutes.js";
import productRoutes from "./admin/productRoutes.js";
import customerRoutes from "./admin/customerRoutes.js";
import newsletterRoutes from "./admin/newsletterRoutes.ts";
import contentRoutes from "./admin/contentRoutes.ts";
import staffRoutes from "./staffRoutes.ts";

const router = Router();
const h = (fn) => (req, res, next) => fn(req, res).catch(next);

router.use(requireAuth);
router.use(requireAdmin);

router.use(reportRoutes); // dashboard, analytics, sales report
router.use(inventoryRoutes);
router.use(productRoutes); // products and sets
router.use(customerRoutes); // customers, abandoned bags, email log
router.use(newsletterRoutes); // newsletter sign-ups
router.use(contentRoutes); // info pages and contact messages
router.use(staffRoutes); // staff and roles (owner only)

// ---- categories and collections
router.get("/categories", categoryController.getAllCategories);
router.post("/categories", invalidateCategoriesAfter, categoryController.createCategory);
router.put("/categories/:id", invalidateCategoriesAfter, categoryController.updateCategory);
router.delete("/categories/:id", invalidateCategoriesAfter, categoryController.deleteCategory);

router.get("/collections", collectionController.getAllCollections);
router.post("/collections", invalidateCollectionsAfter, collectionController.createCollection);
router.put("/collections/:id", invalidateCollectionsAfter, collectionController.updateCollection);
router.delete("/collections/:id", invalidateCollectionsAfter, collectionController.deleteCollection);

// ---- orders
router.get("/orders", orderController.getAllOrders);
router.get("/orders/:id", orderController.getOrderByIdAdmin);
router.get("/orders/:id/invoice", h(async (req, res) => {
  res.json({ success: true, message: "Invoice", data: await invoiceService.forOrder(req.params.id) });
}));
// the order's payment attempts and refunds
router.get("/orders/:id/payment", h(async (req, res) => {
  res.json({ success: true, message: "Payment", data: await paymentService.paymentDetail(req.params.id) });
}));
router.put("/orders/:id/status", orderController.updateOrderStatus);
router.post("/orders/:id/cancel", orderController.cancelOrder);

// ---- activity log
router.get("/activity", h(async (req, res) => {
  const { rows, meta } = await activityService.list(req.query);
  res.json({ success: true, message: "Activity log retrieved", data: rows, meta });
}));

// ---- store settings
router.get("/settings", h(async (_req, res) => {
  res.json({ success: true, message: "Settings", data: await settingsService.get() });
}));
router.put("/settings/:section", h(async (req, res) => {
  const data = await settingsService.update(req.params.section, req.body || {});
  invalidateProductCache(); // shipping / payment rules show on cached pages
  res.json({ success: true, message: "Settings saved", data });
}));

// ---- reviews and coupons
router.get("/reviews", reviewController.getAllReviews);
router.delete("/reviews/:id", reviewController.deleteReview);

router.get("/coupons", couponController.getAllCoupons);
router.post("/coupons", couponController.createCoupon);
router.put("/coupons/:id", couponController.updateCoupon);
router.delete("/coupons/:id", couponController.deleteCoupon);

export default router;
