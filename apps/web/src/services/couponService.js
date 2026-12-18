import api from "../lib/api";

export const couponService = {
  // Get available/public coupons for suggestions
  getAvailableCoupons: async () => {
    const response = await api.get("/coupons/available");
    return response.data;
  },

  // Validate a coupon code
  validateCoupon: async (code, orderAmount) => {
    const response = await api.post("/coupons/validate", { code, orderAmount });
    return response.data;
  },
};
