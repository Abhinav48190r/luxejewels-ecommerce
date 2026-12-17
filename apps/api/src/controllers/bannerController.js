import bannerService from "../services/bannerService.js";
import { sendSuccess, sendError } from "../utils/response.js";

class BannerController {
  // ============================================
  // PUBLIC — get active banners (optionally by position)
  // ============================================
  async getBanners(req, res, next) {
    try {
      const { position } = req.query;
      const banners = await bannerService.getBanners(position || null);
      sendSuccess(res, "Banners retrieved", banners);
    } catch (error) {
      next(error);
    }
  }

  // ============================================
  // ADMIN — get all banners (including inactive)
  // ============================================
  async getAllBanners(req, res, next) {
    try {
      const banners = await bannerService.getAllBanners();
      sendSuccess(res, "Banners retrieved", banners);
    } catch (error) {
      next(error);
    }
  }

  // ============================================
  // ADMIN — get banner by ID
  // ============================================
  async getBannerById(req, res, next) {
    try {
      const banner = await bannerService.getBannerById(req.params.id);
      sendSuccess(res, "Banner retrieved", banner);
    } catch (error) {
      next(error);
    }
  }

  // ============================================
  // ADMIN — create banner
  // ============================================
  async createBanner(req, res, next) {
    try {
      const {
        title,
        subtitle,
        description,
        image,
        publicId,
        link,
        buttonText,
        position,
        sortOrder,
        isActive,
      } = req.body;

      if (!image) {
        return sendError(res, "Banner image is required", [], 400);
      }

      const banner = await bannerService.createBanner({
        title: title || null,
        subtitle: subtitle || null,
        description: description || null,
        image,
        publicId: publicId || null,
        link: link || null,
        buttonText: buttonText || null,
        position: position || "HERO",
        sortOrder: parseInt(sortOrder) || 0,
        isActive: isActive !== false,
      });

      sendSuccess(res, "Banner created", banner, null, 201);
    } catch (error) {
      next(error);
    }
  }

  // ============================================
  // ADMIN — update banner
  // ============================================
  async updateBanner(req, res, next) {
    try {
      const banner = await bannerService.updateBanner(req.params.id, req.body);
      sendSuccess(res, "Banner updated", banner);
    } catch (error) {
      next(error);
    }
  }

  // ============================================
  // ADMIN — delete banner
  // ============================================
  async deleteBanner(req, res, next) {
    try {
      const result = await bannerService.deleteBanner(req.params.id);
      sendSuccess(res, "Banner deleted", result);
    } catch (error) {
      next(error);
    }
  }
}

export default new BannerController();
