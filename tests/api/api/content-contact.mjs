import { API, HEALTH, ADMIN, CUSTOMER } from "../config.mjs";
// Info pages edited in Admin → Pages (D-2.25), the contact form and Admin → Messages,
// the Tag Manager setting behind the cookie banner (D-2.26), and the sitemap (D-2.22).
const call = async (m, u, body, t) => {
  const r = await fetch(API + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let j = {};
  try { j = JSON.parse(text); } catch { /* xml */ }
  return { s: r.status, j, text };
};
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i ? "  — " + i : ""}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 30; i++) { try { if ((await fetch(HEALTH)).ok) break; } catch {} await sleep(1000); }

const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;
const T = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j.data.token;
const support = (await call("POST", "/auth/admin/login", { email: "support.demo@luxejewels.com", password: "Staff@12345" })).j.data?.token;
const stamp = Date.now();

// ---- info pages
let r = await call("GET", "/pages/faq");
ok("FAQ page has built-in text", r.s === 200 && r.j.data.customised === false && r.j.data.body.includes("### "), r.j.data?.title);
r = await call("GET", "/pages/no-such-page");
ok("unknown page is a 404", r.s === 404);
r = await call("GET", "/admin/pages", null, TA);
ok("admin lists every info page", r.s === 200 && r.j.data.length >= 8 && r.j.data.some((p) => p.slug === "contact"), r.j.data?.map((p) => p.slug).join(","));
r = await call("GET", "/admin/pages", null, T);
ok("customers can't open the page editor", r.s === 403 || r.s === 401, String(r.s));

r = await call("PUT", "/admin/pages/care", { title: "x", body: "" }, TA);
ok("a short title and empty text are refused", r.s === 400, r.j.errors?.map((e) => e.field).join(","));
r = await call("PUT", "/admin/pages/care", { title: "Care Guide", body: "a".repeat(20001) }, TA);
ok("text over 20000 characters is refused", r.s === 400);
const body = `## Daily care ${stamp}\n\n- Wipe after wearing\n\nSee the [size guide](/size-guide). <script>alert(1)</script>`;
r = await call("PUT", "/admin/pages/care", { title: "  Care Guide  ", eyebrow: "Keep it bright", summary: "How to look after your jewellery.", body }, TA);
ok("page saved, text trimmed", r.s === 200 && r.j.data.title === "Care Guide" && r.j.data.customised === true && !!r.j.data.updatedAt);
r = await call("GET", "/pages/care");
ok("shoppers see the new text at once", r.j.data?.body.startsWith(`## Daily care ${stamp}`) && r.j.data.body.includes("[size guide](/size-guide)") && r.j.data.customised === true);
ok("script tags are stripped on the way in (and the page renders no HTML anyway)", !r.j.data?.body.includes("<script"));
r = await call("DELETE", "/admin/pages/care", null, TA);
ok("reset goes back to the built-in text", r.s === 200 && r.j.data.customised === false && r.j.data.title === "Jewellery Care");
r = await call("GET", "/pages/care");
ok("shoppers see the built-in text again", r.j.data?.customised === false && !r.j.data.body.includes(String(stamp)));
r = await call("PUT", "/admin/pages/not-a-page", { title: "Hello there", body: "x" }, TA);
ok("only known pages can be saved", r.s === 404, String(r.s));

// ---- contact form
const email = `contact.${stamp}@example.com`;
const sender = `Meera Iyer ${String(stamp).slice(-6)}`;
r = await call("POST", "/contact", { name: "A", email: "nope", message: "hi" });
ok("bad contact form refused with each field named", r.s === 400 && ["name", "email", "message"].every((f) => r.j.errors?.some((e) => e.field === f)), r.j.errors?.map((e) => e.field).join(","));
r = await call("POST", "/contact", { name: sender, email: email.toUpperCase(), phone: "+91 98765 00000", message: `Can you make this ring in platinum? ${stamp}` });
ok("contact message accepted", r.s === 201, r.j.message);
r = await call("POST", "/contact", { name: "Bot", email: `bot.${stamp}@example.com`, message: "Buy cheap watches now!!!", website: "http://spam.example" });
ok("a bot that fills the hidden field gets the same answer", r.s === 201);

