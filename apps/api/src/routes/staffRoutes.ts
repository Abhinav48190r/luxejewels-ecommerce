// /api/admin/staff and /api/admin/roles — mounted inside adminRoutes (signed-in staff),
// and owner-only through config/adminAccess.ts.
import { Router, type Request, type Response, type NextFunction } from "express";
import { staffService } from "../services/staffService.ts";
import { MODULES } from "@luxe/shared/permissions";

const router = Router();
type Handler = (req: Request, res: Response) => Promise<unknown>;
const h = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);
const actor = (req: Request) => (req as Request & { user: { id: string } }).user.id;
const id = (req: Request) => String(req.params.id);

router.get("/staff", h(async (_req, res) => res.json({ success: true, message: "Staff retrieved", data: await staffService.list() })));
router.post("/staff", h(async (req, res) => res.status(201).json({ success: true, message: "Staff member created", data: await staffService.create(req.body) })));
router.put("/staff/:id", h(async (req, res) => res.json({ success: true, message: "Staff updated", data: await staffService.update(actor(req), id(req), req.body) })));
router.delete("/staff/:id", h(async (req, res) => res.json({ success: true, message: "Staff member deleted", data: await staffService.remove(actor(req), id(req)) })));

router.get("/roles", h(async (_req, res) =>
  res.json({ success: true, message: "Roles retrieved", data: { roles: await staffService.listRoles(), modules: MODULES } })));
router.post("/roles", h(async (req, res) => res.status(201).json({ success: true, message: "Role created", data: await staffService.createRole(req.body) })));
router.put("/roles/:id", h(async (req, res) => res.json({ success: true, message: "Role updated", data: await staffService.updateRole(id(req), req.body) })));
router.delete("/roles/:id", h(async (req, res) => res.json({ success: true, message: "Role deleted", data: await staffService.removeRole(id(req)) })));

export default router;
