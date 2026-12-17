// Online payments (Razorpay) and their link to orders.
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";

export const paymentRepository = {
  order: (id: string) => prisma.order.findUnique({ where: { id } }),
  orderWithItems: (id: string) => prisma.order.findUnique({ where: { id }, include: { orderItems: true } }),
  orderWithPayment: (id: string) => prisma.order.findUnique({ where: { id }, include: { payment: true } }),

  forOrder: (orderId: string) => prisma.payment.findUnique({ where: { orderId } }),
  forOrderWithOwner: (orderId: string) => prisma.payment.findUnique({ where: { orderId }, include: { order: { select: { userId: true } } } }),

  /** Starts (or restarts) the pending payment for an order. */
  open: (orderId: string, amount: Prisma.Decimal, razorpayOrderId: string) =>
    prisma.payment.upsert({
      where: { orderId },
      update: { razorpayOrderId, amount, method: "RAZORPAY", status: "PENDING" },
      create: { orderId, amount, method: "RAZORPAY", status: "PENDING", razorpayOrderId },
    }),

  /**
   * Marks the order paid and confirmed, records the payment and a history entry, in one
   * transaction. Only an order that is still unpaid and not cancelled flips, so a repeated or
   * concurrent verify does nothing (alreadyProcessed).
   */
  markPaid: (orderId: string, payment: Prisma.PaymentUpdateInput) =>
    prisma.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id: orderId, paymentStatus: { not: "PAID" }, status: { not: "CANCELLED" } },
        data: { paymentStatus: "PAID", status: "CONFIRMED" },
      });
      const order = await tx.order.findUnique({ where: { id: orderId } });
      if (updated.count === 0) return { alreadyProcessed: true as const, order, payment: null };
      const saved = await tx.payment.update({ where: { orderId }, data: payment });
      await tx.orderStatusHistory.create({ data: { orderId, status: "CONFIRMED", note: "Payment received via Razorpay" } });
      return { alreadyProcessed: false as const, order, payment: saved };
    }),

  /** Records a refund already sent to the gateway: payment, order and history, together. */
  markRefunded: (orderId: string, refundId: string, note: string) =>
    prisma.$transaction(async (tx) => {
      const payment = await tx.payment.update({
        where: { orderId },
        data: { status: "REFUNDED", refundId, refundReason: "Customer requested", refundedAt: new Date() },
      });
      const order = await tx.order.update({ where: { id: orderId }, data: { paymentStatus: "REFUNDED", status: "REFUNDED" } });
      await tx.orderStatusHistory.create({ data: { orderId, status: "REFUNDED", note } });
      return { payment, order };
    }),
};
