import prisma from "../config/database.js";

class CouponService {
  async getAllCoupons() {
    return await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });
  }

  // ============================================
  // NEW — Get publicly available coupons
  // ============================================
  async getAvailableCoupons() {
    const now = new Date();
    return await prisma.coupon.findMany({
      where: {
        isActive: true,
        startDate: { lte: now },
        expiryDate: { gte: now },
        usedCount: { lt: prisma.coupon.fields.usageLimit },
      },
      select: {
        id: true,
        code: true,
        discountType: true,
        discountValue: true,
        minimumOrderAmount: true,
        maximumDiscount: true,
        expiryDate: true,
      },
      orderBy: { discountValue: "desc" },
      take: 6,
    });
  }

  async getCouponByCode(code) {
    return await prisma.coupon.findUnique({
      where: { code: code.toUpperCase() },
    });
  }

  async validateCoupon(code, orderAmount) {
    const coupon = await prisma.coupon.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!coupon) throw new Error("Invalid coupon code");
    if (!coupon.isActive) throw new Error("Coupon is not active");

    const now = new Date();
    if (now < coupon.startDate) throw new Error("Coupon is not yet active");
    if (now > coupon.expiryDate) throw new Error("Coupon has expired");
    if (coupon.usedCount >= coupon.usageLimit)
      throw new Error("Coupon usage limit reached");

    if (coupon.minimumOrderAmount && orderAmount < coupon.minimumOrderAmount) {
      throw new Error(
        `Minimum order amount for this coupon is ₹${coupon.minimumOrderAmount}`,
      );
    }

    let discount = 0;
    if (coupon.discountType === "PERCENTAGE") {
      discount = (orderAmount * coupon.discountValue) / 100;
      if (coupon.maximumDiscount) {
        discount = Math.min(discount, coupon.maximumDiscount);
      }
    } else if (coupon.discountType === "FIXED") {
      discount = coupon.discountValue;
    }

    return {
      coupon,
      discount: parseFloat(discount.toFixed(2)),
    };
  }

  async createCoupon(couponData) {
    return await prisma.coupon.create({
      data: {
        ...couponData,
        code: couponData.code.toUpperCase(),
      },
    });
  }

  async updateCoupon(id, updateData) {
    const coupon = await prisma.coupon.findUnique({ where: { id } });
    if (!coupon) throw new Error("Coupon not found");

    return await prisma.coupon.update({
      where: { id },
      data: updateData,
    });
  }

  async deleteCoupon(id) {
    const coupon = await prisma.coupon.findUnique({ where: { id } });
    if (!coupon) throw new Error("Coupon not found");

    return await prisma.coupon.update({
      where: { id },
      data: { isActive: false },
    });
  }
}

export default new CouponService();
