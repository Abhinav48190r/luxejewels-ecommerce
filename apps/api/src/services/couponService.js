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

  // Only the fields an admin may set, checked (usedCount etc. can't be sent in).
  cleanCoupon(input, existing = null) {
    const bad = (m) => { const e = new Error(m); e.statusCode = 400; throw e; };
    const has = (k) => input[k] !== undefined;
    const out = {};
    if (has("code")) {
      const code = String(input.code || "").trim().toUpperCase();
      if (!/^[A-Z0-9_-]{3,30}$/.test(code)) bad("Coupon code must be 3–30 letters, numbers, - or _");
      out.code = code;
    }
    if (has("discountType")) {
      if (!["PERCENTAGE", "FIXED"].includes(input.discountType)) bad("Discount type must be PERCENTAGE or FIXED");
      out.discountType = input.discountType;
    }
    if (has("discountValue")) {
      const v = Number(input.discountValue);
      if (!(v > 0)) bad("Discount value must be more than 0");
      out.discountValue = v;
    }
    const type = out.discountType || existing?.discountType;
    const value = out.discountValue ?? Number(existing?.discountValue);
    if (type === "PERCENTAGE" && value > 100) bad("A percentage discount cannot be more than 100%");
    for (const k of ["minimumOrderAmount", "maximumDiscount"]) {
      if (!has(k)) continue;
      if (input[k] === null || input[k] === "") { out[k] = null; continue; }
      const v = Number(input[k]);
      if (!(v >= 0)) bad(`${k === "minimumOrderAmount" ? "Minimum order" : "Maximum discount"} must be 0 or more`);
      out[k] = v;
    }
    for (const k of ["startDate", "expiryDate"]) {
      if (!has(k)) continue;
      const d = new Date(input[k]);
      if (Number.isNaN(d.getTime())) bad(`${k === "startDate" ? "Start" : "Expiry"} date is not a valid date`);
      out[k] = d;
    }
    const start = out.startDate || existing?.startDate, end = out.expiryDate || existing?.expiryDate;
    if (start && end && end < start) bad("The expiry date must be on or after the start date");
    if (has("usageLimit")) {
      const n = Number(input.usageLimit);
      if (!Number.isInteger(n) || n < 1) bad("Usage limit must be a whole number, 1 or more");
      out.usageLimit = n;
    }
    if (has("isActive")) out.isActive = !!input.isActive;
    return out;
  }

  async createCoupon(couponData) {
    const data = this.cleanCoupon(couponData);
    for (const k of ["code", "discountType", "discountValue", "startDate", "expiryDate"]) {
      if (data[k] === undefined) { const e = new Error(`${k} is required`); e.statusCode = 400; throw e; }
    }
    const dupe = await prisma.coupon.findUnique({ where: { code: data.code } });
    if (dupe) { const e = new Error(`A coupon called ${data.code} already exists`); e.statusCode = 409; throw e; }
    return await prisma.coupon.create({ data });
  }

  async updateCoupon(id, updateData) {
    const coupon = await prisma.coupon.findUnique({ where: { id } });
    if (!coupon) throw new Error("Coupon not found");
    const data = this.cleanCoupon(updateData, coupon);
    if (data.code && data.code !== coupon.code && (await prisma.coupon.findUnique({ where: { code: data.code } }))) {
      const e = new Error(`A coupon called ${data.code} already exists`); e.statusCode = 409; throw e;
    }

    return await prisma.coupon.update({
      where: { id },
      data,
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
