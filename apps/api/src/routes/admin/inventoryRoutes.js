// /api/admin/inventory
import { Router } from "express";
import { listInventory, updateInventory } from "../../services/inventoryService.js";
import { exportRows, importCsv, EXPORT_COLUMNS } from "../../services/stockService.js";
import { buildXlsx, buildCsv } from "../../utils/xlsx.js";
import { invalidateProductsAfter } from "../../middleware/invalidateCache.js";
import { badRequest } from "../../lib/errors.ts";

const router = Router();
const h = (fn) => (req, res, next) => fn(req, res).catch(next);

router.get("/inventory", h(async (req, res) => {
  const { data, meta } = await listInventory(req.query);
  res.json({ success: true, message: "Inventory retrieved", data, meta });
}));

// Stock sheet download: ?format=csv|xlsx
router.get("/inventory/export", h(async (req, res) => {
  const rows = await exportRows();
  const day = new Date().toISOString().slice(0, 10);
  if (req.query.format === "xlsx") {
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="stock-${day}.xlsx"`);
    return res.send(buildXlsx([{ name: "Stock", columns: EXPORT_COLUMNS, rows }]));
  }
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="stock-${day}.csv"`);
  res.send(buildCsv({ columns: EXPORT_COLUMNS, rows }));
}));

// Stock update from CSV: body { csv }. Without ?apply=1 it only previews the changes.
router.post("/inventory/import", h(async (req, res) => {
  const csv = req.body?.csv;
  if (typeof csv !== "string" || !csv.trim()) throw badRequest("Choose a CSV file");
  if (csv.length > 1024 * 1024) throw badRequest("The file is too big (1 MB max)");
  const apply = req.query.apply === "1";
  const result = await importCsv(csv, { apply, staffId: req.user?.id ?? null });
  res.json({ success: true, message: apply ? `Updated ${result.changes.length} item(s)` : "Preview ready", data: result });
}));

router.put("/inventory/:id", invalidateProductsAfter, h(async (req, res) => {
  res.json({ success: true, message: "Inventory updated", data: await updateInventory(req.params.id, req.body, req.user?.id ?? null) });
}));

export default router;
