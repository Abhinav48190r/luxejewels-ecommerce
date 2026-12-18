// /api/admin/newsletter: the sign-up list and its CSV export (Customers module).
import { Router, type Request, type Response, type NextFunction } from "express";
import newsletterService from "../../services/newsletterService.ts";

const router = Router();
const h = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);

router.get("/newsletter", h(async (req, res) => {
  const { data, meta } = await newsletterService.list(req.query as Record<string, unknown>);
  res.json({ success: true, message: "Newsletter subscribers", data, meta });
}));

router.get("/newsletter/export", h(async (req, res) => {
  const csv = await newsletterService.csv(req.query as Record<string, unknown>);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="newsletter-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(csv);
}));

export default router;
