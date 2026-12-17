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
// daily base rate for the last N days (public; from the rate-change log)
router.get("/history", async (req, res, next) => {
  try {
    const { default: svc } = await import("../services/priceAlertService.js");
    res.json({ success: true, message: "Rate history", data: await svc.rateHistory(String(req.query.metal || "gold"), Number(req.query.days) || 30) });
  } catch (e) { next(e); }
});
router.post("/quote", engine.quote);

router.get("/admin/master", requireAuth, requireAdmin, engine.getMaster);
router.put("/admin/master", requireAuth, requireAdmin, engine.putMaster);
router.post("/admin/rate", requireAuth, requireAdmin, engine.setRate);
// fetch today's rates from the rate API now (admin button)
router.post("/admin/rate/fetch", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { runFeed } = await import("../pricing/rateFeed.js");
    const status = await runFeed({ userId: req.user.id, force: true });
    res.status(status.ok ? 200 : 502).json({ success: status.ok, message: status.ok ? "Rates fetched" : `Could not fetch rates: ${status.error}`, data: status });
  } catch (e) { next(e); }
});
router.post("/admin/rate/approve", requireAuth, requireAdmin, engine.approveRate);
router.post("/admin/rate/reject", requireAuth, requireAdmin, engine.rejectRate);
router.get("/admin/rate-history", requireAuth, requireAdmin, engine.rateHistory);
router.post("/admin/preview", requireAuth, requireAdmin, engine.preview);

export default router;
