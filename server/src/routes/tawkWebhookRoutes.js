import { Router } from "express";
import { handleTawkWebhook } from "../controllers/tawkWebhookController.js";

const router = Router();

router.post("/", handleTawkWebhook);

export default router;
