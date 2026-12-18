// Store settings edited in Admin → Settings and used across the site:
// contact details (contact page), shipping fee + free-shipping limit (cart/checkout/orders),
// delivery estimate (order dates) and which payment methods are offered.
import { settingsRepository as repo } from "../repositories/settingsRepository.ts";
import { DEFAULT_FEATURES, parseFeatureFlags, isFeatureKey } from "@luxe/shared/features";

export const DEFAULT_SETTINGS = {
  store: {
    storeName: "LuxeJewels",
    email: "hello@luxejewels.in",
    phone: "+91 98765 43210",
    address: "Zaveri Bazaar, Mumbai 400002",
    hours: "Mon – Sat, 10 am – 7 pm IST",
    // for the GST tax invoice (demo values — replace with the real registration)
    gstin: "27ABCDE1234F1Z5",
    state: "Maharashtra",
  },
  shipping: {
    freeShippingThreshold: 5000,
    standardFee: 99,
    deliveryDaysMin: 3,
    deliveryDaysMax: 5,
  },
  payment: {
    razorpayEnabled: true,
    codEnabled: true,
    codMaxOrder: 50000, // cash on delivery only up to this order total (1 – 1,99,999; cash of ₹2 lakh or more isn't allowed)
  },
  // Grievance officer, shown in the footer and on /grievance
  // (Consumer Protection (E-Commerce) Rules 2020; demo values, replace with the real officer)
  grievance: {
    name: "Priya Sharma",
    designation: "Grievance Officer",
    email: "grievance@luxejewels.in",
    phone: "+91 98765 43211",
    address: "Zaveri Bazaar, Mumbai 400002",
    hours: "Mon – Fri, 10 am – 6 pm IST",
  },
  // Google Tag Manager container. Empty = no analytics or marketing tags at all; when set, the
  // storefront loads it only after the shopper agrees in the cookie banner (Consent Mode v2).
  analytics: {
    gtmId: "",
  },
  // modules that ship switched off (Admin → Settings → Modules)
  features: { ...DEFAULT_FEATURES },
};

const bad = (m) => { const e = new Error(m); e.statusCode = 400; return e; };
const clean = (v, max = 200) => String(v ?? "").trim().slice(0, max);
const money = (v, label) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 10000000) throw bad(`${label} must be a number from 0 upwards`);
  return Math.round(n * 100) / 100;
};
const days = (v, label) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 60) throw bad(`${label} must be a whole number of days (1–60)`);
  return n;
};

const merge = (saved) => ({
  store: { ...DEFAULT_SETTINGS.store, ...(saved?.store || {}) },
  shipping: { ...DEFAULT_SETTINGS.shipping, ...(saved?.shipping || {}) },
  payment: { ...DEFAULT_SETTINGS.payment, ...(saved?.payment || {}) },
  grievance: { ...DEFAULT_SETTINGS.grievance, ...(saved?.grievance || {}) },
  analytics: { ...DEFAULT_SETTINGS.analytics, ...(saved?.analytics || {}) },
  features: parseFeatureFlags(saved?.features).flags,
});

let cache = null;
let cacheAt = 0;
const TTL = 30 * 1000;

class SettingsService {
  async get() {
    if (cache && Date.now() - cacheAt < TTL) return cache;
    cache = merge(await repo.read());
    cacheAt = Date.now();
    return cache;
  }

  // What the storefront may see (no internal limits beyond what checkout needs)
  async getPublic() {
    const s = await this.get();
    return { store: s.store, shipping: s.shipping, payment: s.payment, grievance: s.grievance, analytics: s.analytics, features: s.features };
  }

  // section: "store" | "shipping" | "payment" | "grievance" | "analytics" | "features"
  async update(section, input = {}) {
    const current = await this.get();
    const next = { ...current };
    if (section === "store") {
      const email = clean(input.email, 120);
      if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw bad("Enter a valid email address");
      const storeName = clean(input.storeName, 80);
      if (!storeName) throw bad("Store name is required");
      const gstin = clean(input.gstin, 15).toUpperCase();
      if (gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) throw bad("GSTIN should look like 27ABCDE1234F1Z5 (15 characters)");
      next.store = { storeName, email, phone: clean(input.phone, 40), address: clean(input.address, 200), hours: clean(input.hours, 80), gstin, state: clean(input.state ?? current.store.state, 60) };
    } else if (section === "shipping") {
      const min = days(input.deliveryDaysMin, "Fastest delivery");
      const max = days(input.deliveryDaysMax, "Slowest delivery");
      if (max < min) throw bad("Slowest delivery can't be sooner than the fastest");
      next.shipping = {
        freeShippingThreshold: money(input.freeShippingThreshold, "Free shipping limit"),
        standardFee: money(input.standardFee, "Shipping fee"),
        deliveryDaysMin: min,
        deliveryDaysMax: max,
      };
    } else if (section === "payment") {
      const razorpayEnabled = !!input.razorpayEnabled;
      const codEnabled = !!input.codEnabled;
      if (!razorpayEnabled && !codEnabled) throw bad("Keep at least one way to pay switched on");
      const codMaxOrder = money(input.codMaxOrder ?? current.payment.codMaxOrder, "Cash-on-delivery limit");
      // Income Tax Act s.269ST: no cash of ₹2,00,000 or more for one transaction
      if (codMaxOrder < 1 || codMaxOrder > 199999) throw bad("The cash-on-delivery limit must be from ₹1 to ₹1,99,999 — cash of ₹2 lakh or more isn't allowed");
      next.payment = { razorpayEnabled, codEnabled, codMaxOrder };
    } else if (section === "grievance") {
      // the rules require a named officer and a way to reach them
      const name = clean(input.name, 80);
      const email = clean(input.email, 120);
      if (!name) throw bad("Grievance officer name is required");
      if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw bad("Enter a valid email for the grievance officer");
      next.grievance = {
        name,
        designation: clean(input.designation, 80) || "Grievance Officer",
        email,
        phone: clean(input.phone, 40),
        address: clean(input.address, 200),
        hours: clean(input.hours, 80),
      };
    } else if (section === "analytics") {
      // the ID goes into a script URL on every page, so only the exact GTM format is accepted
      const gtmId = clean(input.gtmId, 20).toUpperCase();
      if (gtmId && !/^GTM-[A-Z0-9]{4,12}$/.test(gtmId)) throw bad("The Tag Manager ID looks like GTM-XXXXXXX");
      next.analytics = { gtmId };
    } else if (section === "features") {
      const { flags, unknown } = parseFeatureFlags(input, current.features);
      if (unknown.length) throw bad(`Unknown module: ${unknown.join(", ")}`);
      next.features = flags;
    } else {
      throw bad("Unknown settings section");
    }
    await repo.write(next);
    cache = next;
    cacheAt = Date.now();
    return next;
  }

  // Whether a module is switched on (unknown names count as off)
  async isFeatureOn(key) {
    if (!isFeatureKey(key)) return false;
    const { features } = await this.get();
    return features[key] === true;
  }

  // Shipping fee for a cart subtotal (before GST), using the current settings
  async shippingFor(subtotal) {
    const { shipping } = await this.get();
    if (!subtotal) return { fee: 0, freeAbove: shipping.freeShippingThreshold };
    return { fee: subtotal >= shipping.freeShippingThreshold ? 0 : shipping.standardFee, freeAbove: shipping.freeShippingThreshold };
  }
}

export default new SettingsService();
