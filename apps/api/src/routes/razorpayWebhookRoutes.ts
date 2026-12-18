// POST /api/webhooks/razorpay: Razorpay tells us about captured / failed payments and refunds.
// No sign-in: the request is trusted only if its X-Razorpay-Signature matches the raw body.
import { Router, type Request } from "express";
import paymentService from "../services/paymentService.js";

const router = Router();

router.post("/", async (req, res, next) => {
  try {
    const raw = (req as Request & { rawBody?: Buffer }).rawBody;
    const result = await paymentService.handleWebhook({
      rawBody: raw,
      signature: req.get("x-razorpay-signature"),
      eventId: req.get("x-razorpay-event-id"),
    });
    // 200 for everything we accepted (also ignored or repeated events), so Razorpay stops retrying
    res.json({ success: true, ...result });
  } catch (e) {
    next(e);
  }
});

export default router;
