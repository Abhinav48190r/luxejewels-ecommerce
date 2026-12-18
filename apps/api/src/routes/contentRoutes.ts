// /api/pages/:slug (info pages) and /api/contact (the contact form).
import { Router, type Request } from "express";
import rateLimit from "express-rate-limit";
import { optionalAuth } from "../middleware/authMiddleware.js";
import contentService from "../services/contentService.ts";
import contactService from "../services/contactService.ts";
import env from "../config/env.ts";

export const pagesRouter = Router();
pagesRouter.get("/:slug", async (req, res, next) => {
  try {
    res.json({ success: true, message: "Page", data: await contentService.get(req.params.slug) });
  } catch (e) { next(e); }
});

export const contactRouter = Router();
// optionalAuth sets req.user for a signed-in shopper
const userId = (req: Request) => (req as Request & { user?: { id: string } }).user?.id ?? null;
// anyone can send a message, so it is limited per IP
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isDevelopment ? 50 : 5,
  message: { success: false, message: "Too many messages from here. Please try again later, or email us." },
  standardHeaders: true,
  legacyHeaders: false,
});
contactRouter.post("/", contactLimiter, optionalAuth, async (req, res, next) => {
  try {
    await contactService.submit((req.body || {}) as Record<string, unknown>, userId(req));
    res.status(201).json({ success: true, message: "Thank you — we'll reply within one working day." });
  } catch (e) { next(e); }
});
