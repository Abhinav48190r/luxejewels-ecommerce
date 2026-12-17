// Dashboard, analytics and the sales report: turns the rows from reportRepository
// into the numbers the admin screens show. No database access here.
import { reportRepository as repo } from "../repositories/reportRepository.ts";
import settingsService from "./settingsService.js";
import { splitGst } from "@luxe/shared/tax";
import { DAY_MS, localDay, parseRange, presetDays, dayBuckets } from "../lib/period.ts";

const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const share = (part, whole) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0);
const pct = (curr, prev) => (prev > 0 ? parseFloat((((curr - prev) / prev) * 100).toFixed(1)) : 0);
const statusCounts = (groups) => groups.map((g) => ({ status: g.status, count: g._count }));
const card = (p) => ({ id: p.id, name: p.name, slug: p.slug, image: p.images?.[0]?.url || null });

async function withCards(rows) {
  const cards = await repo.productCards(rows.map((r) => r.productId).filter(Boolean));
  return Object.fromEntries(cards.map((p) => [p.id, p]));
}

// ---------------------------------------------------------------- dashboard
export async function dashboard(query = {}) {
  const range = query.range || "30d";
  const daysBack = presetDays(range);
  const now = new Date();
  const startDate = new Date(now.getTime() - daysBack * DAY_MS);
  const prevStartDate = new Date(startDate.getTime() - daysBack * DAY_MS);
  const s = await repo.dashboardSnapshot(startDate, prevStartDate);

  const days = dayBuckets(daysBack, now, () => ({ revenue: 0, orders: 0 }));
  for (const o of s.paidOrders) {
    const d = days.get(localDay(new Date(o.createdAt)));
    if (d) { d.revenue += Number(o.total); d.orders += 1; }
  }
  const salesTrend = [...days.values()].map((d) => ({ ...d, revenue: r2(d.revenue) }));

  // metal-wise and category revenue from paid order lines
  const paidItems = await repo.paidItems(startDate);
  const metals = {};
  const catRevenue = {};
  for (const it of paidItems) {
    const metal = it.product?.metalType || "Other";
    const m = (metals[metal] ||= { metalType: metal, revenue: 0, quantity: 0, orderIds: new Set(), productIds: new Set() });
    m.revenue += Number(it.total);
    m.quantity += it.quantity;
    m.orderIds.add(it.orderId);
    if (it.productId) m.productIds.add(it.productId);
    const catId = it.product?.categoryId;
    if (catId) catRevenue[catId] = (catRevenue[catId] || 0) + Number(it.total);
  }
  const metalTotal = Object.values(metals).reduce((t, m) => t + m.revenue, 0);
  const metalTypeSales = Object.values(metals)
    .map((m) => ({
      metalType: m.metalType, revenue: r2(m.revenue), quantity: m.quantity,
      productCount: m.productIds.size, orderCount: m.orderIds.size, share: share(m.revenue, metalTotal),
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const [best, liked] = await Promise.all([repo.topSellers(startDate, undefined, "quantity", 5), repo.mostWishlisted(5)]);
  const [bestCards, likedCards] = await Promise.all([withCards(best), withCards(liked)]);
  const bestSellingProducts = best
    .map((r, i) => bestCards[r.productId] && { ...card(bestCards[r.productId]), soldCount: r._sum.quantity || 0, revenue: Number(r._sum.total || 0), rank: i + 1 })
    .filter(Boolean);
  const mostLikedProducts = liked
    .map((r) => likedCards[r.productId] && { ...card(likedCards[r.productId]), likeCount: r._count.productId })
    .filter(Boolean);

  const cats = Object.fromEntries((await repo.categoryNames(Object.keys(catRevenue))).map((c) => [c.id, c]));
  const catTotal = Object.values(catRevenue).reduce((t, v) => t + v, 0);
  const topCategories = Object.entries(catRevenue)
    .map(([id, revenue]) => {
      const c = cats[id];
      if (!c) return null;
      const purchaseCount = new Set(paidItems.filter((it) => it.product?.categoryId === id && it.productId).map((it) => it.productId)).size;
      return { id, name: c.name, slug: c.slug, revenue: r2(revenue), purchaseCount, share: share(revenue, catTotal) };
    })
    .filter(Boolean)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  const totalRevenue = Number(s.revenue._sum.total || 0);
  return {
    range,
    totalOrders: s.totalOrders,
    totalCustomers: s.totalCustomers,
    totalProducts: s.totalProducts,
    totalRevenue,
    revenueChange: pct(totalRevenue, Number(s.prevRevenue._sum.total || 0)),
    pendingOrders: s.pendingOrders,
    confirmedOrders: s.confirmedOrders,
    shippedOrders: s.shippedOrders,
    deliveredOrders: s.deliveredOrders,
    cancelledOrders: s.cancelledOrders,
    refundedCount: s.refundedCount,
    recentOrders: s.recentOrders,
    lowStockProducts: s.lowStock.map((inv) => ({
      id: inv.productVariant?.id || inv.id,
      name: inv.productVariant?.product?.name || "Unknown",
      slug: inv.productVariant?.product?.slug || null,
      sku: inv.productVariant?.sku,
      stockQuantity: inv.stockQuantity,
    })),
    salesTrend,
    orderStatusDistribution: statusCounts(s.statusGroups),
    metalTypeSales,
    bestSellingProducts,
    mostLikedProducts,
    topCategories,
  };
}

// ---------------------------------------------------------------- analytics
export async function analytics(query = {}) {
  const { startDate, endDate, daysBack, label } = parseRange(query);
  const prevStartDate = new Date(startDate.getTime() - daysBack * DAY_MS);
  const s = await repo.analyticsSnapshot(startDate, endDate, prevStartDate);

  const totalRevenue = Number(s.revenue._sum.total || 0);
  const paidCount = s.revenue._count || 0;
  const days = dayBuckets(daysBack, endDate, () => ({ revenue: 0, orders: 0, customers: 0 }));
  for (const o of s.paidOrders) {
    const d = days.get(localDay(new Date(o.createdAt)));
    if (d) { d.revenue += Number(o.total); d.orders += 1; }
  }
  for (const c of s.newCustomers) {
    const d = days.get(localDay(new Date(c.createdAt)));
    if (d) d.customers += 1;
  }

  const top = await repo.topSellers(startDate, endDate, "total", 10);
  const topCards = await withCards(top);
  const topProducts = top.map((it) => {
    const p = topCards[it.productId];
    return {
      id: it.productId, name: p?.name || "Unknown", slug: p?.slug || null, image: p?.images?.[0]?.url || null,
      soldCount: it._sum.quantity || 0, revenue: Number(it._sum.total || 0),
    };
  });

  const catRevenue = {};
  for (const it of await repo.paidItems(startDate, endDate)) {
    const catId = it.product?.categoryId;
    if (catId) catRevenue[catId] = (catRevenue[catId] || 0) + Number(it.total);
  }
  const catNames = Object.fromEntries((await repo.categoryNames(Object.keys(catRevenue))).map((c) => [c.id, c.name]));
  const topCategories = Object.entries(catRevenue)
    .map(([id, revenue]) => ({ id, name: catNames[id] || "Unknown", revenue }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);

  return {
    totalRevenue,
    totalOrders: s.orders,
    avgOrderValue: paidCount > 0 ? totalRevenue / paidCount : 0,
    totalCustomers: s.customers,
    revenueChange: pct(totalRevenue, Number(s.prevRevenue._sum.total || 0)),
    ordersChange: pct(s.orders, s.prevOrders),
    customersChange: pct(s.customers, s.prevCustomers),
    period: { label, from: startDate, to: endDate, days: daysBack },
    revenueByDay: [...days.values()].map((d) => ({ ...d, revenue: r2(d.revenue) })),
    orderStatusDistribution: statusCounts(s.statusGroups),
    paymentMethodDistribution: s.paymentGroups.map((g) => ({ method: g.paymentMethod || "UNKNOWN", count: g._count })),
    topProducts,
    topCategories,
  };
}

// ---------------------------------------------------------------- sales report
// One row per order in the period; cancelled orders are listed but left out of the totals.
export const SALES_COLUMNS = [
  { key: "order", header: "Order", width: 22 }, { key: "date", header: "Date", width: 12 },
  { key: "customer", header: "Customer", width: 20 }, { key: "email", header: "Email", width: 28 },
  { key: "city", header: "City", width: 14 }, { key: "state", header: "State", width: 14 },
  { key: "items", header: "Items", width: 7 }, { key: "pieces", header: "Pieces", width: 40 },
  { key: "status", header: "Status", width: 12 }, { key: "payment", header: "Payment", width: 10 },
  { key: "paid", header: "Paid?", width: 10 }, { key: "coupon", header: "Coupon", width: 10 }, { key: "gift", header: "Gift", width: 6 },
  { key: "taxable", header: "Taxable value", width: 14, money: true }, { key: "discount", header: "Discount", width: 11, money: true },
  { key: "cgst", header: "CGST", width: 10, money: true }, { key: "sgst", header: "SGST", width: 10, money: true },
  { key: "igst", header: "IGST", width: 10, money: true }, { key: "shipping", header: "Shipping", width: 10, money: true },
  { key: "total", header: "Total", width: 13, money: true },
];

export async function salesReport(query = {}) {
  const { startDate, endDate, label } = parseRange(query);
  const [orders, { store }] = await Promise.all([repo.salesOrders(startDate, endDate), settingsService.get()]);
  const rows = orders.map((o) => {
    let ship = {};
    try { ship = typeof o.shippingAddress === "string" ? JSON.parse(o.shippingAddress) : o.shippingAddress || {}; } catch { /* keep empty */ }
    const tax = r2(o.tax);
    const gst = splitGst(tax, ship.state, store.state);
    return {
      order: o.orderNumber,
      date: localDay(o.createdAt),
      customer: o.user?.name || "",
      email: o.user?.email || "",
      city: ship.city || "",
      state: ship.state || "",
      items: o.orderItems.reduce((t, i) => t + i.quantity, 0),
      pieces: o.orderItems.map((i) => `${i.productName} ×${i.quantity}`).join("; "),
      status: o.status,
      payment: o.paymentMethod || "",
      paid: o.paymentStatus,
      coupon: o.couponCode || "",
      gift: o.isGift ? "Yes" : "",
      // older orders did not store it: total minus GST and shipping
      taxable: r2(o.taxableValue) || r2(r2(o.total) - tax - r2(o.shippingFee)),
      discount: r2(o.discount),
      cgst: gst.cgst,
      sgst: gst.sgst,
      igst: gst.igst,
      shipping: r2(o.shippingFee),
      total: r2(o.total),
    };
  });
  const live = rows.filter((r) => r.status !== "CANCELLED");
  const sum = (k, list = live) => r2(list.reduce((t, r) => t + r[k], 0));
  const byPayment = {};
  for (const r of live) byPayment[r.payment || "—"] = r2((byPayment[r.payment || "—"] || 0) + r.total);
  const pieces = {};
  for (const o of orders.filter((x) => x.status !== "CANCELLED")) {
    for (const i of o.orderItems) {
      const p = (pieces[i.productName] ||= { piece: i.productName, qty: 0, sales: 0 });
      p.qty += i.quantity;
      p.sales = r2(p.sales + Number(i.total));
    }
  }
  const summary = {
    store: store.storeName, gstin: store.gstin, period: label,
    from: localDay(startDate), to: localDay(new Date(endDate.getTime() - 1)),
    orders: rows.length, cancelled: rows.length - live.length, liveOrders: live.length,
    paidRevenue: sum("total", live.filter((r) => r.paid === "PAID")),
    grossSales: sum("total"), taxable: sum("taxable"), discount: sum("discount"),
    cgst: sum("cgst"), sgst: sum("sgst"), igst: sum("igst"), shipping: sum("shipping"),
    avgOrder: live.length ? r2(sum("total") / live.length) : 0,
    byPayment,
    topPieces: Object.values(pieces).sort((a, b) => b.sales - a.sales).slice(0, 10),
  };
  return { summary, rows };
}

/** Sheets for the .xlsx download of the sales report. */
export function salesWorkbook({ summary, rows }) {
  const summaryRows = [
    ["Store", summary.store], ["GSTIN", summary.gstin || ""], ["Period", `${summary.from} to ${summary.to}`],
    ["Orders", summary.orders], ["Cancelled", summary.cancelled], ["Gross sales (excl. cancelled)", summary.grossSales],
    ["Paid so far", summary.paidRevenue], ["Taxable value", summary.taxable], ["Discounts", summary.discount],
    ["CGST", summary.cgst], ["SGST", summary.sgst], ["IGST", summary.igst], ["Shipping charged", summary.shipping],
    ["Average order", summary.avgOrder],
    ...Object.entries(summary.byPayment).map(([k, v]) => [`Sales by ${k}`, v]),
  ].map(([k, v]) => ({ k, v }));
  return [
    { name: "Summary", columns: [{ key: "k", header: "Item", width: 32 }, { key: "v", header: "Value", width: 22, money: true }], rows: summaryRows },
    { name: "Orders", columns: SALES_COLUMNS, rows },
    { name: "Top pieces", columns: [{ key: "piece", header: "Piece", width: 36 }, { key: "qty", header: "Qty", width: 8 }, { key: "sales", header: "Sales (incl. GST)", width: 18, money: true }], rows: summary.topPieces },
  ];
}
