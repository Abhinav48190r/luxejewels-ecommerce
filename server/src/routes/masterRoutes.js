import prisma from "../config/database.js";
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
    const [
      jewelleryTypes,
      metals,
      materialColors,
      makingCharges,
      productStyles,
      stones,
      stoneShapes,
      sizes,
      sizeWeightFactors,
      occasions,
      returnPolicies,
      karigars,
    ] = await Promise.all([
      prisma.jewelleryType.count(),
      prisma.metalMaster.count(),
      prisma.materialColor.count(),
      prisma.makingChargeMaster.count(),
      prisma.productStyle.count(),
      prisma.stoneMaster.count(),
      prisma.stoneShape.count(),
      prisma.sizeMaster.count(),
      prisma.sizeWeightFactor.count(),
      prisma.occasionMaster.count(),
      prisma.returnPolicy.count(),
      prisma.karigar.count(),
    ]);

    res.json({
      success: true,
      message: "Stats retrieved",
      data: {
        "jewellery-types": { count: jewelleryTypes, active: 0 },
        metals: { count: metals, active: 0 },
        "material-colors": { count: materialColors, active: 0 },
        "making-charges": { count: makingCharges, active: 0 },
        "product-styles": { count: productStyles, active: 0 },
        stones: { count: stones, active: 0 },
        "stone-shapes": { count: stoneShapes, active: 0 },
        sizes: { count: sizes, active: 0 },
        "size-weight-factors": { count: sizeWeightFactors, active: 0 },
        occasions: { count: occasions, active: 0 },
        "return-policies": { count: returnPolicies, active: 0 },
        karigars: { count: karigars, active: 0 },
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
