import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requireAuth, optionalAuth } from "../middleware/authMiddleware.js";
import priceAlertService from "../services/priceAlertService.js";
import env from "../config/env.ts";

const router = Router();

// guests can set alerts by email, so creation is limited per IP
const createLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isDevelopment ? 60 : 10,
  message: { success: false, message: "Too many price alerts. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/", createLimiter, optionalAuth, async (req, res, next) => {
  try {
    const { productId, targetPrice, selection, email } = req.body || {};
    if (typeof productId !== "string" || !productId) return res.status(400).json({ success: false, message: "productId is required" });
    if (selection != null && (typeof selection !== "object" || Array.isArray(selection))) return res.status(400).json({ success: false, message: "selection must be an object" });
    const data = await priceAlertService.create({ productId, targetPrice: Number(targetPrice), selection, email, user: req.user });
    res.status(201).json({ success: true, message: "We'll email you when the price drops to your target", data });
  } catch (e) { next(e); }
});

router.post("/cancel", async (req, res, next) => {
  try {
    await priceAlertService.cancelByToken(String(req.body?.id || ""), req.body?.t);
    res.json({ success: true, message: "Price alert stopped" });
  } catch (e) { next(e); }
});

router.get("/mine", requireAuth, async (req, res, next) => {
  try {
    res.json({ success: true, message: "Price alerts", data: await priceAlertService.listMine(req.user) });
  } catch (e) { next(e); }
});

router.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    await priceAlertService.cancel(req.params.id, req.user);
    res.json({ success: true, message: "Price alert removed" });
  } catch (e) { next(e); }
});

export default router;
