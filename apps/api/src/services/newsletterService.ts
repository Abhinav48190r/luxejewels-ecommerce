// Footer newsletter: sign up, unsubscribe from the link in every mail, and the admin list.
// The public answer is the same whether an email was new or already on the list, so the
// form can't be used to find out who subscribes.
import crypto from "crypto";
import { newsletterRepository as repo, type SubscriberFilter } from "../repositories/newsletterRepository.ts";
import { badRequest, notFound } from "../lib/errors.ts";
import { pageOf } from "../lib/paging.ts";
import { sendMail, layout, escapeHtml } from "../utils/mailer.js";
import settingsService from "./settingsService.js";
import env from "../config/env.ts";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;
const SOURCES = new Set(["footer", "checkout", "account"]);

export const unsubscribeToken = (id: string) =>
  crypto.createHmac("sha256", env.jwt.secret).update(`newsletter:${id}`).digest("hex").slice(0, 32);
export const unsubscribeLink = (id: string) => `${env.siteUrl}/newsletter/unsubscribe?id=${id}&t=${unsubscribeToken(id)}`;

export function normaliseEmail(raw: unknown): string {
  const email = String(raw ?? "").trim().toLowerCase();
  if (!email || email.length > 254 || !EMAIL.test(email)) throw badRequest("Please enter a valid email address");
  return email;
}

async function sendWelcome(id: string, email: string) {
  const { store } = await settingsService.get();
  const stop = unsubscribeLink(id);
  const body = `<p style="margin:0 0 16px">Thank you for joining the ${escapeHtml(store.storeName)} list. We'll write when there are new collections, private previews or a good moment to buy at today's gold rate. Not more than a few times a month.</p>
<p style="margin:0;color:#78716c;font-size:13px">Changed your mind? <a href="${escapeHtml(stop)}" style="color:#78716c">Unsubscribe</a> at any time.</p>`;
  await sendMail({
    to: email,
    subject: `You're on the ${store.storeName} list`,
    html: layout({ title: "Welcome", body, storeName: store.storeName }),
    text: `Thank you for joining the ${store.storeName} list. Unsubscribe: ${stop}`,
    kind: "newsletter-welcome",
  });
}

const newsletterService = {
  /** Adds an email (or signs a past subscriber up again). A welcome mail goes only to new sign-ups. */
  async subscribe({ email: raw, source = "footer", userId = null }: { email: unknown; source?: unknown; userId?: string | null }) {
    const email = normaliseEmail(raw);
    const from = typeof source === "string" && SOURCES.has(source) ? source : "footer";
    const existing = await repo.findByEmail(email);
    if (existing && !existing.unsubscribedAt) return { added: false };
    const row = existing ? await repo.resubscribe(existing.id, from, userId) : await repo.create({ email, source: from, userId });
    // the reply doesn't wait for the mail server
    void sendWelcome(row.id, email).catch((e) => console.warn("Newsletter welcome mail failed:", e?.message));
    return { added: true };
  },

  async unsubscribeByToken(id: string, token: unknown) {
    const good = typeof token === "string" && token.length === 32 && /^[a-z0-9]{1,40}$/i.test(id) &&
      crypto.timingSafeEqual(Buffer.from(token), Buffer.from(unsubscribeToken(id)));
    if (!good) throw badRequest("This unsubscribe link is not valid");
    const row = await repo.find(id);
    if (!row) throw notFound("This email is no longer on the list");
    if (!row.unsubscribedAt) await repo.unsubscribe(id);
    return { email: row.email };
  },

  filterOf(query: Record<string, unknown>): SubscriberFilter {
    const status = query.status === "active" || query.status === "unsubscribed" ? query.status : undefined;
    const search = typeof query.search === "string" && query.search.trim() ? query.search.trim().slice(0, 120) : undefined;
    return { status, search };
  },

  async list(query: Record<string, unknown> = {}) {
    const { page, limit, skip } = pageOf(query, { max: 100 });
    const [{ total, rows }, stats] = await Promise.all([repo.page(this.filterOf(query), skip, limit), repo.counts()]);
    return { data: rows, meta: { total, page, limit, totalPages: Math.ceil(total / limit), stats } };
  },

  /** CSV of the filtered list. Cells that a spreadsheet would run as a formula are quoted with a leading '. */
  async csv(query: Record<string, unknown> = {}) {
    const rows = await repo.all(this.filterOf(query));
    const cell = (v: string) => {
      const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = ["email,status,source,subscribed_at,unsubscribed_at"];
    for (const r of rows) {
      lines.push([r.email, r.unsubscribedAt ? "unsubscribed" : "active", r.source, r.createdAt.toISOString(), r.unsubscribedAt?.toISOString() ?? ""].map(cell).join(","));
    }
    return lines.join("\n") + "\n";
  },
};

export default newsletterService;
