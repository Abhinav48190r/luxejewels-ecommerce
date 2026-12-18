import Razorpay from "razorpay";
import crypto from "crypto";
import { paymentRepository as repo } from "../repositories/paymentRepository.ts";
import env from "../config/env.ts";

class PaymentService {
  constructor() {
    if (env.payment.key && env.payment.secret) {
      try {
        this.razorpay = new Razorpay({
          key_id: env.payment.key,
          key_secret: env.payment.secret,
        });
        this.isConfigured = true;
        console.log(`✅ Razorpay configured in ${String(env.payment.key).startsWith("rzp_test_") ? "TEST" : "LIVE"} mode`);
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
      const order = await repo.order(orderId);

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

      await repo.open(order.id, order.total, razorpayOrderId);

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
      // Razorpay rejects with { error: { description } } — give the customer a clear reason
      const desc = error?.error?.description;
      if (desc) {
        const e = new Error(/maximum amount/i.test(desc)
          ? "This order is above the online payment limit. Please contact us to complete it, or split it into smaller orders."
          : `Payment could not be started: ${desc}`);
        e.statusCode = 400;
        throw e;
      }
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
      if (env.isProduction) {
        return {
          success: false,
          message: "Payments are not configured on this server",
        };
      }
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

    const expectedBuf = Buffer.from(expectedSignature, "utf8");
    const givenBuf = Buffer.from(String(razorpay_signature || ""), "utf8");
    if (
      expectedBuf.length !== givenBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, givenBuf)
    ) {
      return { success: false, message: "Invalid payment signature" };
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
      const r = await repo.markPaid(orderId, {
        status: "PAID",
        transactionId: razorpayPaymentId,
        razorpayPaymentId,
        razorpayOrderId,
        razorpaySignature: razorpaySignature || "simulated",
        paymentDetails: { razorpayOrderId, razorpayPaymentId, paidAt: new Date().toISOString() },
      });
      return r.alreadyProcessed
        ? { success: true, alreadyProcessed: true, order: r.order }
        : { success: true, payment: r.payment, order: r.order };
    } catch (error) {
      console.error("Payment verification error:", error);
      throw error;
    }
  }

  async refundPayment(orderId, amount = null) {
    try {
      const order = await repo.order(orderId);
      if (!order) throw new Error("Order not found");

      // money goes back only for an order that was cancelled first (its stock is back then too);
      // returns of delivered orders come with M5
      if (order.status !== "CANCELLED") {
        const e = new Error("Cancel the order first — a refund is sent for a cancelled order");
        e.statusCode = 400;
        throw e;
      }
      const payment = await repo.forOrder(orderId);
      if (!payment || payment.status !== "PAID") {
        throw new Error("Payment not found or not paid");
      }

      // the whole amount only, until partial refunds are tracked per refund
      const total = parseFloat(order.total);
      if (amount != null && amount !== "" && Math.abs(Number(amount) - total) > 0.005) {
        const e = new Error(`Only a full refund of ₹${total.toLocaleString("en-IN")} can be sent for now`);
        e.statusCode = 400;
        throw e;
      }
      const refundAmount = total;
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
        // never pretend to refund real money in production
        if (env.isProduction) {
          const e = new Error("Payments are not configured, so the refund can't be sent. Refund the customer manually.");
          e.statusCode = 400;
          throw e;
        }
        refund = { id: `refund_sim_${Date.now()}`, amount: refundAmountPaise };
      }

      // payment, order and history are written together
      const { payment: updatedPayment, order: updatedOrder } = await repo.markRefunded(orderId, refund.id, `Refund of ₹${refundAmount} processed`);

      return {
        success: true,
        refund,
        payment: updatedPayment,
        order: updatedOrder,
      };
    } catch (error) {
      console.error("Razorpay refund error:", error);
      // Razorpay errors → a reason the admin can act on (not "Internal server error")
      if (error?.statusCode && !error.message) {
        const desc = error?.error?.description;
        const e = new Error(
          error.statusCode === 404
            ? "Razorpay could not find this payment, so no refund was sent. Check the payment in the Razorpay dashboard."
            : `Razorpay refused the refund${desc ? `: ${desc}` : ""}.`,
        );
        e.statusCode = 400;
        throw e;
      }
      throw error;
    }
  }

  async getPaymentStatus(orderId) {
    const payment = await repo.forOrder(orderId);
    if (!payment) throw new Error("Payment not found");
    return { success: true, payment };
  }
}

export default new PaymentService();
