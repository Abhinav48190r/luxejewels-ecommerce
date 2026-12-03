import { Router } from "express";
import settingsService from "../services/settingsService.js";

const router = Router();

// Public: contact details, shipping fee / free-shipping limit, delivery estimate, payment options
router.get("/", async (req, res, next) => {
  try {
    res.json({ success: true, message: "Settings", data: await settingsService.getPublic() });
  } catch (error) {
    next(error);
  }
});

export default router;
