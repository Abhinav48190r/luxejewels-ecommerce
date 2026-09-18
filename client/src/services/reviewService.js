import api from "./api";

export const reviewService = {
  // Get product reviews
  getProductReviews: async (productId, params = {}) => {
    const response = await api.get(`/reviews/product/${productId}`, { params });
    return response.data;
  },

  // Create review
  createReview: async (productId, data) => {
    const response = await api.post(`/reviews/product/${productId}`, data);
    return response.data;
  },

  // Update review
  updateReview: async (id, data) => {
    const response = await api.put(`/reviews/${id}`, data);
    return response.data;
  },

  // Delete review
  deleteReview: async (id) => {
    const response = await api.delete(`/reviews/${id}`);
    return response.data;
  },
};
