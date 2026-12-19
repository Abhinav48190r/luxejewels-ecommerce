import paymentService from "../services/paymentService.js";
import { paymentRepository } from "../repositories/paymentRepository.ts";
import { sendSuccess, sendError } from "../utils/response.js";
import { can } from "@luxe/shared/permissions";

class PaymentController {
  async createPayment(req, res, next) {
    try {
      const { orderId } = req.body;
      if (!orderId) return sendError(res, "Order ID is required", [], 400);

      const order = await paymentRepository.order(orderId);
      // someone else's order looks the same as a missing one
      if (!order || order.userId !== req.user.id) return sendError(res, "Order not found", [], 404);
      if (order.status === "CANCELLED") return sendError(res, "This order has been cancelled", [], 400);

      const result = await paymentService.createPayment(orderId);
      sendSuccess(res, "Payment order created successfully", result.data, null, 201);
    } catch (error) {
      next(error);
    }
  }

  async verifyPayment(req, res, next) {
    try {
      const paymentData = req.body;
      const { orderId, razorpay_order_id } = paymentData;
      if (!orderId || !razorpay_order_id) return sendError(res, "Order ID and Razorpay order ID are required", [], 400);

      const order = await paymentRepository.order(orderId);
      if (!order || order.userId !== req.user.id) return sendError(res, "Order not found", [], 404);

      // the Razorpay order must be one we created for THIS order (any attempt, not only the latest)
      const attempt = await paymentRepository.attempt(String(razorpay_order_id));
      if (!attempt || attempt.payment.orderId !== orderId) return sendError(res, "Payment does not belong to this order", [], 400);

      const verified = paymentService.verifyPaymentSignature(paymentData);
      if (!verified.success) return sendError(res, verified.message || "Payment verification failed", [], 400);

      const result = await paymentService.markPaymentAsPaid(verified);
      if (result.outcome === "after-cancel" || result.order?.status === "CANCELLED") {
        return sendError(res, "This order was cancelled before the payment arrived. The money will be refunded to you.", [], 409);
      }
      if (result.outcome === "duplicate") {
        return sendSuccess(res, "This order was already paid — the second payment is being refunded", result);
      }
      sendSuccess(res, result.alreadyProcessed ? "Payment already verified" : "Payment verified successfully", result);
    } catch (error) {
      next(error);
    }
  }

  async getPaymentStatus(req, res, next) {
    try {
      const { orderId } = req.params;
      const payment = await paymentRepository.forOrderWithOwner(orderId);
      const staff = req.user.role === "ADMIN" && can(req.user.access, "orders", "read");
      if (!payment || (payment.order.userId !== req.user.id && !staff)) return sendError(res, "Payment not found", [], 404);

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
      const result = await paymentService.refundPayment(orderId, amount, req.user?.id ?? null);
      sendSuccess(res, "Payment refunded successfully", result);
    } catch (error) {
      next(error);
    }
  }
}

export default new PaymentController();
