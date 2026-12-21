import api from "../lib/api";

// Single pricing engine (server). The client never computes prices itself.
export const pricingEngineService = {
  today: async () => (await api.get("/pricing/today")).data,
  quote: async (body) => (await api.post("/pricing/quote", body)).data,
  history: async (metal = "gold", days = 30) => (await api.get("/pricing/history", { params: { metal, days } })).data,

  // admin
  getMaster: async () => (await api.get("/pricing/admin/master")).data,
  // confirm: save although products lose something (the API lists what, with status 409)
  saveMaster: async (data, version, confirm = false) => (await api.put("/pricing/admin/master", { data, version, confirm })).data,
  setRate: async (metal, rate) => (await api.post("/pricing/admin/rate", { metal, rate })).data,
  approveRate: async () => (await api.post("/pricing/admin/rate/approve")).data,
  fetchRates: async () => (await api.post("/pricing/admin/rate/fetch")).data,
  rejectRate: async () => (await api.post("/pricing/admin/rate/reject")).data,
  rateHistory: async (limit = 100) => (await api.get("/pricing/admin/rate-history", { params: { limit } })).data,
  preview: async (body) => (await api.post("/pricing/admin/preview", body)).data,
};

// paise are shown only when there are any, unless a fixed number of decimals is asked for
export const inr = (v, d = Math.round((Number(v) || 0) * 100) % 100 ? 2 : 0) =>
  (v < 0 ? "−" : "") + "₹" + Math.abs(Number(v) || 0).toLocaleString("en-IN", { maximumFractionDigits: d, minimumFractionDigits: d });

export default pricingEngineService;
