import api from "../lib/api";

export const orderService = {
  createOrder: async (data) => {
    const response = await api.post("/orders", data);
    return response.data;
  },

  getMyOrders: async (params = {}) => {
    const response = await api.get("/orders/my-orders", { params });
    return response.data;
  },

  getOrderById: async (id) => {
    const response = await api.get(`/orders/${id}`);
    return response.data;
  },

  cancelOrder: async (id) => {
    const response = await api.post(`/orders/${id}/cancel`);
    return response.data;
  },

  validateCoupon: async (data) => {
    const response = await api.post("/coupons/validate", data);
    return response.data;
  },
};
