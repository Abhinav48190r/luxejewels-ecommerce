import api from "./api";

export const authService = {
  register: async (data) => {
    const response = await api.post("/auth/register", data);
    return response.data;
  },

  login: async (data) => {
    const response = await api.post("/auth/login", data);
    return response.data;
  },

  adminLogin: async (data) => {
    const response = await api.post("/auth/admin/login", data);
    return response.data;
  },

  getCurrentUser: async () => {
    const response = await api.get("/auth/me");
    return response.data;
  },

  updateProfile: async (data) => {
    const response = await api.put("/auth/profile", data);
    return response.data;
  },

  changePassword: async (data) => {
    const response = await api.put("/auth/change-password", data);
    return response.data;
  },

  // Addresses
  getAddresses: async () => {
    const response = await api.get("/auth/addresses");
    return response.data;
  },

  createAddress: async (data) => {
    const response = await api.post("/auth/addresses", data);
    return response.data;
  },

  updateAddress: async (id, data) => {
    const response = await api.put(`/auth/addresses/${id}`, data);
    return response.data;
  },

  deleteAddress: async (id) => {
    const response = await api.delete(`/auth/addresses/${id}`);
    return response.data;
  },
};
