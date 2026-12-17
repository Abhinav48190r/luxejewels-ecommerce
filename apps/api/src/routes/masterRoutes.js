import { masterTablesRepository } from "../repositories/masterTablesRepository.ts";
import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  jewelleryTypeController,
  metalMasterController,
  materialColorController,
  makingChargeMasterController,
  productStyleController,
  stoneMasterController,
  stoneShapeController,
  sizeMasterController,
  sizeWeightFactorController,
  occasionMasterController,
  returnPolicyController,
  karigarController,
} from "../controllers/masterController.js";

const router = Router();

router.use(requireAuth);
router.use(requireAdmin);

const crud = (basePath, ctrl) => {
  router.get(`${basePath}`, ctrl.getAll);
  router.get(`${basePath}/:id`, ctrl.getById);
  router.post(`${basePath}`, ctrl.create);
  router.put(`${basePath}/:id`, ctrl.update);
  router.delete(`${basePath}/:id`, ctrl.remove);
  router.patch(`${basePath}/:id/toggle-active`, ctrl.toggleActive);
};

crud("/jewellery-types", jewelleryTypeController);

router.get("/metals", metalMasterController.getAll);
router.get("/metals/:id", metalMasterController.getById);
router.get("/metals/:id/history", metalMasterController.getHistory);
router.post("/metals", metalMasterController.create);
router.put("/metals/:id", metalMasterController.update);
router.delete("/metals/:id", metalMasterController.remove);
router.patch("/metals/:id/toggle-active", metalMasterController.toggleActive);

crud("/material-colors", materialColorController);
crud("/making-charges", makingChargeMasterController);
crud("/product-styles", productStyleController);
crud("/stones", stoneMasterController);
crud("/stone-shapes", stoneShapeController);
crud("/sizes", sizeMasterController);
crud("/size-weight-factors", sizeWeightFactorController);
crud("/occasions", occasionMasterController);
crud("/return-policies", returnPolicyController);
crud("/karigars", karigarController);

// ============================================
// 🆕 STATS — count per master
// ============================================
router.get("/stats", async (req, res, next) => {
  try {
    const c = await masterTablesRepository.counts();
    // response keys are the admin URL names of each master
    const byUrl = {
      "jewellery-types": c.jewelleryType,
      metals: c.metalMaster,
      "material-colors": c.materialColor,
      "making-charges": c.makingChargeMaster,
      "product-styles": c.productStyle,
      stones: c.stoneMaster,
      "stone-shapes": c.stoneShape,
      sizes: c.sizeMaster,
      "size-weight-factors": c.sizeWeightFactor,
      occasions: c.occasionMaster,
      "return-policies": c.returnPolicy,
      karigars: c.karigar,
    };

    res.json({
      success: true,
      message: "Stats retrieved",
      data: Object.fromEntries(Object.entries(byUrl).map(([k, count]) => [k, { count, active: 0 }])),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
