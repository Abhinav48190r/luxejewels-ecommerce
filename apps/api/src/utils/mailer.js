// ============================================================
// Outgoing email.
// - SMTP_HOST/SMTP_USER/SMTP_PASS set  → real SMTP.
// - Not set (dev/showcase)             → a free Ethereal test inbox: nothing reaches a
//   real person, and each mail gets a preview link (logged + kept in EmailLog).
// Every mail is recorded in EmailLog so admins can see what the store sent.
// ============================================================
import nodemailer from "nodemailer";
import env from "../config/env.ts";
import { emailLogRepository } from "../repositories/emailLogRepository.ts";

let transportPromise = null;
let usingTestInbox = false;

const getTransport = () => {
  if (transportPromise) return transportPromise;
  transportPromise = (async () => {
    if (env.smtp.host && env.smtp.user && env.smtp.pass) {
      return nodemailer.createTransport({
        host: env.smtp.host,
        port: env.smtp.port,
        secure: env.smtp.port === 465,
        auth: { user: env.smtp.user, pass: env.smtp.pass },
      });
    }
    if (env.isProduction) throw new Error("SMTP is not configured");
    const acct = await nodemailer.createTestAccount();
    usingTestInbox = true;
    console.log(`📧 No SMTP configured — using Ethereal test inbox (${acct.user})`);
    return nodemailer.createTransport({ host: acct.smtp.host, port: acct.smtp.port, secure: acct.smtp.secure, auth: { user: acct.user, pass: acct.pass } });
  })().catch((e) => { transportPromise = null; throw e; });
  return transportPromise;
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export { esc as escapeHtml };

// Simple branded wrapper; `body` is trusted HTML built by our own templates (escape user text with esc()).
export const layout = ({ title, body, storeName = "LuxeJewels" }) => `<!doctype html><html><body style="margin:0;background:#f5f5f4;font-family:Inter,Arial,sans-serif;color:#1c1917">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border:1px solid #e7e5e4;border-radius:8px">
<tr><td style="padding:28px 32px;border-bottom:1px solid #e7e5e4;font-size:22px;font-weight:700">${esc(storeName)}</td></tr>
<tr><td style="padding:28px 32px"><h1 style="margin:0 0 16px;font-size:20px">${esc(title)}</h1>${body}</td></tr>
<tr><td style="padding:20px 32px;border-top:1px solid #e7e5e4;font-size:12px;color:#78716c">This is a demo store email. If you didn't expect it, you can ignore it.</td></tr>
</table></td></tr></table></body></html>`;

/**
 * Send a mail and record it. Never throws for delivery problems (logs them instead),
 * so a mail outage can't break checkout or sign-in.
 */
export async function sendMail({ to, subject, html, text, kind = "other", redact = [] }) {
  let previewUrl = null, status = "sent", error = null;
  try {
    const t = await getTransport();
    const info = await t.sendMail({ from: env.smtp.from, to, subject, html, text });
    if (usingTestInbox) {
      previewUrl = nodemailer.getTestMessageUrl(info) || null;
      console.log(`📧 [${kind}] to ${to}: ${previewUrl}`);
    }
  } catch (e) {
    status = "failed";
    error = e.message?.slice(0, 300) || "send failed";
    console.warn(`📧 [${kind}] to ${to} failed: ${error}`);
  }
  try {
    // secrets (e.g. a reset code) are masked in the stored copy
    const mask = (s) => redact.reduce((acc, r) => (r ? acc.split(r).join("••••••") : acc), s);
    // ...and their test-inbox link isn't kept either (it would show the secret)
    await emailLogRepository.record({ to, subject: mask(subject), kind, html: mask(html), previewUrl: redact.length ? null : previewUrl, status, error });
  } catch (e) {
    console.warn("EmailLog write failed:", e.message);
  }
  return { status, previewUrl };
}
