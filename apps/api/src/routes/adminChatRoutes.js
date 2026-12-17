import { Router } from "express";
import { chatRepository as repo } from "../repositories/chatRepository.ts";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";

const router = Router();

// Chat history holds visitor names and emails: admins only, checked here rather than
// relying on the /api/admin router that happens to be mounted first.
router.use(requireAuth, requireAdmin);

// ============================================
// LIST SESSIONS
// ============================================
router.get("/sessions", async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [sessions, total] = await repo.page(search || undefined, skip, parseInt(limit));

    res.json({
      success: true,
      data: sessions,
      meta: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
});

// ============================================
// GET ONE SESSION
// ============================================
router.get("/sessions/:id", async (req, res, next) => {
  try {
    const session = await repo.find(req.params.id);

    if (!session) {
      return res
        .status(404)
        .json({ success: false, message: "Session not found" });
    }

    res.json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
});

// ============================================
// STATS
// ============================================
router.get("/stats", async (req, res, next) => {
  try {
    const [totalSessions, totalMessages, last7dSessions] = await repo.stats(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));

    res.json({
      success: true,
      data: { totalSessions, totalMessages, last7dSessions },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
