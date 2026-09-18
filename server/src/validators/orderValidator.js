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
  }),
  params: z.object({
    id: z.string().min(1),
  }),
});
