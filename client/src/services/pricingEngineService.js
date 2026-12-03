import api from "./api";

// Single pricing engine (server). The client never computes prices itself.
export const pricingEngineService = {
  today: async () => (await api.get("/pricing/today")).data,
  quote: async (body) => (await api.post("/pricing/quote", body)).data,

  // admin
  getMaster: async () => (await api.get("/pricing/admin/master")).data,
  saveMaster: async (data, version) => (await api.put("/pricing/admin/master", { data, version })).data,
  setRate: async (metal, rate) => (await api.post("/pricing/admin/rate", { metal, rate })).data,
  approveRate: async () => (await api.post("/pricing/admin/rate/approve")).data,
  rejectRate: async () => (await api.post("/pricing/admin/rate/reject")).data,
  rateHistory: async (limit = 100) => (await api.get("/pricing/admin/rate-history", { params: { limit } })).data,
  preview: async (body) => (await api.post("/pricing/admin/preview", body)).data,
};

export const inr = (v, d = 0) =>
  (v < 0 ? "−" : "") + "₹" + Math.abs(Number(v) || 0).toLocaleString("en-IN", { maximumFractionDigits: d, minimumFractionDigits: d });

export default pricingEngineService;
