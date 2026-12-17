// /api/admin/dashboard, /analytics, /reports/sales
import { Router } from "express";
import { dashboard, analytics, salesReport, salesWorkbook, SALES_COLUMNS } from "../../services/reportService.js";
import { buildXlsx, buildCsv } from "../../utils/xlsx.js";

const router = Router();
const h = (fn) => (req, res, next) => fn(req, res).catch(next);

router.get("/dashboard", h(async (req, res) => {
  res.json({ success: true, message: "Dashboard data retrieved", data: await dashboard(req.query) });
}));

// preset (7d/30d/90d/1y) or a custom from/to (YYYY-MM-DD, both days included)
router.get("/analytics", h(async (req, res) => {
  res.json({ success: true, message: "Analytics retrieved", data: await analytics(req.query) });
}));

// ?from&to|range & format=xlsx|csv|json
router.get("/reports/sales", h(async (req, res) => {
  const report = await salesReport(req.query);
  const fileBase = `sales-${report.summary.from}-to-${report.summary.to}`;
  if (req.query.format === "csv") {
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${fileBase}.csv"`);
    return res.send(buildCsv({ columns: SALES_COLUMNS, rows: report.rows }));
  }
  if (req.query.format === "xlsx") {
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${fileBase}.xlsx"`);
    return res.send(buildXlsx(salesWorkbook(report)));
  }
  res.json({ success: true, message: "Sales report", data: report });
}));

export default router;
