import api from "../lib/api";

// "Tell me when this drops to ₹X" — prices are always worked out on the server
export const priceAlertService = {
  create: async (body) => (await api.post("/price-alerts", body)).data,
  mine: async () => (await api.get("/price-alerts/mine")).data,
  remove: async (id) => (await api.delete(`/price-alerts/${id}`)).data,
  cancelByLink: async (id, t) => (await api.post("/price-alerts/cancel", { id, t })).data,
};
