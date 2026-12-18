// /api/admin/pages (info page editor, Content module) and /api/admin/messages (contact inbox, Customers module).
import { Router, type Request, type Response, type NextFunction } from "express";
import contentService from "../../services/contentService.ts";
import contactService from "../../services/contactService.ts";

const router = Router();
const h = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);
const staffId = (req: Request) => (req as Request & { user?: { id: string } }).user?.id ?? null;

router.get("/pages", h(async (_req, res) => {
  res.json({ success: true, message: "Pages", data: await contentService.list() });
}));
router.put("/pages/:slug", h(async (req, res) => {
  res.json({ success: true, message: "Page saved", data: await contentService.save(String(req.params.slug), req.body, staffId(req)) });
}));
router.delete("/pages/:slug", h(async (req, res) => {
  res.json({ success: true, message: "Page reset to the built-in text", data: await contentService.reset(String(req.params.slug)) });
}));

router.get("/messages", h(async (req, res) => {
  const { data, meta } = await contactService.list(req.query as Record<string, unknown>);
  res.json({ success: true, message: "Messages", data, meta });
}));
router.patch("/messages/:id", h(async (req, res) => {
  res.json({ success: true, message: "Message updated", data: await contactService.update(String(req.params.id), req.body, staffId(req)) });
}));

export default router;
