import Razorpay from "razorpay";
import crypto from "crypto";
import prisma from "../config/database.js";
import env from "../config/env.js";

class PaymentService {
  constructor() {
    if (env.payment.key && env.payment.secret) {
      try {
        this.razorpay = new Razorpay({
          key_id: env.payment.key,
          key_secret: env.payment.secret,
        });
        this.isConfigured = true;
        console.log("✅ Razorpay configured in live mode");
      } catch (error) {
        console.warn("⚠️  Razorpay init failed:", error.message);
        this.razorpay = null;
        this.isConfigured = false;
      }
    } else {
      this.razorpay = null;
      this.isConfigured = false;
      console.warn("⚠️  Razorpay not configured. Using simulated mode.");
    }
  }

  async createPayment(orderId) {
    try {
      const order = await prisma.order.findUnique({ where: { id: orderId } });

      if (!order) throw new Error("Order not found");
      if (order.paymentStatus === "PAID") throw new Error("Order already paid");

      const amount = Math.round(parseFloat(order.total) * 100);
      let razorpayOrderId;
      let isSimulated = false;

      if (this.isConfigured) {
        const razorpayOrder = await this.razorpay.orders.create({
          amount,
          currency: "INR",
          receipt: order.orderNumber,
          notes: { orderId: order.id, orderNumber: order.orderNumber },
        });
        razorpayOrderId = razorpayOrder.id;
      } else {
        razorpayOrderId = `order_sim_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        isSimulated = true;
      }

      await prisma.payment.upsert({
        where: { orderId: order.id },
        update: {
          razorpayOrderId,
          amount: order.total,
          method: "RAZORPAY",
          status: "PENDING",
        },
        create: {
          orderId: order.id,
          amount: order.total,
          method: "RAZORPAY",
          status: "PENDING",
          razorpayOrderId,
        },
      });

      return {
        success: true,
        data: {
          orderId: order.id,
          razorpayOrderId,
          amount,
          currency: "INR",
          key: env.payment.key || "rzp_test_placeholder",
          orderNumber: order.orderNumber,
          isSimulated,
        },
      };
    } catch (error) {
      console.error("Razorpay order creation error:", error);
      throw error;
    }
  }

  verifyPaymentSignature(paymentData) {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId,
    } = paymentData;

    if (!this.isConfigured) {
      return {
        success: true,
        razorpayPaymentId: razorpay_payment_id || `pay_sim_${Date.now()}`,
        razorpayOrderId: razorpay_order_id,
        razorpaySignature: razorpay_signature || "simulated",
        orderId,
        isSimulated: true,
      };
    }

    const expectedSignature = crypto
      .createHmac("sha256", env.payment.secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      throw new Error("Invalid payment signature");
    }

    return {
      success: true,
      razorpayPaymentId: razorpay_payment_id,
      razorpayOrderId: razorpay_order_id,
      razorpaySignature: razorpay_signature,
      orderId,
    };
  }

  async markPaymentAsPaid(paymentData) {
    const { orderId, razorpayPaymentId, razorpayOrderId, razorpaySignature } =
      paymentData;

    try {
      const payment = await prisma.payment.update({
        where: { orderId },
        data: {
          status: "PAID",
          transactionId: razorpayPaymentId,
          razorpayPaymentId,
          razorpayOrderId,
          razorpaySignature: razorpaySignature || "simulated",
          paymentDetails: {
            razorpayOrderId,
            razorpayPaymentId,
            paidAt: new Date().toISOString(),
          },
        },
      });

      const order = await prisma.order.update({
        where: { id: orderId },
        data: { paymentStatus: "PAID", status: "CONFIRMED" },
      });

      await prisma.orderStatusHistory.create({
        data: {
          orderId,
          status: "CONFIRMED",
          note: "Payment received via Razorpay",
        },
      });

      return { success: true, payment, order };
    } catch (error) {
      console.error("Payment verification error:", error);
      throw error;
    }
  }

  async refundPayment(orderId, amount = null) {
    try {
      const order = await prisma.order.findUnique({ where: { id: orderId } });
      if (!order) throw new Error("Order not found");

      const payment = await prisma.payment.findUnique({ where: { orderId } });
      if (!payment || payment.status !== "PAID") {
        throw new Error("Payment not found or not paid");
      }

      const refundAmount = amount || parseFloat(order.total);
      const refundAmountPaise = Math.round(refundAmount * 100);

      let refund;
      if (this.isConfigured && payment.razorpayPaymentId) {
        refund = await this.razorpay.payments.refund(
          payment.razorpayPaymentId,
          {
            amount: refundAmountPaise,
            notes: { reason: "Refund requested" },
          },
        );
      } else {
        refund = { id: `refund_sim_${Date.now()}`, amount: refundAmountPaise };
      }

      const updatedPayment = await prisma.payment.update({
        where: { orderId },
        data: {
          status: "REFUNDED",
          refundId: refund.id,
          refundReason: "Customer requested",
          refundedAt: new Date(),
        },
      });

      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: { paymentStatus: "REFUNDED", status: "REFUNDED" },
      });

      await prisma.orderStatusHistory.create({
        data: {
          orderId,
          status: "REFUNDED",
          note: `Refund of ₹${refundAmount} processed`,
        },
      });

      return {
        success: true,
        refund,
        payment: updatedPayment,
        order: updatedOrder,
      };
    } catch (error) {
      console.error("Razorpay refund error:", error);
      throw error;
    }
  }

  async getPaymentStatus(orderId) {
    const payment = await prisma.payment.findUnique({ where: { orderId } });
    if (!payment) throw new Error("Payment not found");
    return { success: true, payment };
  }
}

export default new PaymentService();
