import api from "../lib/api";

// Response shape assumed:
// { success: true, data: [{ id, title, subtitle, description, image, link, buttonText, position, sortOrder, isActive }, ...] }

export const bannerService = {
  // Public — only active banners
  async getActiveBanners() {
    const response = await api.get("/banners");
    return response.data;
  },

  // Public — filter by position (HERO, PROMO, CATEGORY, NEWSLETTER)
  async getBannersByPosition(position) {
    const response = await api.get("/banners", { params: { position } });
    return response.data;
  },

  // Admin — all banners including inactive
  async getAllBanners() {
    const response = await api.get("/banners/admin/all");
    return response.data;
  },

  async createBanner(payload) {
    const response = await api.post("/banners", payload);
    return response.data;
  },

  async updateBanner(id, payload) {
    const response = await api.put(`/banners/${id}`, payload);
    return response.data;
  },

  async deleteBanner(id) {
    const response = await api.delete(`/banners/${id}`);
    return response.data;
  },
};

export default bannerService;
