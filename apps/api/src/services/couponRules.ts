// Whether a coupon can be used, in one place for the bag, the coupon check and the chat assistant.
// Each refusal has a reason code the storefront can act on (e.g. COUPON_MIN_ORDER → "add ₹X more").
import { AppError, type ErrorCode } from "../lib/errors.ts";

export interface CouponLike {
  code: string;
  isActive: boolean;
  startDate: Date;
  expiryDate: Date;
  usageLimit: number;
  usedCount: number;
  perUserLimit?: number | null;
  minimumOrderAmount?: unknown;
}

export interface CouponProblem {
  reason: ErrorCode;
  message: string;
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Why this coupon can't be used now, or null when it can. */
export function couponProblem(
  c: CouponLike | null,
  { orderAmount, userUses = 0, now = new Date() }: { orderAmount: number; userUses?: number; now?: Date },
): CouponProblem | null {
  if (!c || !c.isActive) return { reason: "COUPON_INVALID", message: "This coupon code isn't valid" };
  if (now < c.startDate) return { reason: "COUPON_NOT_STARTED", message: `This coupon starts on ${c.startDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` };
  if (now > c.expiryDate) return { reason: "COUPON_EXPIRED", message: "This coupon has expired" };
  if (c.usedCount >= c.usageLimit) return { reason: "COUPON_USED_UP", message: "This coupon has been fully used" };
  if (c.perUserLimit != null && userUses >= c.perUserLimit) {
    return { reason: "COUPON_PER_USER", message: c.perUserLimit === 1 ? "You have already used this coupon" : `You can use this coupon on ${c.perUserLimit} orders` };
  }
  const min = Number(c.minimumOrderAmount) || 0;
  if (min > 0 && orderAmount < min) return { reason: "COUPON_MIN_ORDER", message: `This coupon needs an order of ${inr(min)} or more — add ${inr(Math.ceil(min - orderAmount))}` };
  return null;
}

export const couponError = (p: CouponProblem) => new AppError(400, p.message, { code: p.reason });
