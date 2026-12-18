import { Router } from "express";
import rateLimit from "express-rate-limit";
import wishlistController from "../controllers/wishlistController.js";
import wishlistService from "../services/wishlistService.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { sendSuccess } from "../utils/response.js";

const router = Router();

// A guest keeps saved ids in the browser; this turns them into cards with today's prices.
// Public, so it is limited per IP.
const guestLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  message: { success: false, message: "Too many requests. Please try again in a minute." },
  standardHeaders: true,
  legacyHeaders: false,
});
router.post("/guest", guestLimiter, async (req, res, next) => {
  try {
    sendSuccess(res, "Wishlist retrieved successfully", await wishlistService.guestItems(req.body || {}));
  } catch (e) { next(e); }
});

// Everything below needs a signed-in shopper
router.use(requireAuth);

router.get("/", wishlistController.getWishlist);
router.post("/add", wishlistController.addToWishlist);
// on sign-in: the guest list joins the account's
router.post("/merge", async (req, res, next) => {
  try {
    const r = await wishlistService.merge(req.user.id, req.body || {});
    sendSuccess(res, r.added ? `${r.added} saved ${r.added === 1 ? "piece" : "pieces"} added to your wishlist` : "Wishlist up to date", r.items, { added: r.added, skipped: r.skipped });
  } catch (e) { next(e); }
});
router.delete("/:id", wishlistController.removeFromWishlist);
router.post("/:id/move-to-cart", wishlistController.moveToCart);

export default router;
