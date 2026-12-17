import { masterTablesRepository as repo } from "../repositories/masterTablesRepository.ts";
import { sendSuccess } from "../utils/response.js";

const toSlug = (str) =>
  String(str || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const createCrud = (modelName, options = {}) => {
  const { searchFields = ["name"], slugFrom = null } = options;

  return {
    getAll: async (req, res, next) => {
      try {
        const { search, isActive, page, limit } = req.query;
        const take = parseInt(limit) || 20;
        const { items, total } = await repo.list(modelName, {
          search,
          isActive,
          searchFields,
          orderBy: options.defaultOrderBy || { createdAt: "desc" },
          page: page ? { skip: (parseInt(page) - 1) * take, take } : undefined,
        });

        sendSuccess(res, "Retrieved successfully", items, { total });
      } catch (error) {
        next(error);
      }
    },

    getById: async (req, res, next) => {
      try {
        const item = await repo.find(modelName, req.params.id);
        if (!item) {
          return res.status(404).json({ success: false, message: "Not found" });
        }
        sendSuccess(res, "Retrieved successfully", item);
      } catch (error) {
        next(error);
      }
    },

    create: async (req, res, next) => {
      try {
        const data = { ...req.body };
        if (slugFrom && data[slugFrom] && !data.slug) {
          data.slug = toSlug(data[slugFrom]);
        }
        const item = await repo.create(modelName, data);
        sendSuccess(res, "Created successfully", item, null, 201);
      } catch (error) {
        next(error);
      }
    },

    update: async (req, res, next) => {
      try {
        const data = { ...req.body };
        if (slugFrom && data[slugFrom] && !data.slug) {
          data.slug = toSlug(data[slugFrom]);
        }
        const item = await repo.update(modelName, req.params.id, data);
        sendSuccess(res, "Updated successfully", item);
      } catch (error) {
        next(error);
      }
    },

    remove: async (req, res, next) => {
      try {
        await repo.remove(modelName, req.params.id);
        sendSuccess(res, "Deleted successfully", { id: req.params.id });
      } catch (error) {
        next(error);
      }
    },

    toggleActive: async (req, res, next) => {
      try {
        const existing = await repo.find(modelName, req.params.id);
        if (!existing) {
          return res.status(404).json({ success: false, message: "Not found" });
        }
        const item = await repo.update(modelName, req.params.id, { isActive: !existing.isActive });
        sendSuccess(res, "Status toggled", item);
      } catch (error) {
        next(error);
      }
    },
  };
};

export const jewelleryTypeController = createCrud("jewelleryType", {
  searchFields: ["name"],
  slugFrom: "name",
  defaultOrderBy: { sortOrder: "asc" },
});

export const metalMasterController = {
  ...createCrud("metalMaster", {
    searchFields: ["metalType", "karat", "purityLabel"],
    defaultOrderBy: [{ metalType: "asc" }, { karat: "asc" }],
  }),

  create: async (req, res, next) => {
    try {
      const data = { ...req.body };
      const item = await repo.create("metalMaster", data);
      await repo.logMetalRate({
        metalMasterId: item.id,
        ratePerGram: item.ratePerGram,
        marginPerGram: item.marginPerGram,
        changedBy: req.user?.id || null,
        note: "Initial creation",
      });
      sendSuccess(res, "Metal created", item, null, 201);
    } catch (error) {
      next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const existing = await repo.find("metalMaster", req.params.id);
      if (!existing)
        return res.status(404).json({ success: false, message: "Not found" });

      const data = { ...req.body };
      const item = await repo.update("metalMaster", req.params.id, data);

      const rateChanged =
        (data.ratePerGram !== undefined &&
          data.ratePerGram !== existing.ratePerGram) ||
        (data.marginPerGram !== undefined &&
          data.marginPerGram !== existing.marginPerGram);

      if (rateChanged) {
        await repo.logMetalRate({
          metalMasterId: item.id,
          ratePerGram: item.ratePerGram,
          marginPerGram: item.marginPerGram,
          changedBy: req.user?.id || null,
          note: `Old rate: ₹${existing.ratePerGram} → New: ₹${item.ratePerGram}`,
        });
      }

      sendSuccess(res, "Metal updated", item);
    } catch (error) {
      next(error);
    }
  },

  getHistory: async (req, res, next) => {
    try {
      const history = await repo.metalRateHistory(req.params.id);
      sendSuccess(res, "History retrieved", history);
    } catch (error) {
      next(error);
    }
  },
};

export const materialColorController = createCrud("materialColor", {
  searchFields: ["name"],
  defaultOrderBy: { sortOrder: "asc" },
});

export const makingChargeMasterController = createCrud("makingChargeMaster", {
  searchFields: ["name", "appliesTo"],
});

export const productStyleController = createCrud("productStyle", {
  searchFields: ["name"],
  slugFrom: "name",
  defaultOrderBy: { sortOrder: "asc" },
});

export const stoneMasterController = createCrud("stoneMaster", {
  searchFields: ["name", "category", "origin"],
  slugFrom: "name",
  defaultOrderBy: { sortOrder: "asc" },
});

export const stoneShapeController = createCrud("stoneShape", {
  searchFields: ["name"],
  slugFrom: "name",
  defaultOrderBy: { sortOrder: "asc" },
});

export const sizeMasterController = createCrud("sizeMaster", {
  searchFields: ["type", "value", "displayValue"],
  defaultOrderBy: [{ type: "asc" }, { sortOrder: "asc" }],
});

export const sizeWeightFactorController = createCrud("sizeWeightFactor", {
  searchFields: ["sizeType", "sizeValue", "metalType"],
  defaultOrderBy: [{ sizeType: "asc" }, { sizeValue: "asc" }],
});

export const occasionMasterController = createCrud("occasionMaster", {
  searchFields: ["name", "season"],
  slugFrom: "name",
  defaultOrderBy: { sortOrder: "asc" },
});

export const returnPolicyController = createCrud("returnPolicy", {
  searchFields: ["name", "refundType"],
  defaultOrderBy: { createdAt: "desc" },
});

export const karigarController = createCrud("karigar", {
  searchFields: ["name", "phone", "expertise", "location"],
});
