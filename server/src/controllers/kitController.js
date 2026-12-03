import kitService from "../services/kitService.js";
import { sendSuccess } from "../utils/response.js";

class KitController {
  // ============================================
  // PUBLIC
  // ============================================

  async getAllKits(req, res, next) {
    try {
      const result = await kitService.getAllKits(req.query);
      sendSuccess(res, "Kits retrieved successfully", result.kits, result.meta);
    } catch (error) {
      next(error);
    }
  }

  async getKitBySlug(req, res, next) {
    try {
      const kit = await kitService.getKitBySlug(req.params.slug);
      sendSuccess(res, "Kit retrieved successfully", kit);
    } catch (error) {
      next(error);
    }
  }

  async getFeaturedKits(req, res, next) {
    try {
      const limit = parseInt(req.query.limit) || 8;
      const kits = await kitService.getFeaturedKits(limit);
      sendSuccess(res, "Featured kits retrieved", kits);
    } catch (error) {
      next(error);
    }
  }

  async getNewArrivalKits(req, res, next) {
    try {
      const limit = parseInt(req.query.limit) || 8;
      const kits = await kitService.getNewArrivalKits(limit);
      sendSuccess(res, "New arrival kits retrieved", kits);
    } catch (error) {
      next(error);
    }
  }

  async getBestSellerKits(req, res, next) {
    try {
      const limit = parseInt(req.query.limit) || 8;
      const kits = await kitService.getBestSellerKits(limit);
      sendSuccess(res, "Best seller kits retrieved", kits);
    } catch (error) {
      next(error);
    }
  }

  // 🆕 CUSTOM BUILDER CONTROLLER
  async getKitById(req, res, next) {
    try {
      const kit = await kitService.getKitById(req.params.id);
      sendSuccess(res, "Kit retrieved successfully", kit);
    } catch (error) {
      next(error);
    }
  }

  async deleteKit(req, res, next) {
    try {
      const result = await kitService.deleteKit(req.params.id);
      sendSuccess(res, "Kit deleted successfully", result);
    } catch (error) {
      next(error);
    }
  }

  async hardDeleteKit(req, res, next) {
    try {
      const result = await kitService.hardDeleteKit(req.params.id);
      sendSuccess(res, "Kit permanently deleted", result);
    } catch (error) {
      next(error);
    }
  }

  async toggleKitActive(req, res, next) {
    try {
      const result = await kitService.toggleKitActive(req.params.id);
      sendSuccess(res, "Kit status toggled", result);
    } catch (error) {
      next(error);
    }
  }
}

export default new KitController();
