// Records every successful admin change (POST/PUT/PATCH/DELETE) in the activity log,
// with a readable one-line summary. Mounted once on /api in app.js.
import activityService from "../services/activityService.js";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const STATUS_WORD = { CONFIRMED: "confirmed", PROCESSING: "processing", PACKED: "packed", SHIPPED: "shipped", DELIVERED: "delivered" };

// [method, path regex (after /api), type, action, summary(req, data, match)]
const RULES = [
  ["PUT", /^\/admin\/orders\/([^/]+)\/status$/, "order", "status", (q, d) => {
    if (q.body.status) {
      const t = q.body.status === "SHIPPED" && q.body.trackingNumber ? ` (${q.body.trackingCompany || "courier"} ${q.body.trackingNumber})` : "";
      return `Order ${d?.orderNumber || ""} marked ${STATUS_WORD[q.body.status] || q.body.status.toLowerCase()}${t}`;
    }
    return `Order ${d?.orderNumber || ""} marked as paid (cash received)`;
  }],
  ["POST", /^\/admin\/orders\/([^/]+)\/cancel$/, "order", "cancel", (q, d) => `Cancelled order ${d?.orderNumber || ""}`],
  ["POST", /^\/payments\/refund\/([^/]+)$/, "refund", "refund", (q, d) => `Refunded order ${d?.order?.orderNumber || d?.orderNumber || ""}${d?.amount ? ` — ₹${Number(d.amount).toLocaleString("en-IN")}` : ""}`],

  ["POST", /^\/admin\/products\/spec$/, "product", "create", (q, d) => `Created product “${d?.name || q.body?.name || ""}”`],
  ["PUT", /^\/admin\/products\/([^/]+)\/spec$/, "product", "update", (q, d) => `Saved product “${d?.name || q.body?.name || ""}”`],
  ["PUT", /^\/admin\/products\/([^/]+)$/, "product", "flags", (q, d) => {
    const b = q.body || {};
    if (b.isActive === true) return `Published “${d?.name || "product"}”`;
    if (b.isActive === false) return `Hid “${d?.name || "product"}” from the store`;
    return `Updated “${d?.name || "product"}” (${Object.keys(b).join(", ")})`;
  }],
  ["DELETE", /^\/admin\/products\/([^/]+)$/, "product", "archive", (q, d) => `Archived product “${d?.name || ""}”`],

  ["POST", /^\/kits\/spec$/, "set", "create", (q, d) => `Created set “${d?.name || q.body?.name || ""}”`],
  ["PUT", /^\/kits\/([^/]+)\/spec$/, "set", "update", (q, d) => `Saved set “${d?.name || q.body?.name || ""}”`],
  ["DELETE", /^\/kits\/([^/]+)\/permanent$/, "set", "delete", () => "Deleted a set permanently"],
  ["DELETE", /^\/kits\/([^/]+)$/, "set", "archive", (q, d) => `Archived set “${d?.name || ""}”`],
  ["PATCH", /^\/kits\/([^/]+)\/toggle-active$/, "set", "toggle", (q, d) => `${d?.isActive ? "Published" : "Hid"} set “${d?.name || ""}”`],

  ["PUT", /^\/pricing\/admin\/master$/, "pricing", "master", () => "Saved the Master Panel (prices are being refreshed)"],
  ["POST", /^\/pricing\/admin\/rate$/, "pricing", "rate", (q) => `Changed a metal rate${q.body?.rate ? ` to ₹${Number(q.body.rate).toLocaleString("en-IN")}/g` : ""}`],
  ["POST", /^\/pricing\/admin\/rate\/approve$/, "pricing", "rate-approve", () => "Approved a pending metal-rate change"],
  ["POST", /^\/pricing\/admin\/rate\/reject$/, "pricing", "rate-reject", () => "Rejected a pending metal-rate change"],

  ["POST", /^\/admin\/coupons$/, "coupon", "create", (q, d) => `Created coupon ${d?.code || q.body?.code || ""}`],
  ["PUT", /^\/admin\/coupons\/([^/]+)$/, "coupon", "update", (q, d) => `Updated coupon ${d?.code || ""}`],
  ["DELETE", /^\/admin\/coupons\/([^/]+)$/, "coupon", "disable", (q, d) => `Disabled coupon ${d?.code || ""}`],

  ["POST", /^\/(admin\/)?categories$/, "catalog", "create", (q, d) => `Created category “${d?.name || q.body?.name || ""}”`],
  ["PUT", /^\/(admin\/)?categories\/([^/]+)$/, "catalog", "update", (q, d) => `Updated category “${d?.name || ""}”`],
  ["DELETE", /^\/(admin\/)?categories\/([^/]+)$/, "catalog", "archive", (q, d) => `Archived category “${d?.name || ""}”`],
  ["POST", /^\/(admin\/)?collections$/, "catalog", "create", (q, d) => `Created collection “${d?.name || q.body?.name || ""}”`],
  ["PUT", /^\/(admin\/)?collections\/([^/]+)$/, "catalog", "update", (q, d) => `Updated collection “${d?.name || ""}”`],
  ["DELETE", /^\/(admin\/)?collections\/([^/]+)$/, "catalog", "archive", (q, d) => `Archived collection “${d?.name || ""}”`],
  ["POST", /^\/banners$/, "catalog", "create", (q, d) => `Created banner “${d?.title || q.body?.title || ""}”`],
  ["PUT", /^\/banners\/([^/]+)$/, "catalog", "update", (q, d) => `Updated banner “${d?.title || ""}”`],
  ["DELETE", /^\/banners\/([^/]+)$/, "catalog", "delete", () => "Deleted a banner"],
  ["POST|PUT|DELETE|PATCH", /^\/admin\/master\/([^/]+)/, "catalog", "list", (q) => `Edited the store list “${q.path.split("/")[3] || ""}”`],

  ["POST", /^\/admin\/abandoned\/([^/]+)\/remind$/, "customer", "reminder", (q, d) => `Sent a bag reminder to ${d?.sentTo || "a customer"}`],
  ["POST", /^\/admin\/inventory\/import$/, "inventory", "import", (q, d) => (q.query?.apply === "1" ? `Imported stock from a CSV: ${d?.changes?.length ?? 0} item(s) updated` : "")],
  ["PUT", /^\/admin\/inventory\/([^/]+)$/, "inventory", "stock", (q, d) => `Set stock to ${d?.stockQuantity ?? q.body?.stockQuantity}${q.body?.lowStockThreshold != null ? ` (alert at ${q.body.lowStockThreshold})` : ""}`],
  ["PUT", /^\/admin\/customers\/([^/]+)\/status$/, "customer", "status", (q, d) => `${q.body?.isActive ? "Re-activated" : "Deactivated"} customer ${d?.email || ""}`],
  ["POST", /^\/admin\/staff$/, "staff", "create", (q, d) => `Added staff member ${d?.email || q.body?.email || ""}`],
  ["PUT", /^\/admin\/staff\/([^/]+)$/, "staff", "update", (q, d) => `Updated staff member ${d?.email || ""}${q.body?.staffRoleId && d?.staffRole ? ` (role: ${d.staffRole.name})` : ""}`],
  ["DELETE", /^\/admin\/staff\/([^/]+)$/, "staff", "delete", (q, d) => `Removed staff member ${d?.email || ""}`],
  ["POST", /^\/admin\/roles$/, "staff", "role-create", (q, d) => `Created role “${d?.name || q.body?.name || ""}”`],
  ["PUT", /^\/admin\/roles\/([^/]+)$/, "staff", "role-update", (q, d) => `Changed permissions of role “${d?.name || ""}”`],
  ["DELETE", /^\/admin\/roles\/([^/]+)$/, "staff", "role-delete", (q, d) => `Deleted role “${d?.name || ""}”`],
  ["DELETE", /^\/admin\/reviews\/([^/]+)$/, "review", "delete", () => "Deleted a customer review"],
  ["PUT", /^\/admin\/settings\/([^/]+)$/, "settings", "update", (q, d, m) => `Updated ${m[1]} settings`],
];

export function activityLogger(req, res, next) {
  if (!MUTATING.has(req.method)) return next();
  const path = (req.originalUrl || "").split("?")[0].replace(/^\/api/, "");
  const rule = RULES.find(([meth, rx]) => meth.split("|").includes(req.method) && rx.test(path));
  if (!rule) return next();

  // keep the response body so the summary can use names / order numbers
  let payload;
  const json = res.json.bind(res);
  res.json = (body) => { payload = body; return json(body); };

  res.on("finish", () => {
    if (res.statusCode >= 400) return;
    if (!req.user || req.user.role === "CUSTOMER") return;
    try {
      const [, rx, type, action, summarise] = rule;
      const m = path.match(rx);
      const data = payload?.data;
      const text = summarise(req, data, m);
      if (!text) return; // e.g. a preview that changed nothing
      activityService.log(req, {
        type,
        action,
        entityId: data?.id || m?.[m.length - 1] || null,
        summary: text.replace(/\s+/g, " ").trim(),
      });
    } catch (e) {
      console.warn("activity summary failed:", e.message);
    }
  });
  next();
}
