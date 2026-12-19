import { z } from "zod";

export const createOrderSchema = z.object({
  body: z.object({
    shippingAddressId: z.string().min(1, "Shipping address is required"),
    billingAddressId: z.string().optional().nullable(),
    couponCode: z.string().optional().nullable(),
    paymentMethod: z
      .enum(["RAZORPAY", "CARD", "UPI", "NET_BANKING", "WALLET", "COD"])
      .optional()
      .default("RAZORPAY"),
    notes: z.string().optional().nullable(),
    gift: z
      .object({
        wrap: z.boolean().optional(),
        message: z.string().trim().max(250, "Gift message can be up to 250 characters").optional().nullable(),
        hidePrices: z.boolean().optional(),
      })
      .optional()
      .nullable(),
    // only for orders above ₹2,00,000; checked in the order service (shape here, rules in @luxe/shared/pan)
    pan: z
      .object({ number: z.string().max(20).optional(), name: z.string().max(100).optional(), form60: z.boolean().optional() })
      .optional()
      .nullable(),
  }),
});

export const updateOrderStatusSchema = z.object({
  body: z.object({
    status: z
      .enum([
        "PENDING",
        "CONFIRMED",
        "PROCESSING",
        "PACKED",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
        "REFUNDED",
      ])
      .optional(),
    paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
    trackingNumber: z.string().max(60).optional().nullable(),
    trackingCompany: z.string().max(60).optional().nullable(),
    estimatedDays: z.coerce.number().int().min(0).max(60).optional().nullable(),
  }),
  params: z.object({
    id: z.string().min(1),
  }),
});
