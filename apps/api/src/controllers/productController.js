import productService from "../services/productService.js";
import prisma from "../config/database.js";
import { sendSuccess } from "../utils/response.js";

class ProductController {
  // ============================================
  // PUBLIC
  // ============================================
  async getFacets(req, res, next) {
    try {
      const data = await productService.getFacets();
      sendSuccess(res, "Filter options", data);
    } catch (error) {
      next(error);
    }
  }

  async getAllProducts(req, res, next) {
    try {
      const result = await productService.getAllProducts(req.query);
      sendSuccess(
        res,
        "Products retrieved successfully",
        result.products,
        result.meta,
      );
    } catch (error) {
      next(error);
    }
  }

  async getProductBySlug(req, res, next) {
    try {
      const product = await productService.getProductBySlug(req.params.slug);
      sendSuccess(res, "Product retrieved successfully", product);
    } catch (error) {
      next(error);
    }
  }

  async getFeaturedProducts(req, res, next) {
    try {
      const limit = parseInt(req.query.limit) || 8;
      const products = await productService.getFeaturedProducts(limit);
      sendSuccess(res, "Featured products retrieved", products);
    } catch (error) {
      next(error);
    }
  }

  async getNewArrivals(req, res, next) {
    try {
      const limit = parseInt(req.query.limit) || 8;
      const products = await productService.getNewArrivals(limit);
      sendSuccess(res, "New arrivals retrieved", products);
    } catch (error) {
      next(error);
    }
  }

  async getBestSellers(req, res, next) {
    try {
      const limit = parseInt(req.query.limit) || 8;
      const products = await productService.getBestSellers(limit);
      sendSuccess(res, "Best sellers retrieved", products);
    } catch (error) {
      next(error);
    }
  }

  // ============================================
  // 🆕 FORM METADATA — pull all masters in one call
  // ============================================
  async getFormMetadata(req, res, next) {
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
        occasions,
        returnPolicies,
        karigars,
      ] = await Promise.all([
        prisma.jewelleryType.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: { id: true, name: true, slug: true, icon: true },
        }),
        prisma.metalMaster.findMany({
          where: { isActive: true },
          orderBy: [{ metalType: "asc" }, { karat: "asc" }],
          select: {
            id: true,
            metalType: true,
            karat: true,
            purityFactor: true,
            ratePerGram: true,
            marginPerGram: true,
            isVisibleOnPDP: true,
          },
        }),
        prisma.materialColor.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: { id: true, name: true, hexCode: true },
        }),
        prisma.makingChargeMaster.findMany({
          where: { isActive: true },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            name: true,
            appliesTo: true,
            model: true,
            valuePerGram: true,
            minCharge: true,
            maxCharge: true,
          },
        }),
        prisma.productStyle.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: { id: true, name: true, slug: true, icon: true },
        }),
        prisma.stoneMaster.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            name: true,
            slug: true,
            category: true,
            defaultRatePerCarat: true,
            defaultClarity: true,
            defaultColorGrade: true,
            defaultShape: true,
            certification: true,
          },
        }),
        prisma.stoneShape.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: { id: true, name: true, slug: true, icon: true },
        }),
        prisma.sizeMaster.findMany({
          where: { isActive: true },
          orderBy: [{ type: "asc" }, { sortOrder: "asc" }],
          select: {
            id: true,
            type: true,
            value: true,
            displayValue: true,
            sortOrder: true,
          },
        }),
        prisma.occasionMaster.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: { id: true, name: true, slug: true, season: true },
        }),
        prisma.returnPolicy.findMany({
          where: { isActive: true },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            name: true,
            returnDays: true,
            refundType: true,
            isDefault: true,
          },
        }),
        prisma.karigar.findMany({
          where: { isActive: true },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            expertise: true,
            location: true,
            commissionPercent: true,
          },
        }),
      ]);

      // Group sizes by type
      const sizesByType = {};
      sizes.forEach((s) => {
        if (!sizesByType[s.type]) sizesByType[s.type] = [];
        sizesByType[s.type].push(s);
      });

      // Group metals by type
      const metalsByType = {};
      metals.forEach((m) => {
        if (!metalsByType[m.metalType]) metalsByType[m.metalType] = [];
        metalsByType[m.metalType].push(m);
      });

      sendSuccess(res, "Form metadata retrieved", {
        jewelleryTypes,
        metals,
        metalsByType,
        metalTypes: Object.keys(metalsByType),
        materialColors,
        makingCharges,
        productStyles,
        stones,
        stoneShapes,
        sizes,
        sizesByType,
        sizeTypes: Object.keys(sizesByType),
        occasions,
        returnPolicies,
        karigars,
      });
    } catch (error) {
      next(error);
    }
  }

  // ============================================
  // ADMIN
  // ============================================
  async getProductById(req, res, next) {
    try {
      const product = await productService.getProductById(req.params.id);
      sendSuccess(res, "Product retrieved successfully", product);
    } catch (error) {
      next(error);
    }
  }

  async deleteProduct(req, res, next) {
    try {
      const result = await productService.deleteProduct(req.params.id);
      sendSuccess(res, "Product deleted successfully", result);
    } catch (error) {
      next(error);
    }
  }

  async hardDeleteProduct(req, res, next) {
    try {
      const result = await productService.hardDeleteProduct(req.params.id);
      sendSuccess(res, "Product permanently deleted", result);
    } catch (error) {
      next(error);
    }
  }

  async toggleProductActive(req, res, next) {
    try {
      const result = await productService.toggleProductActive(req.params.id);
      sendSuccess(res, "Product status toggled", result);
    } catch (error) {
      next(error);
    }
  }
}

export default new ProductController();
