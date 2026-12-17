import api from "../lib/api";

export const productService = {
  // ============================================
  // PUBLIC
  // ============================================
  getProducts: async (params = {}) => {
    const response = await api.get("/products", { params });
    return response.data;
  },

  getProductBySlug: async (slug) => {
    const response = await api.get(`/products/${slug}`);
    return response.data;
  },

  getFeaturedProducts: async (limit = 8) => {
    const response = await api.get("/products/featured", { params: { limit } });
    return response.data;
  },

  getNewArrivals: async (limit = 8) => {
    const response = await api.get("/products/new-arrivals", {
      params: { limit },
    });
    return response.data;
  },

  getBestSellers: async (limit = 8) => {
    const response = await api.get("/products/best-sellers", {
      params: { limit },
    });
    return response.data;
  },

  // filter options + counts for the Shop sidebar
  getFacets: async () => {
    const response = await api.get("/products/facets");
    return response.data;
  },

  getCategories: async () => {
    const response = await api.get("/categories");
    return response.data;
  },

  getCategoryBySlug: async (slug) => {
    const response = await api.get(`/categories/${slug}`);
    return response.data;
  },

  getCollections: async () => {
    const response = await api.get("/collections");
    return response.data;
  },

  getCollectionBySlug: async (slug) => {
    const response = await api.get(`/collections/${slug}`);
    return response.data;
  },

  // ============================================
  // 🆕 ADMIN — Form metadata (all masters)
  // ============================================
  getFormMetadata: async () => {
    const response = await api.get("/products/admin/form-metadata");
    return response.data;
  },

  // ============================================
  // ADMIN
  // ============================================
  createProduct: async (data) => {
    const response = await api.post("/products", data);
    return response.data;
  },

  updateProduct: async (id, data) => {
    const response = await api.put(`/products/${id}`, data);
    return response.data;
  },

  deleteProduct: async (id) => {
    const response = await api.delete(`/products/${id}`);
    return response.data;
  },

  hardDeleteProduct: async (id) => {
    const response = await api.delete(`/products/${id}/permanent`);
    return response.data;
  },

  getProductById: async (id) => {
    const response = await api.get(`/products/admin/${id}`);
    return response.data;
  },
};

export default productService;
