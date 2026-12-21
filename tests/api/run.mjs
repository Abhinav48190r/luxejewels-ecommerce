// ============================================================
// Runs the API test suites one after another and prints a summary.
//   node tests/api/run.mjs                 all suites whose needs are met
//   node tests/api/run.mjs e2e security    only these
// Exit code 1 if any check fails (or a suite crashes). Results: tests/api/results.json
// A suite is skipped (not failed) when something it needs isn't available.
//
// These suites create orders, users and other data: point them at a TEST database,
// never at production.
// ============================================================
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { HEALTH, RZP_SECRET, SERVER_LOG } from "./config.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const has = {
  razorpay: !!RZP_SECRET, // payment-signature checks need the server's real (test-mode) secret
  cloudinary: process.env.QA_CLOUDINARY === "1", // photo uploads go to Cloudinary
  mail: !!SERVER_LOG && process.env.QA_INTERNET !== "0", // reads the test-inbox link from the API log
};

// order matters a little: sessions changes the demo password and restores it
const SUITES = [
  { name: "catalogue", file: "catalogue.mjs" },
  { name: "catalogue-admin", file: "catalogue-admin.mjs" },
  { name: "listing-search", file: "listing-search.mjs" },
  { name: "product-page", file: "product-page.mjs" },
  { name: "wishlist-reviews", file: "wishlist-reviews.mjs" },
  { name: "content-contact", file: "content-contact.mjs" },
  { name: "order-safety", file: "order-safety.mjs" },
  { name: "ready-stock", file: "ready-stock.mjs" },
  { name: "master-panel", file: "master-panel.mjs" },
  { name: "payments", file: "payments.mjs" },
  { name: "bag-checkout", file: "bag-checkout.mjs" },
  { name: "orders-invoices", file: "orders-invoices.mjs" },
  { name: "e2e", file: "e2e.mjs", needs: ["razorpay"] },
  { name: "cart-checkout", file: "cart-checkout.mjs", needs: ["razorpay"] },
  { name: "quick-checkout", file: "quick-checkout.mjs" },
  { name: "listing-refunds", file: "listing-refunds.mjs", needs: ["razorpay"] },
  { name: "admin-orders", file: "admin-orders.mjs", needs: ["razorpay"] },
  { name: "admin-settings", file: "admin-settings.mjs" },
  { name: "admin-staff", file: "admin-staff.mjs" },
  { name: "rbac", file: "rbac.mjs" },
  { name: "gift-mode", file: "gift-mode.mjs" },
  { name: "price-alerts", file: "price-alerts.mjs" },
  { name: "stock-tools", file: "stock-tools.mjs" },
  { name: "newsletter", file: "newsletter.mjs" },
  { name: "review-moderation", file: "review-moderation.mjs", needs: ["cloudinary"] },
  { name: "photo-reviews", file: "photo-reviews.mjs", needs: ["cloudinary"] },
  { name: "password-reset", file: "password-reset.mjs", needs: ["mail"] },
  { name: "sessions", file: "sessions.mjs" },
  { name: "security", file: "security.mjs", needs: ["razorpay"] },
];

const only = process.argv.slice(2);
const pick = only.length ? SUITES.filter((s) => only.includes(s.name)) : SUITES;

async function waitForApi() {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(HEALTH)).ok) return true; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

function runOne(s) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(process.execPath, [path.join(here, "api", s.file)], { env: process.env });
    let out = "";
    child.stdout.on("data", (d) => { out += d; process.stdout.write(d); });
    child.stderr.on("data", (d) => { out += d; process.stderr.write(d); });
    const timer = setTimeout(() => child.kill(), 10 * 60 * 1000);
    child.on("close", (code) => {
      clearTimeout(timer);
      const pass = (out.match(/^PASS/gm) || []).length;
      const fail = (out.match(/^FAIL/gm) || []).length;
      const crashed = code !== 0 && !fail ? true : /SCRIPT ERROR|^ERR /m.test(out);
      resolve({ suite: s.name, pass, fail, crashed, seconds: Math.round((Date.now() - started) / 1000), failures: out.split("\n").filter((l) => /^FAIL/.test(l)).slice(0, 20) });
    });
  });
}

if (!(await waitForApi())) {
  console.error(`API not reachable at ${HEALTH}`);
  process.exit(1);
}
const results = [];
for (const s of pick) {
  const missing = (s.needs || []).filter((n) => !has[n]);
  if (missing.length) { results.push({ suite: s.name, skipped: `needs ${missing.join(", ")}` }); continue; }
  console.log(`\n================ ${s.name} ================`);
  results.push(await runOne(s));
}

console.log("\n================ SUMMARY ================");
for (const r of results) {
  if (r.skipped) console.log(`SKIP  ${r.suite.padEnd(18)} (${r.skipped})`);
  else console.log(`${r.fail || r.crashed ? "FAIL" : "PASS"}  ${r.suite.padEnd(18)} ${String(r.pass).padStart(4)} passed  ${String(r.fail).padStart(3)} failed  ${r.crashed ? "CRASHED  " : ""}${r.seconds}s`);
}
const ran = results.filter((r) => !r.skipped);
const failed = ran.filter((r) => r.fail || r.crashed);
const total = ran.reduce((s, r) => s + r.pass, 0);
console.log(`\n${ran.length} suites run, ${results.length - ran.length} skipped · ${total} checks passed · ${failed.length} suite(s) with failures`);
fs.writeFileSync(path.join(here, "results.json"), JSON.stringify({ at: new Date().toISOString(), results }, null, 2));
process.exit(failed.length ? 1 : 0);
