import api from "../lib/api";

export const adminService = {
  // ============================================
  // DASHBOARD
  // ============================================
  getDashboard: async (params = {}) => {
    const response = await api.get("/admin/dashboard", { params });
    return response.data;
  },

  // ============================================
  // ANALYTICS
  // ============================================
  getAnalytics: async (params = {}) => {
    const response = await api.get("/admin/analytics", { params });
    return response.data;
  },

  // ============================================
  // PRODUCTS
  // ============================================
  getProducts: async (params = {}) => {
    const response = await api.get("/admin/products", { params });
    return response.data;
  },
  getProductById: async (id) => {
    const response = await api.get(`/admin/products/${id}`);
    return response.data;
  },
  updateProduct: async (id, data) => {
    const response = await api.put(`/admin/products/${id}`, data);
    return response.data;
  },
  deleteProduct: async (id) => {
    const response = await api.delete(`/admin/products/${id}`);
    return response.data;
  },

  // ============================================
  // 🆕 KITS
  // ============================================
  getKits: async (params = {}) => {
    const response = await api.get("/admin/kits", { params });
    return response.data;
  },
  getKitById: async (id) => {
    const response = await api.get(`/kits/admin/${id}`);
    return response.data;
  },
  deleteKit: async (id) => {
    const response = await api.delete(`/kits/${id}`);
    return response.data;
  },
  toggleKitActive: async (id) => {
    const response = await api.patch(`/kits/${id}/toggle-active`);
    return response.data;
  },

  // ============================================
  // INVENTORY
  // ============================================
  exportStock: async (format = "csv") => (await api.get("/admin/inventory/export", { params: { format }, responseType: "blob" })).data,
  importStock: async (csv, apply = false) => (await api.post(`/admin/inventory/import${apply ? "?apply=1" : ""}`, { csv })).data,

  getInventory: async (params = {}) => {
    const response = await api.get("/admin/inventory", { params });
    return response.data;
  },
  updateInventory: async (id, data) => {
    const response = await api.put(`/admin/inventory/${id}`, data);
    return response.data;
  },

  // ============================================
  // CATEGORIES
  // ============================================
  getCategories: async () => {
    const response = await api.get("/admin/categories");
    return response.data;
  },
  createCategory: async (data) => {
    const response = await api.post("/admin/categories", data);
    return response.data;
  },
  updateCategory: async (id, data) => {
    const response = await api.put(`/admin/categories/${id}`, data);
    return response.data;
  },
  deleteCategory: async (id) => {
    const response = await api.delete(`/admin/categories/${id}`);
    return response.data;
  },

  // ============================================
  // COLLECTIONS
  // ============================================
  getCollections: async () => {
    const response = await api.get("/admin/collections");
    return response.data;
  },
  createCollection: async (data) => {
    const response = await api.post("/admin/collections", data);
    return response.data;
  },
  updateCollection: async (id, data) => {
    const response = await api.put(`/admin/collections/${id}`, data);
    return response.data;
  },
  deleteCollection: async (id) => {
    const response = await api.delete(`/admin/collections/${id}`);
    return response.data;
  },

  // ============================================
  // ORDERS
  // ============================================
  getOrders: async (params = {}) => {
    const response = await api.get("/admin/orders", { params });
    return response.data;
  },
  getOrderById: async (id) => {
    const response = await api.get(`/admin/orders/${id}`);
    return response.data;
  },
  updateOrderStatus: async (id, data) => {
    const response = await api.put(`/admin/orders/${id}/status`, data);
    return response.data;
  },
  cancelOrder: async (id) => {
    const response = await api.post(`/admin/orders/${id}/cancel`);
    return response.data;
  },

  // ============================================
  // CUSTOMERS
  // ============================================
  getCustomers: async (params = {}) => {
    const response = await api.get("/admin/customers", { params });
    return response.data;
  },
  updateUserStatus: async (id, data) => {
    const response = await api.put(`/admin/customers/${id}/status`, data);
    return response.data;
  },

  // ============================================
  // REVIEWS
  // ============================================
  getReviews: async (params = {}) => {
    const response = await api.get("/admin/reviews", { params });
    return response.data;
  },
  deleteReview: async (id) => {
    const response = await api.delete(`/admin/reviews/${id}`);
    return response.data;
  },

  // ============================================
  // COUPONS
  // ============================================
  getCoupons: async () => {
    const response = await api.get("/admin/coupons");
    return response.data;
  },
  createCoupon: async (data) => {
    const response = await api.post("/admin/coupons", data);
    return response.data;
  },
  updateCoupon: async (id, data) => {
    const response = await api.put(`/admin/coupons/${id}`, data);
    return response.data;
  },
  deleteCoupon: async (id) => {
    const response = await api.delete(`/admin/coupons/${id}`);
    return response.data;
  },

  // ============================================
  // STAFF
  // ============================================
  getStaff: async () => {
    const response = await api.get("/admin/staff");
    return response.data;
  },
  createStaff: async (data) => {
    const response = await api.post("/admin/staff", data);
    return response.data;
  },
  updateStaff: async (id, data) => {
    const response = await api.put(`/admin/staff/${id}`, data);
    return response.data;
  },
  // staff roles (owner only)
  getRoles: async () => {
    const response = await api.get("/admin/roles");
    return response.data;
  },
  createRole: async (data) => {
    const response = await api.post("/admin/roles", data);
    return response.data;
  },
  updateRole: async (id, data) => {
    const response = await api.put(`/admin/roles/${id}`, data);
    return response.data;
  },
  deleteRole: async (id) => {
    const response = await api.delete(`/admin/roles/${id}`);
    return response.data;
  },
  deleteStaff: async (id) => {
    const response = await api.delete(`/admin/staff/${id}`);
    return response.data;
  },

  // ============================================
  // ACTIVITY LOG
  // ============================================
  getSalesReport: async (params = {}) => (await api.get("/admin/reports/sales", { params })).data,
  downloadSalesReport: async (params = {}) => (await api.get("/admin/reports/sales", { params, responseType: "blob" })).data,
  getAbandoned: async () => (await api.get("/admin/abandoned")).data,
  sendBagReminder: async (userId) => (await api.post(`/admin/abandoned/${userId}/remind`)).data,
  getEmails: async (params = {}) => (await api.get("/admin/emails", { params })).data,
  getEmail: async (id) => (await api.get(`/admin/emails/${id}`)).data,

  getActivityLog: async (params = {}) => {
    const response = await api.get("/admin/activity", { params });
    return response.data;
  },
  getSettings: async () => {
    const response = await api.get("/admin/settings");
    return response.data;
  },
  updateSettings: async (section, data) => {
    const response = await api.put(`/admin/settings/${section}`, data);
    return response.data;
  },
};
