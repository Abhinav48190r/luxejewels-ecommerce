import api from "./api";

export const productService = {
  // Get all products with filters
  getProducts: async (params = {}) => {
    const response = await api.get("/products", { params });
    return response.data;
  },

  // Get product by slug
  getProductBySlug: async (slug) => {
    const response = await api.get(`/products/${slug}`);
    return response.data;
  },

  // Get featured products
  getFeaturedProducts: async (limit = 8) => {
    const response = await api.get("/products/featured", { params: { limit } });
    return response.data;
  },

  // Get new arrivals
  getNewArrivals: async (limit = 8) => {
    const response = await api.get("/products/new-arrivals", {
      params: { limit },
    });
    return response.data;
  },

  // Get best sellers
  getBestSellers: async (limit = 8) => {
    const response = await api.get("/products/best-sellers", {
      params: { limit },
    });
    return response.data;
  },

  // Get categories
  getCategories: async () => {
    const response = await api.get("/categories");
    return response.data;
  },

  // Get category by slug
  getCategoryBySlug: async (slug) => {
    const response = await api.get(`/categories/${slug}`);
    return response.data;
  },

  // Get collections
  getCollections: async () => {
    const response = await api.get("/collections");
    return response.data;
  },

  // Get collection by slug
  getCollectionBySlug: async (slug) => {
    const response = await api.get(`/collections/${slug}`);
    return response.data;
  },

  // Admin: Create product
  createProduct: async (data) => {
    const response = await api.post("/products", data);
    return response.data;
  },

  // Admin: Update product
  updateProduct: async (id, data) => {
    const response = await api.put(`/products/${id}`, data);
    return response.data;
  },

  // Admin: Delete product (soft)
  deleteProduct: async (id) => {
    const response = await api.delete(`/products/${id}`);
    return response.data;
  },

  // Admin: Hard delete product
  hardDeleteProduct: async (id) => {
    const response = await api.delete(`/products/${id}/permanent`);
    return response.data;
  },

  // Admin: Get product by ID
  getProductById: async (id) => {
    const response = await api.get(`/products/admin/${id}`);
    return response.data;
  },
};
