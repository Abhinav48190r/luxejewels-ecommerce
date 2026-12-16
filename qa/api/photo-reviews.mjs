// Feature F (photo reviews) API checks. Uploads one real test photo to Cloudinary, then removes the review.
import fs from "fs";
import { API, HEALTH, WEB, ADMIN, CUSTOMER, RZP_SECRET, AI_KEY, SERVER_LOG, FIXTURES } from "../config.mjs";
const B = API;
const DIR = (await import("url")).fileURLToPath(FIXTURES).replace(/[\/]$/, "");
let pass = 0, fail = 0;
const ok = (n, c, i = "") => { c ? pass++ : fail++; console.log(c ? "PASS" : "FAIL", n, i ? "— " + i : ""); };
const call = async (m, u, body, t) => {
  const r = await fetch(B + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch {}
  return { s: r.status, j };
};
const upload = async (files, t) => {
  const fd = new FormData();
  for (const [name, type] of files) fd.append("photos", new Blob([fs.readFileSync(`${DIR}/${name}`)], { type }), name);
  const r = await fetch(B + "/reviews/photos", { method: "POST", headers: t ? { Authorization: "Bearer " + t } : {}, body: fd });
  let j = {}; try { j = await r.json(); } catch {}
  return { s: r.status, j };
};
const T = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j.data.token;
const pd = (await call("GET", "/products/heart-halo-pendant")).j.data;

ok("guest can't upload photos", (await upload([["qa_photo.jpg", "image/jpeg"]])).s === 401);
const fake = await upload([["fake.jpg", "image/jpeg"]], T);
ok("text file pretending to be a JPG refused", fake.s === 400, `${fake.s} ${fake.j.message}`);
const txt = await upload([["fake.jpg", "text/plain"]], T);
ok("non-image type refused", txt.s === 400, txt.j.message);
const four = await upload([["qa_photo.jpg", "image/jpeg"], ["qa_photo.jpg", "image/jpeg"], ["qa_photo.jpg", "image/jpeg"], ["qa_photo.jpg", "image/jpeg"]], T);
ok("more than 3 photos refused", four.s === 400, four.j.message);
const up = await upload([["qa_photo.jpg", "image/jpeg"]], T);
const url = up.j.data?.urls?.[0];
ok("photo uploaded to the reviews folder", up.s === 201 && /\/luxejewels\/reviews\//.test(url || ""), url);

const outside = await call("POST", `/reviews/product/${pd.id}`, { rating: 5, comment: "Lovely pendant, sparkles a lot.", photos: ["https://evil.example.com/x.jpg"] }, T);
ok("outside photo URL refused", outside.s === 400, outside.j.message);
const otherFolder = await call("POST", `/reviews/product/${pd.id}`, { rating: 5, comment: "Lovely pendant, sparkles a lot.", photos: [url.replace("/luxejewels/reviews/", "/luxejewels/products/")] }, T);
ok("photo from another folder refused", otherFolder.s === 400);
const created = await call("POST", `/reviews/product/${pd.id}`, { rating: 4, title: "Pretty and light", comment: "Lovely pendant, sparkles a lot. <script>alert(1)</script>", photos: [url] }, T);
ok("review with photo created", created.s === 201 || created.s === 200, created.j.message);
const rv = created.j.data;
ok("script stripped from the review", rv && !/<script/i.test(rv.comment));
ok("not a verified buyer (no paid order)", rv && rv.verifiedPurchase === false);
const list = await call("GET", `/reviews/product/${pd.id}?photos=1`);
ok("'With photos' filter returns it", list.j.data?.some((r) => r.id === rv.id) && list.j.meta?.photoCount >= 1, `photoCount ${list.j.meta?.photoCount}`);
const dup = await call("POST", `/reviews/product/${pd.id}`, { rating: 5, comment: "Second review for same piece." }, T);
ok("one review per piece", dup.s === 409, String(dup.s));
const del = await call("DELETE", `/reviews/${rv.id}`, null, T);
ok("review removed (cleanup)", del.s === 200);
console.log("UPLOADED", url);
console.log(`\n${pass} passed, ${fail} failed`);
