// Admin activity log: who changed what, and when. Logging must never break the
// action itself, so every write is fire-and-forget with errors swallowed.
import { activityRepository as repo } from "../repositories/activityRepository.ts";

const TYPES = ["order", "refund", "product", "set", "pricing", "coupon", "catalog", "customer", "staff", "settings", "inventory", "review"];

class ActivityService {
  log(req, { type, action, entityId = null, summary, meta = null }) {
    const user = req?.user || {};
    repo
      .add({
        userId: user.id || null,
        userName: user.name || user.email || null,
        type: TYPES.includes(type) ? type : "catalog",
        action: String(action || "update").slice(0, 40),
        entityId: entityId ? String(entityId) : null,
        summary: String(summary || "").slice(0, 300),
        meta: meta || undefined,
      })
      .catch((e) => console.warn("activity log failed:", e.message));
  }

  async list({ type, search, page = 1, limit = 30 }) {
    const p = Math.max(1, parseInt(page) || 1);
    const l = Math.min(100, Math.max(1, parseInt(limit) || 30));
    const [rows, total] = await repo.page(
      { type: type && type !== "all" ? type : undefined, search: search ? String(search).trim() || undefined : undefined },
      (p - 1) * l,
      l,
    );
    return { rows, meta: { total, page: p, limit: l, totalPages: Math.max(1, Math.ceil(total / l)) } };
  }
}

export const TYPES_LIST = TYPES;
export default new ActivityService();
