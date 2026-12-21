// /api/admin/products and /api/admin/kits (lists, the 6-step editor save, quick flags)
import { Router } from "express";
import productController from "../../controllers/productController.js";
import kitController from "../../controllers/kitController.js";
import { saveSpecProduct } from "../../pricing/productSpecService.js";
import { getEngine } from "../../pricing/masterStore.js";
import { productRepository } from "../../repositories/productRepository.ts";
import { invalidateProductsAfter } from "../../middleware/invalidateCache.js";
import { badRequest, notFound } from "../../lib/errors.ts";

const router = Router();
const h = (fn) => (req, res, next) => fn(req, res).catch(next);

router.get("/products", productController.getAllProducts);
router.get("/kits", kitController.getAllKits); // admin list: may include inactive sets

// 6-step product form (pricing engine spec)
const specSave = (getId) => h(async (req, res) => {
  const out = await saveSpecProduct(getId(req), req.body || {}, req.user?.id || null);
  res.status(getId(req) ? 200 : 201).json({
    success: true,
    message: out.warnings.length ? out.warnings[0] : "Product saved",
    data: out.product,
    meta: { warnings: out.warnings, errors: out.errors },
  });
});
router.post("/products/spec", specSave(() => null));
router.put("/products/:id/spec", specSave((req) => req.params.id));

router.get("/products/:id", productController.getProductById);

// Quick flag changes from the products list (pricing/content edits go through /products/:id/spec)
const FLAGS = ["isActive", "isFeatured", "isBestSeller", "isNewArrival"];
router.put("/products/:id", invalidateProductsAfter, h(async (req, res) => {
  const data = {};
  for (const k of FLAGS) if (typeof req.body?.[k] === "boolean") data[k] = req.body[k];
  if (!Object.keys(data).length) {
    throw badRequest("Only isActive, isFeatured, isBestSeller and isNewArrival can be changed here. Use the product editor for everything else.");
  }
  const p = await productRepository.findSpec(req.params.id);
  if (!p) throw notFound("Product not found");
  if (data.isActive && p.pricingSpec) {
    const errs = (await getEngine()).validateProduct(p.pricingSpec);
    if (errs.length) throw badRequest(`Can't publish yet: ${errs[0]}`);
  }
  res.json({ success: true, message: "Product updated", data: await productRepository.updateFlags(p.id, data) });
}));

router.delete("/products/:id", invalidateProductsAfter, productController.deleteProduct);

export default router;
