import api from "../lib/api";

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

  // Upload up to 3 photos for a review; returns { urls }
  uploadPhotos: async (files) => {
    const fd = new FormData();
    [...files].slice(0, 3).forEach((f) => fd.append("photos", f));
    const response = await api.post("/reviews/photos", fd, { headers: { "Content-Type": "multipart/form-data" } });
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
