import api from "../lib/api";

export const kitService = {
  // ============================================
  // PUBLIC
  // ============================================
  getAllKits: async (params = {}) => {
    const response = await api.get("/kits", { params });
    return response.data;
  },

  getKitBySlug: async (slug) => {
    const response = await api.get(`/kits/${slug}`);
    return response.data;
  },

  getFeaturedKits: async (limit = 8) => {
    const response = await api.get("/kits/featured", { params: { limit } });
    return response.data;
  },

  getNewArrivalKits: async (limit = 8) => {
    const response = await api.get("/kits/new-arrivals", { params: { limit } });
    return response.data;
  },

  getBestSellerKits: async (limit = 8) => {
    const response = await api.get("/kits/best-sellers", { params: { limit } });
    return response.data;
  },

  // ============================================
  // ADMIN
  // ============================================
  getKitById: async (id) => {
    const response = await api.get(`/kits/admin/${id}`);
    return response.data;
  },

  createKit: async (data) => {
    const response = await api.post("/kits", data);
    return response.data;
  },

  updateKit: async (id, data) => {
    const response = await api.put(`/kits/${id}`, data);
    return response.data;
  },

  deleteKit: async (id) => {
    const response = await api.delete(`/kits/${id}`);
    return response.data;
  },

  hardDeleteKit: async (id) => {
    const response = await api.delete(`/kits/${id}/permanent`);
    return response.data;
  },

  toggleKitActive: async (id) => {
    const response = await api.patch(`/kits/${id}/toggle-active`);
    return response.data;
  },
};

export default kitService;
