// /api/newsletter: footer sign-up and the unsubscribe link in newsletter mails.
import { Router, type Request } from "express";
import rateLimit from "express-rate-limit";
import { optionalAuth } from "../middleware/authMiddleware.js";
import newsletterService from "../services/newsletterService.ts";
import env from "../config/env.ts";

const router = Router();
// optionalAuth sets req.user for a signed-in shopper
const userId = (req: Request) => (req as Request & { user?: { id: string } }).user?.id ?? null;

// anyone can sign an address up, so sign-ups are limited per IP
const signupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isDevelopment ? 60 : 8,
  message: { success: false, message: "Too many sign-ups from here. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/", signupLimiter, optionalAuth, async (req, res, next) => {
  try {
    await newsletterService.subscribe({ email: req.body?.email, source: req.body?.source, userId: userId(req) });
    res.status(201).json({ success: true, message: "You're on the list. Look out for a welcome email." });
  } catch (e) { next(e); }
});

router.post("/unsubscribe", async (req, res, next) => {
  try {
    const data = await newsletterService.unsubscribeByToken(String(req.body?.id || ""), req.body?.t);
    res.json({ success: true, message: "You've been unsubscribed", data });
  } catch (e) { next(e); }
});

export default router;
