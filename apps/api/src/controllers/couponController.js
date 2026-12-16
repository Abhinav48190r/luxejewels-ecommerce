import couponService from "../services/couponService.js";
import cartService from "../services/cartService.js";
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
      // Coupons apply to making charges only, so the discount is worked out on the user's cart.
      const { code } = req.body;
      if (!code || !String(code).trim()) return res.status(400).json({ success: false, message: "Coupon code is required" });
      const cart = await cartService.getCart(req.user.id, { couponCode: String(code) });
      sendSuccess(res, "Coupon is valid", {
        coupon: { code: cart.coupon.code, discountType: cart.coupon.type, discountValue: cart.coupon.value },
        discount: cart.coupon.discount,
        requested: cart.coupon.requested,
        note: cart.coupon.note || (cart.coupon.discount > 0 ? "Applied to making charges" : "This order has no making charges to discount"),
        totals: cart.totals,
      });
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
