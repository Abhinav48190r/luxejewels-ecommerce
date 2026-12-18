import api from "../lib/api";

export const paymentService = {
  // Create payment order (calls backend → Razorpay)
  createPayment: async (orderId) => {
    const response = await api.post("/payments/create", { orderId });
    return response.data;
  },

  // Verify payment after Razorpay success
  verifyPayment: async (paymentData) => {
    const response = await api.post("/payments/verify", paymentData);
    return response.data;
  },

  // Get payment status
  getPaymentStatus: async (orderId) => {
    const response = await api.get(`/payments/status/${orderId}`);
    return response.data;
  },

  // Refund (Admin only)
  refundPayment: async (orderId, amount = null) => {
    const response = await api.post(`/payments/refund/${orderId}`, { amount });
    return response.data;
  },
};
