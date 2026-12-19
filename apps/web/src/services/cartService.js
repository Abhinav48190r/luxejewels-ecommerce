import api from "../lib/api";

export const cartService = {
  // Get cart
  getCart: async () => {
    const response = await api.get("/cart");
    return response.data;
  },

  // Add to cart
  addToCart: async (data) => {
    const response = await api.post("/cart/add", data);
    return response.data;
  },

  // Update cart item
  updateCartItem: async (id, data) => {
    const response = await api.put(`/cart/${id}`, data);
    return response.data;
  },

  // Remove cart item
  removeCartItem: async (id) => {
    const response = await api.delete(`/cart/${id}`);
    return response.data;
  },

  // On sign-in: add the browser's bag to the account in one call; meta.failed lists lines that couldn't be added
  mergeGuestBag: async (items) => {
    const response = await api.post("/cart/merge", { items });
    return response.data;
  },

  // Price a guest bag (no login): [{ key, productId|kitId, quantity, selection }]
  guestQuote: async (items) => {
    const response = await api.post("/cart/guest-quote", { items });
    return response.data;
  },

  // Clear cart
  clearCart: async () => {
    const response = await api.delete("/cart");
    return response.data;
  },
};
