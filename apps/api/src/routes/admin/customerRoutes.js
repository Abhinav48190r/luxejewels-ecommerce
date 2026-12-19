// /api/admin/customers, /abandoned, /emails
import { Router } from "express";
import { listCustomers, getCustomer, setCustomerActive, listEmails, getEmail } from "../../services/customerService.js";
import bagReminders, { AUTO_AFTER_H, GAP_H } from "../../services/bagReminderService.js";

const router = Router();
const h = (fn) => (req, res, next) => fn(req, res).catch(next);

router.get("/customers", h(async (req, res) => {
  const { data, meta } = await listCustomers(req.query);
  res.json({ success: true, message: "Customers retrieved", data, meta });
}));

router.get("/customers/:id", h(async (req, res) => {
  res.json({ success: true, message: "Customer", data: await getCustomer(req.params.id) });
}));

router.put("/customers/:id/status", h(async (req, res) => {
  res.json({ success: true, message: "Status updated", data: await setCustomerActive(req.params.id, req.body?.isActive) });
}));

// signed-in customers whose bag hasn't changed for an hour or more
router.get("/abandoned", h(async (_req, res) => {
  res.json({ success: true, message: "Abandoned bags", data: await bagReminders.list(), meta: { autoAfterHours: AUTO_AFTER_H, gapHours: GAP_H } });
}));

router.post("/abandoned/:userId/remind", h(async (req, res) => {
  const data = await bagReminders.remind(req.params.userId, { auto: false });
  res.json({ success: true, message: `Reminder sent to ${data.sentTo}`, data });
}));

// what the store has sent (password codes, order mails, reminders)
router.get("/emails", h(async (req, res) => {
  const { data, meta } = await listEmails(req.query);
  res.json({ success: true, message: "Emails", data, meta });
}));

router.get("/emails/:id", h(async (req, res) => {
  res.json({ success: true, message: "Email", data: await getEmail(req.params.id) });
}));

export default router;
