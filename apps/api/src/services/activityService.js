// Admin activity log: who changed what, and when. Logging must never break the
// action itself, so every write is fire-and-forget with errors swallowed.
import prisma from "../config/database.js";

const TYPES = ["order", "refund", "product", "set", "pricing", "coupon", "catalog", "customer", "staff", "settings", "inventory", "review"];

class ActivityService {
  log(req, { type, action, entityId = null, summary, meta = null }) {
    const user = req?.user || {};
    prisma.activityLog
      .create({
        data: {
          userId: user.id || null,
          userName: user.name || user.email || null,
          type: TYPES.includes(type) ? type : "catalog",
          action: String(action || "update").slice(0, 40),
          entityId: entityId ? String(entityId) : null,
          summary: String(summary || "").slice(0, 300),
          meta: meta || undefined,
        },
      })
      .catch((e) => console.warn("activity log failed:", e.message));
  }

  async list({ type, search, page = 1, limit = 30 }) {
    const p = Math.max(1, parseInt(page) || 1);
    const l = Math.min(100, Math.max(1, parseInt(limit) || 30));
    const where = {};
    if (type && type !== "all") where.type = type;
    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { summary: { contains: q, mode: "insensitive" } },
        { userName: { contains: q, mode: "insensitive" } },
      ];
    }
    const [rows, total] = await Promise.all([
      prisma.activityLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (p - 1) * l, take: l }),
      prisma.activityLog.count({ where }),
    ]);
    return { rows, meta: { total, page: p, limit: l, totalPages: Math.max(1, Math.ceil(total / l)) } };
  }
}

export const TYPES_LIST = TYPES;
export default new ActivityService();
