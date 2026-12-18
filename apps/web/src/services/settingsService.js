import api from "../lib/api";

// Public store settings (contact details, shipping, payment options).
// Fetched once per page load and shared; falls back to sensible defaults.
export const DEFAULT_STORE_SETTINGS = {
  store: { storeName: "LuxeJewels", email: "hello@luxejewels.in", phone: "+91 98765 43210", address: "Zaveri Bazaar, Mumbai 400002", hours: "Mon – Sat, 10 am – 7 pm IST" },
  shipping: { freeShippingThreshold: 5000, standardFee: 99, deliveryDaysMin: 3, deliveryDaysMax: 5 },
  payment: { razorpayEnabled: true, codEnabled: true, codMaxOrder: 50000 },
  grievance: { name: "", designation: "Grievance Officer", email: "", phone: "", address: "", hours: "" },
  analytics: { gtmId: "" },
};

let pending = null;
export const settingsService = {
  getPublic() {
    if (!pending) {
      pending = api
        .get("/settings")
        .then((r) => r.data?.data || DEFAULT_STORE_SETTINGS)
        .catch(() => { pending = null; return DEFAULT_STORE_SETTINGS; });
    }
    return pending;
  },
  refresh() { pending = null; return this.getPublic(); },
};
