// ============================================================
// Stock tools for admins: low-stock list (each item's own alert level), a low-stock
// email when an order pushes an item under its level, and CSV/Excel export + CSV import.
// ============================================================
import prisma from "../config/database.js";
import settingsService from "./settingsService.js";
import { sendMail, layout, escapeHtml } from "../utils/mailer.js";
import { invalidateProductCache } from "../utils/cache.js";
import env from "../config/env.ts";

const MAX_ROWS = 5000;
const httpErr = (m, s = 400) => { const e = new Error(m); e.statusCode = s; return e; };

// Inventory ids that are in stock but at or below their own alert level
export async function lowStockIds() {
  const rows = await prisma.$queryRaw`
    SELECT i.id FROM "Inventory" i JOIN "ProductVariant" v ON v.id = i."productVariantId"
    WHERE v."isActive" = true AND i."stockQuantity" > 0 AND i."stockQuantity" <= i."lowStockThreshold"`;
  return rows.map((r) => r.id);
}

/**
 * Called after an order took stock: emails the store when an item has just dropped
 * to (or below) its alert level, or sold out. lines: [{ variantId, quantity }]
 */
export async function notifyLowStock(lines) {
  const byVariant = {};
  for (const l of lines) if (l.variantId) byVariant[l.variantId] = (byVariant[l.variantId] || 0) + l.quantity;
  const ids = Object.keys(byVariant);
  if (!ids.length) return;
  const inv = await prisma.inventory.findMany({
    where: { productVariantId: { in: ids } },
    include: { productVariant: { select: { sku: true, product: { select: { name: true } } } } },
  });
  // only items that crossed the line with this order (no repeat mail on every later sale)
  const crossed = inv.filter((i) => i.stockQuantity <= i.lowStockThreshold && i.stockQuantity + byVariant[i.productVariantId] > i.lowStockThreshold);
  if (!crossed.length) return;
  const { store } = await settingsService.get();
  const to = env.adminAlertEmail || store.email;
  if (!to) return;
  const rows = crossed.map((i) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee">${escapeHtml(i.productVariant.product.name)}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;font-family:monospace">${escapeHtml(i.productVariant.sku)}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right;${i.stockQuantity === 0 ? "color:#b91c1c;font-weight:700" : ""}">${i.stockQuantity === 0 ? "Sold out" : i.stockQuantity}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right">${i.lowStockThreshold}</td></tr>`).join("");
  const body = `<p style="margin:0 0 16px">These items just fell to their low-stock level:</p>
<table style="width:100%;border-collapse:collapse;font-size:14px"><tr style="text-align:left;color:#78716c"><th style="padding:6px 8px">Piece</th><th style="padding:6px 8px">SKU</th><th style="padding:6px 8px;text-align:right">Left</th><th style="padding:6px 8px;text-align:right">Alert at</th></tr>${rows}</table>
<p style="margin:16px 0 0;color:#57534e">Update stock in Admin → Inventory (or import a CSV).</p>`;
  await sendMail({
    to,
    subject: `Low stock: ${crossed.length} item${crossed.length > 1 ? "s" : ""} need restocking`,
    html: layout({ title: "Low-stock alert", body, storeName: store.storeName }),
    text: crossed.map((i) => `${i.productVariant.product.name} (${i.productVariant.sku}): ${i.stockQuantity} left`).join("\n"),
    kind: "low-stock",
  });
}

export const EXPORT_COLUMNS = [
  { key: "sku", header: "sku", width: 22 },
  { key: "product", header: "product", width: 30 },
  { key: "metal", header: "metal", width: 10 },
  { key: "purity", header: "purity", width: 8 },
  { key: "colour", header: "colour", width: 10 },
  { key: "size", header: "size", width: 8 },
  { key: "stock", header: "stock", width: 9 },
  { key: "lowStockThreshold", header: "lowStockThreshold", width: 18 },
  { key: "sold", header: "sold", width: 8 },
];

export async function exportRows() {
  const inv = await prisma.inventory.findMany({
    where: { productVariant: { isActive: true } },
    include: { productVariant: { include: { product: { select: { name: true } } } } },
    orderBy: [{ productVariant: { product: { name: "asc" } } }, { productVariant: { sku: "asc" } }],
  });
  return inv.map((i) => ({
    sku: i.productVariant.sku, product: i.productVariant.product?.name || "",
    metal: i.productVariant.metalType || "", purity: i.productVariant.metalPurity || "",
    colour: i.productVariant.metalColor || "", size: i.productVariant.size || "",
    stock: i.stockQuantity, lowStockThreshold: i.lowStockThreshold, sold: i.soldQuantity,
  }));
}

// RFC 4180-ish CSV parser (quotes, doubled quotes, commas/newlines inside quotes, BOM)
export function parseCsv(text) {
  const s = String(text || "").replace(/^\uFEFF/, "");
  const rows = []; let row = []; let cell = ""; let q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}

/**
 * Import stock from CSV. Needs a "sku" column and at least one of "stock" / "lowStockThreshold"
 * (other columns, e.g. from our export, are ignored). apply=false only previews.
 */
export async function importCsv(text, { apply = false } = {}) {
  const rows = parseCsv(text);
  if (rows.length < 2) throw httpErr("The file has no rows to import");
  if (rows.length - 1 > MAX_ROWS) throw httpErr(`Up to ${MAX_ROWS} rows per file`);
  const head = rows[0].map((h) => h.trim().replace(/^'/, "").toLowerCase());
  const col = (names) => head.findIndex((h) => names.includes(h));
  const iSku = col(["sku"]);
  const iStock = col(["stock", "stockquantity", "quantity", "qty"]);
  const iThr = col(["lowstockthreshold", "low stock threshold", "alert", "alert at", "lowstock"]);
  if (iSku < 0) throw httpErr('The first row must name a "sku" column');
  if (iStock < 0 && iThr < 0) throw httpErr('Add a "stock" and/or "lowStockThreshold" column');

  const whole = (v) => { const t = String(v ?? "").trim().replace(/^'/, ""); return t === "" ? undefined : /^\d{1,6}$/.test(t) ? Number(t) : NaN; };
  const wanted = []; const errors = []; const seen = new Set();
  rows.slice(1).forEach((r, k) => {
    const line = k + 2;
    const sku = String(r[iSku] ?? "").trim().replace(/^'/, "");
    if (!sku) { errors.push({ line, message: "SKU is empty" }); return; }
    if (seen.has(sku.toUpperCase())) { errors.push({ line, sku, message: "SKU listed twice" }); return; }
    seen.add(sku.toUpperCase());
    const stock = iStock >= 0 ? whole(r[iStock]) : undefined;
    const thr = iThr >= 0 ? whole(r[iThr]) : undefined;
    if (Number.isNaN(stock)) { errors.push({ line, sku, message: "stock must be a whole number 0–999999" }); return; }
    if (Number.isNaN(thr)) { errors.push({ line, sku, message: "lowStockThreshold must be a whole number" }); return; }
    if (stock === undefined && thr === undefined) return; // nothing to change on this line
    wanted.push({ line, sku, stock, thr });
  });

  const found = await prisma.inventory.findMany({
    where: { productVariant: { sku: { in: wanted.map((w) => w.sku), mode: "insensitive" } } },
    include: { productVariant: { select: { sku: true, isActive: true, product: { select: { name: true } } } } },
  });
  const bySku = Object.fromEntries(found.map((f) => [f.productVariant.sku.toUpperCase(), f]));
  const changes = [];
  for (const w of wanted) {
    const inv = bySku[w.sku.toUpperCase()];
    if (!inv) { errors.push({ line: w.line, sku: w.sku, message: "No item with this SKU" }); continue; }
    const next = { stockQuantity: w.stock ?? inv.stockQuantity, lowStockThreshold: w.thr ?? inv.lowStockThreshold };
    if (next.stockQuantity === inv.stockQuantity && next.lowStockThreshold === inv.lowStockThreshold) continue;
    changes.push({
      id: inv.id, sku: inv.productVariant.sku, product: inv.productVariant.product?.name || "",
      from: { stock: inv.stockQuantity, lowStockThreshold: inv.lowStockThreshold },
      to: { stock: next.stockQuantity, lowStockThreshold: next.lowStockThreshold },
    });
  }
  errors.sort((a, b) => a.line - b.line);

  if (apply) {
    if (errors.length) throw httpErr(`Fix the ${errors.length} problem line(s) first — nothing was changed`);
    await prisma.$transaction(changes.map((c) => prisma.inventory.update({ where: { id: c.id }, data: { stockQuantity: c.to.stock, lowStockThreshold: c.to.lowStockThreshold } })));
    if (changes.length) invalidateProductCache();
  }
  return { applied: apply, rows: rows.length - 1, changes, unchanged: wanted.length - changes.length - errors.filter((e) => wanted.some((w) => w.line === e.line)).length, errors: errors.slice(0, 200) };
}
