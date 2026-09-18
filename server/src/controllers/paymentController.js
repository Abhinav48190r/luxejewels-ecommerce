import paymentService from "../services/paymentService.js";
import prisma from "../config/database.js";
import { sendSuccess, sendError } from "../utils/response.js";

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

      if (!paymentData.orderId) {
        return sendError(res, "Order ID is required", [], 400);
      }

      const verified = paymentService.verifyPaymentSignature(paymentData);

      if (!verified.success) {
        return sendError(res, "Payment verification failed", [], 400);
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
      const payment = await prisma.payment.findUnique({ where: { orderId } });

      if (!payment) {
        return sendError(res, "Payment not found", [], 404);
      }

      sendSuccess(res, "Payment status retrieved", payment);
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