r = await call("GET", `/admin/messages?search=${stamp}`, null, TA);
const msg = r.j.data?.[0];
ok("staff see the message once, email in lower case", r.s === 200 && r.j.data.length === 1 && msg.email === email && msg.status === "NEW" && msg.phone === "+91 98765 00000");
ok("the bot's message was not kept", !((await call("GET", `/admin/messages?search=bot.${stamp}`, null, TA)).j.data || []).length);
ok("inbox has counts by status", typeof r.j.meta?.counts?.NEW === "number" && r.j.meta.counts.NEW >= 1);
r = await call("GET", "/admin/messages", null, T);
ok("customers can't read the inbox", r.s === 403 || r.s === 401, String(r.s));

let mail = null;
for (let i = 0; i < 20 && !mail; i++) {
  const list = (await call("GET", "/admin/emails?kind=contact-message&limit=20", null, TA)).j.data || [];
  mail = list.find((m) => m.subject.includes(sender));
  if (!mail) await sleep(500);
}
ok("the store is emailed", !!mail && mail.to !== email, mail?.to);
const html = mail ? (await call("GET", `/admin/emails/${mail.id}`, null, TA)).j.data?.html || "" : "";
ok("the mail shows the message", html.includes(`Can you make this ring in platinum? ${stamp}`));
const mailsToShopper = ((await call("GET", "/admin/emails?limit=50", null, TA)).j.data || []).filter((m) => m.to === email);
ok("nothing is mailed to the address typed in the form", mailsToShopper.length === 0);

r = await call("PATCH", `/admin/messages/${msg.id}`, { status: "ANSWERED", note: "Quoted by phone" }, TA);
ok("staff mark it answered with a note", r.s === 200 && r.j.data.status === "ANSWERED" && !!r.j.data.handledAt && r.j.data.note === "Quoted by phone");
r = await call("PATCH", `/admin/messages/${msg.id}`, { status: "WHATEVER" }, TA);
ok("unknown status refused", r.s === 400);
r = await call("PATCH", `/admin/messages/${msg.id}`, { status: "NEW" }, TA);
ok("reopening clears the handled date", r.j.data?.status === "NEW" && r.j.data.handledAt === null);
r = await call("PATCH", "/admin/messages/nope", { status: "CLOSED" }, TA);
ok("unknown message is a 404", r.s === 404);

if (support) {
  const a = await call("GET", "/admin/messages?limit=1", null, support);
  const b = await call("PUT", "/admin/pages/care", { title: "Care Guide", body: "x" }, support);
  ok("support staff: inbox yes, page editor only with the Content module", a.s === 200 && b.s === 403, `${a.s} / ${b.s}`);
}

// ---- Tag Manager setting behind the cookie banner
r = await call("PUT", "/admin/settings/analytics", { gtmId: "UA-12345" }, TA);
ok("a wrong Tag Manager ID is refused", r.s === 400, r.j.message);
r = await call("PUT", "/admin/settings/analytics", { gtmId: "\"><script>alert(1)</script>" }, TA);
ok("script text can't be saved as the ID", r.s === 400);
r = await call("PUT", "/admin/settings/analytics", { gtmId: " gtm-ab12cd3 " }, TA);
ok("a valid ID is saved in capitals", r.s === 200 && r.j.data.analytics.gtmId === "GTM-AB12CD3", JSON.stringify(r.j.data?.analytics));
r = await call("GET", "/settings");
ok("the storefront reads it from public settings", r.j.data?.analytics?.gtmId === "GTM-AB12CD3");
r = await call("PUT", "/admin/settings/analytics", { gtmId: "" }, TA);
ok("clearing the ID switches tags off", r.s === 200 && r.j.data.analytics.gtmId === "");

// ---- sitemap
r = await call("GET", "/seo/sitemap.xml");
const locs = [...r.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1]);
ok("sitemap lists the info pages, FAQ included", ["/faq", "/care", "/press"].every((p) => locs.some((l) => l.endsWith(p))));
const cols = (await call("GET", "/collections")).j.data.map((c) => c.slug);
const inMap = locs.filter((l) => l.includes("/collections/")).map((l) => decodeURIComponent(l.split("/collections/")[1]));
ok("sitemap lists only collections a shopper can open", inMap.length === cols.length && inMap.every((s) => cols.includes(s)), `${inMap.length} vs ${cols.length}`);
ok("sitemap has no private pages", !locs.some((l) => /\/(admin|account|checkout|wishlist|cart)\b/.test(l)));
