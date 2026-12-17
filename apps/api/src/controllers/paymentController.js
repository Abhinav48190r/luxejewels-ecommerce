import paymentService from "../services/paymentService.js";
import prisma from "../config/database.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { can } from "@luxe/shared/permissions";

class PaymentController {
  async createPayment(req, res, next) {
    try {
      const { orderId } = req.body;

      if (!orderId) {
        return sendError(res, "Order ID is required", [], 400);
      }

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { orderItems: true },
      });

      if (!order) {
        return sendError(res, "Order not found", [], 404);
      }

      if (order.userId !== req.user.id) {
        return sendError(res, "Unauthorized", [], 403);
      }

      if (order.paymentStatus === "PAID") {
        return sendError(res, "Order is already paid", [], 400);
      }

      if (order.status === "CANCELLED") {
        return sendError(res, "This order has been cancelled", [], 400);
      }

      const result = await paymentService.createPayment(orderId);
      sendSuccess(
        res,
        "Payment order created successfully",
        result.data,
        null,
        201,
      );
    } catch (error) {
      next(error);
    }
  }

  async verifyPayment(req, res, next) {
    try {
      const paymentData = req.body;
      const { orderId, razorpay_order_id } = paymentData;

      if (!orderId || !razorpay_order_id) {
        return sendError(res, "Order ID and Razorpay order ID are required", [], 400);
      }

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { payment: true },
      });

      if (!order) {
        return sendError(res, "Order not found", [], 404);
      }
      if (order.userId !== req.user.id) {
        return sendError(res, "Unauthorized", [], 403);
      }
      if (order.status === "CANCELLED") {
        return sendError(res, "Order has been cancelled", [], 400);
      }
      if (order.paymentStatus === "PAID") {
        // Idempotent: a repeated verify (e.g. double click) is harmless
        return sendSuccess(res, "Payment already verified", { success: true, order });
      }

      // The Razorpay order must be the one we created for THIS order
      if (
        !order.payment?.razorpayOrderId ||
        order.payment.razorpayOrderId !== razorpay_order_id
      ) {
        return sendError(res, "Payment does not belong to this order", [], 400);
      }

      const verified = paymentService.verifyPaymentSignature(paymentData);

      if (!verified.success) {
        return sendError(res, verified.message || "Payment verification failed", [], 400);
      }

      const result = await paymentService.markPaymentAsPaid(verified);
      sendSuccess(res, "Payment verified successfully", result);
    } catch (error) {
      next(error);
    }
  }

  async getPaymentStatus(req, res, next) {
    try {
      const { orderId } = req.params;
      const payment = await prisma.payment.findUnique({
        where: { orderId },
        include: { order: { select: { userId: true } } },
      });

      if (!payment) {
        return sendError(res, "Payment not found", [], 404);
      }

      if (payment.order.userId !== req.user.id && !(req.user.role === "ADMIN" && can(req.user.access, "orders", "read"))) {
        return sendError(res, "Unauthorized", [], 403);
      }

      const { order, ...paymentInfo } = payment;
      sendSuccess(res, "Payment status retrieved", paymentInfo);
    } catch (error) {
      next(error);
    }
  }

  async refundPayment(req, res, next) {
    try {
      const { orderId } = req.params;
      const { amount } = req.body;
      const result = await paymentService.refundPayment(orderId, amount);
      sendSuccess(res, "Payment refunded successfully", result);
    } catch (error) {
      next(error);
    }
  }
}

export default new PaymentController();
