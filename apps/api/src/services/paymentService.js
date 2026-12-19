import Razorpay from "razorpay";
import crypto from "crypto";
import { paymentRepository as repo } from "../repositories/paymentRepository.ts";
import env from "../config/env.ts";
import { mailOrder } from "./orderMailService.ts";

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
      if (["PAID", "REFUND_PENDING", "PARTIALLY_REFUNDED", "REFUNDED"].includes(order.paymentStatus)) {
        const e = new Error("This order is already paid");
        e.statusCode = 400;
        throw e;
      }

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

  /** Records a verified payment (from the checkout page). Same path as the webhook. */
  async markPaymentAsPaid(paymentData) {
    const { razorpayPaymentId, razorpayOrderId, razorpaySignature } = paymentData;
    const result = await repo.capture(razorpayOrderId, { razorpayPaymentId, razorpaySignature, source: "verify" });
    await this.afterCapture(result);
    const order = await repo.order(result.orderId);
    return { success: true, alreadyProcessed: result.kind === "already", outcome: result.kind, order };
  }

  // a second payment for a paid order goes straight back to the customer
  async afterCapture(result) {
    if (result.kind === "paid") mailOrder("placed", result.orderId);
    if (result.kind !== "duplicate") return;
    const refund = await repo.reserveDuplicateRefund(result.paymentId, result.razorpayPaymentId, result.amount);
    await this.sendToGateway(refund).catch((e) => console.error("Duplicate payment refund failed:", e.message));
  }

  // marks a refund processed and tells the customer, once (null: it was already processed)
  async finishRefund(refundId) {
    const refund = await repo.refundProcessed(refundId);
    if (refund) mailOrder("refunded", refund.payment.orderId, Number(refund.amount));
    return refund;
  }

  /**
   * Sends a reserved refund to Razorpay. Razorpay usually answers "processed" at once; otherwise the
   * refund.processed webhook finishes it. Without Razorpay keys (development) it is processed here.
   */
  async sendToGateway(refund) {
    if (!this.isConfigured) {
      if (env.isProduction) {
        await repo.refundFailed(refund.id, "Payments are not configured on this server");
        const e = new Error("Payments are not configured, so the refund can't be sent. Refund the customer manually.");
        e.statusCode = 400;
        throw e;
      }
      await repo.setGatewayRefundId(refund.id, `rfnd_sim_${refund.id}`);
      return this.finishRefund(refund.id);
    }
    let r;
    try {
      r = await this.razorpay.payments.refund(refund.razorpayPaymentId, {
        amount: Math.round(Number(refund.amount) * 100),
        notes: { reason: refund.reason, refundId: refund.id },
      });
    } catch (error) {
      const desc = error?.error?.description || error?.message || "Razorpay refused the refund";
      await repo.refundFailed(refund.id, desc);
      const e = new Error(
        error?.statusCode === 404
          ? "Razorpay could not find this payment, so no refund was sent. Check the payment in the Razorpay dashboard."
          : `Razorpay refused the refund: ${desc}`,
      );
      e.statusCode = 400;
      throw e;
    }
    await repo.setGatewayRefundId(refund.id, r.id);
    if (r.status === "processed") return this.finishRefund(refund.id);
    return refund;
  }

  /**
   * Admin approves a refund for a cancelled, paid order. `amount` empty = everything not yet refunded;
   * a smaller amount is a partial refund. Two clicks can't refund the same money twice.
   */
  async refundPayment(orderId, amount = null, staffId = null) {
    const value = amount === null || amount === undefined || amount === "" ? null : Number(amount);
    if (value !== null && !Number.isFinite(value)) {
      const e = new Error("The refund amount must be a number");
      e.statusCode = 400;
      throw e;
    }
    const { refund } = await repo.reserveRefund(orderId, { amount: value, reason: "Order cancelled", staffId });
    await this.sendToGateway(refund);
    const detail = await repo.detail(orderId);
    const order = await repo.order(orderId);
    return { success: true, refund: detail?.refunds.find((x) => x.id === refund.id) ?? refund, payment: detail, order };
  }

  /** A payment's attempts and refunds, for the admin order page. */
  async paymentDetail(orderId) {
    return repo.detail(orderId);
  }

  /**
   * Razorpay webhook. The signature is an HMAC of the raw body with the webhook secret; each event id
   * is handled once. Unknown events are acknowledged and ignored.
   */
  async handleWebhook({ rawBody, signature, eventId }) {
    if (!env.payment.webhookSecret) {
      const e = new Error("Webhooks are not configured");
      e.statusCode = 503;
      throw e;
    }
    const expected = crypto.createHmac("sha256", env.payment.webhookSecret).update(rawBody || Buffer.alloc(0)).digest("hex");
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(String(signature || ""), "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      const e = new Error("Invalid webhook signature");
      e.statusCode = 400;
      throw e;
    }
    let body;
    try { body = JSON.parse(rawBody.toString("utf8")); } catch {
      const e = new Error("Invalid webhook body");
      e.statusCode = 400;
      throw e;
    }
    const event = String(body?.event || "");
    const id = String(eventId || `${event}:${body?.payload?.payment?.entity?.id || body?.payload?.refund?.entity?.id || ""}:${body?.created_at || ""}`);
    if (!(await repo.firstTimeEvent(id, "razorpay", event))) return { handled: false, duplicate: true };

    const pay = body?.payload?.payment?.entity;
    const rf = body?.payload?.refund?.entity;
    if (event === "payment.captured" && pay?.order_id && pay?.id) {
      const attempt = await repo.attempt(pay.order_id);
      if (!attempt) return { handled: false, reason: "unknown order" };
      const result = await repo.capture(pay.order_id, { razorpayPaymentId: pay.id, source: "webhook" });
      await this.afterCapture(result);
      return { handled: true, outcome: result.kind };
    }
    if (event === "payment.failed" && pay?.order_id) {
      await repo.failAttempt(pay.order_id, pay.error_description || pay.error_reason || "Payment failed");
      return { handled: true };
    }
    if ((event === "refund.processed" || event === "refund.failed") && rf?.id) {
      let refund = await repo.refundByGatewayId(rf.id);
      if (!refund && event === "refund.processed" && rf.payment_id) {
        // made in the Razorpay dashboard: record it so the order shows the truth
        const payment = await repo.paymentByGatewayPaymentId(rf.payment_id);
        if (!payment) return { handled: false, reason: "unknown payment" };
        refund = await repo.recordOutsideRefund(payment.id, rf.payment_id, rf.id, Math.round(Number(rf.amount)) / 100);
      }
      if (!refund) return { handled: false, reason: "unknown refund" };
      if (event === "refund.processed") await this.finishRefund(refund.id);
      else await repo.refundFailed(refund.id, rf.error_description || "Refund failed at the bank");
      return { handled: true };
    }
    return { handled: false, reason: "ignored event" };
  }

  async getPaymentStatus(orderId) {
    const payment = await repo.forOrder(orderId);
    if (!payment) throw new Error("Payment not found");
    return { success: true, payment };
  }
}

export default new PaymentService();
