// /contact form: messages are kept for staff (Admin → Messages) and mailed to the store.
// Nothing is ever mailed to the address typed into the form, so the form can't be used
// to send mail to someone else.
import { contactMessageSchema, contactUpdateSchema, CONTACT_STATUSES, type ContactStatus } from "@luxe/shared/contact";
import { contactRepository as repo } from "../repositories/contactRepository.ts";
import { parseBody } from "../lib/validate.ts";
import { notFound } from "../lib/errors.ts";
import { pageOf } from "../lib/paging.ts";
import { sendMail, layout, escapeHtml } from "../utils/mailer.js";
import settingsService from "./settingsService.js";
import env from "../config/env.ts";

const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").slice(0, 80);

async function notifyStore(m: { id: string; name: string; email: string; phone: string | null; message: string }) {
  const { store } = await settingsService.get();
  if (!store.email) return;
  const body = `<p style="margin:0 0 12px"><b>${escapeHtml(m.name)}</b> &lt;${escapeHtml(m.email)}&gt;${m.phone ? ` · ${escapeHtml(m.phone)}` : ""}</p>
<p style="margin:0 0 16px;white-space:pre-wrap">${escapeHtml(m.message)}</p>
<p style="margin:0;font-size:13px;color:#78716c">Answer by email, then mark it answered in <a href="${escapeHtml(`${env.siteUrl}/admin/messages`)}" style="color:#78716c">Admin → Messages</a>.</p>`;
  await sendMail({
    to: store.email,
    subject: `New message from ${oneLine(m.name)}`,
    html: layout({ title: "New contact message", body, storeName: store.storeName }),
    text: `${m.name} <${m.email}>${m.phone ? ` ${m.phone}` : ""}\n\n${m.message}`,
    kind: "contact-message",
  });
}

const contactService = {
  /** `website` is a field people never see; bots that fill it are answered as usual but nothing is kept. */
  async submit(body: Record<string, unknown>, userId: string | null) {
    if (typeof body.website === "string" && body.website.trim()) return;
    const data = parseBody(contactMessageSchema, body);
    const row = await repo.create({ name: data.name, email: data.email, phone: data.phone || null, message: data.message, userId });
    // the shopper's answer doesn't wait for the mail
    notifyStore(row).catch(() => {});
  },

  async list(query: Record<string, unknown>) {
    const { page, limit, skip } = pageOf(query, { max: 100, fallback: 25 });
    const status = CONTACT_STATUSES.includes(query.status as ContactStatus) ? (query.status as ContactStatus) : undefined;
    const search = typeof query.search === "string" && query.search.trim() ? query.search.trim().slice(0, 100) : undefined;
    const { total, rows, counts } = await repo.page({ status, search }, skip, limit);
    return { data: rows, meta: { total, page, limit, totalPages: Math.ceil(total / limit), counts } };
  },

  async update(id: string, body: unknown, staffId: string | null) {
    const data = parseBody(contactUpdateSchema, body);
    const current = await repo.find(id);
    if (!current) throw notFound("Message not found");
    return repo.update(id, {
      ...(data.note !== undefined ? { note: data.note || null } : {}),
      ...(data.status ? { status: data.status, handledById: staffId, handledAt: data.status === "NEW" ? null : new Date() } : {}),
    });
  },
};

export default contactService;
