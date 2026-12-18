import api from "../lib/api";

// ============================================
// GENERIC MASTER API FACTORY
// ============================================
const createMasterApi = (endpoint) => ({
  getAll: async (params = {}) => {
    const response = await api.get(`/admin/master/${endpoint}`, { params });
    return response.data;
  },
  getById: async (id) => {
    const response = await api.get(`/admin/master/${endpoint}/${id}`);
    return response.data;
  },
  create: async (data) => {
    const response = await api.post(`/admin/master/${endpoint}`, data);
    return response.data;
  },
  update: async (id, data) => {
    const response = await api.put(`/admin/master/${endpoint}/${id}`, data);
    return response.data;
  },
  remove: async (id) => {
    const response = await api.delete(`/admin/master/${endpoint}/${id}`);
    return response.data;
  },
  toggleActive: async (id) => {
    const response = await api.patch(
      `/admin/master/${endpoint}/${id}/toggle-active`,
    );
    return response.data;
  },
});

// ============================================
// EXPORT ALL MASTER APIs
// ============================================
export const masterService = {
  getStats: async () => {
    const response = await api.get("/admin/master/stats");
    return response.data;
  },

  jewelleryTypes: createMasterApi("jewellery-types"),
  metals: {
    ...createMasterApi("metals"),
    getHistory: async (id) => {
      const response = await api.get(`/admin/master/metals/${id}/history`);
      return response.data;
    },
  },
  materialColors: createMasterApi("material-colors"),
  makingCharges: createMasterApi("making-charges"),
  productStyles: createMasterApi("product-styles"),
  stones: createMasterApi("stones"),
  stoneShapes: createMasterApi("stone-shapes"),
  sizes: createMasterApi("sizes"),
  sizeWeightFactors: createMasterApi("size-weight-factors"),
  occasions: createMasterApi("occasions"),
  returnPolicies: createMasterApi("return-policies"),
  karigars: createMasterApi("karigars"),
};

export default masterService;
