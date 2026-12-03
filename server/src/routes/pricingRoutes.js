import { Router } from "express";
import engine from "../controllers/pricingEngineController.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";

const router = Router();

// ============================================
// PUBLIC
// ============================================

// ============================================
// NEW PRICING ENGINE (single source of truth)
// ============================================
router.get("/today", engine.publicRates);
router.post("/quote", engine.quote);

router.get("/admin/master", requireAuth, requireAdmin, engine.getMaster);
router.put("/admin/master", requireAuth, requireAdmin, engine.putMaster);
router.post("/admin/rate", requireAuth, requireAdmin, engine.setRate);
router.post("/admin/rate/approve", requireAuth, requireAdmin, engine.approveRate);
router.post("/admin/rate/reject", requireAuth, requireAdmin, engine.rejectRate);
router.get("/admin/rate-history", requireAuth, requireAdmin, engine.rateHistory);
router.post("/admin/preview", requireAuth, requireAdmin, engine.preview);

export default router;
