import couponService from "../services/couponService.js";
import { sendSuccess } from "../utils/response.js";

class CouponController {
  // ============================================
  // PUBLIC — Get available coupons for suggestions
  // ============================================
  async getAvailableCoupons(req, res, next) {
    try {
      const coupons = await couponService.getAvailableCoupons();
      sendSuccess(res, "Available coupons retrieved", coupons);
    } catch (error) {
      next(error);
    }
  }

  async validateCoupon(req, res, next) {
    try {
      const { code, orderAmount } = req.body;
      const result = await couponService.validateCoupon(code, orderAmount);
      sendSuccess(res, "Coupon is valid", result);
    } catch (error) {
      next(error);
    }
  }

  // ============================================
  // ADMIN
  // ============================================
  async getAllCoupons(req, res, next) {
    try {
      const coupons = await couponService.getAllCoupons();
      sendSuccess(res, "Coupons retrieved successfully", coupons);
    } catch (error) {
      next(error);
    }
  }

  async createCoupon(req, res, next) {
    try {
      const coupon = await couponService.createCoupon(req.body);
      sendSuccess(res, "Coupon created successfully", coupon, null, 201);
    } catch (error) {
      next(error);
    }
  }

  async updateCoupon(req, res, next) {
    try {
      const coupon = await couponService.updateCoupon(req.params.id, req.body);
      sendSuccess(res, "Coupon updated successfully", coupon);
    } catch (error) {
      next(error);
    }
  }

  async deleteCoupon(req, res, next) {
    try {
      const result = await couponService.deleteCoupon(req.params.id);
      sendSuccess(res, "Coupon deleted successfully", result);
    } catch (error) {
      next(error);
    }
  }
}

export default new CouponController();
