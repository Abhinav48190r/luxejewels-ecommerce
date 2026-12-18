// Online payments (Razorpay): attempts, payment capture, refunds and webhook bookkeeping.
// Every multi-step write is one transaction.
import { Prisma, type PaymentStatus } from "@prisma/client";
import prisma from "../config/database.js";
import { badRequest, conflict, notFound } from "../lib/errors.ts";

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/** Payment states that mean "money has been received" for an order. */
const RECEIVED: PaymentStatus[] = ["PAID", "REFUND_PENDING", "PARTIALLY_REFUNDED", "REFUNDED"];
/** States from which a refund can be sent (PAID only for cancelled orders from before refund tracking). */
const REFUNDABLE: PaymentStatus[] = ["REFUND_PENDING", "PARTIALLY_REFUNDED", "PAID"];

const money = (v: unknown) => Math.round(Number(v) * 100) / 100;

export type CaptureResult =
  | { kind: "paid"; orderId: string }
  | { kind: "already"; orderId: string }
  /** money arrived for an order that was cancelled meanwhile: it now waits for a refund */
  | { kind: "after-cancel"; orderId: string }
  /** a second payment for an order that was already paid: it should be sent back */
  | { kind: "duplicate"; orderId: string; paymentId: string; razorpayPaymentId: string; amount: number };

async function addHistory(tx: Tx, orderId: string, status: Prisma.OrderStatusHistoryUncheckedCreateInput["status"], note: string) {
  await tx.orderStatusHistory.create({ data: { orderId, status, note } });
}

export const paymentRepository = {
  order: (id: string) => prisma.order.findUnique({ where: { id } }),
  orderWithItems: (id: string) => prisma.order.findUnique({ where: { id }, include: { orderItems: true } }),
  orderWithPayment: (id: string) => prisma.order.findUnique({ where: { id }, include: { payment: true } }),

  forOrder: (orderId: string) => prisma.payment.findUnique({ where: { orderId } }),
  forOrderWithOwner: (orderId: string) => prisma.payment.findUnique({ where: { orderId }, include: { order: { select: { userId: true } } } }),
  /** The payment of an order with its attempts and refunds (admin order page). */
  detail: (orderId: string) =>
    prisma.payment.findUnique({
      where: { orderId },
      include: { attempts: { orderBy: { createdAt: "desc" } }, refunds: { orderBy: { createdAt: "desc" } } },
    }),

  /** Starts a payment attempt: the payment row is created on the first one, and each attempt is kept. */
  open: (orderId: string, amount: Prisma.Decimal | number, razorpayOrderId: string) =>
    prisma.$transaction(async (tx) => {
      const payment = await tx.payment.upsert({
        where: { orderId },
        update: { razorpayOrderId, amount, method: "RAZORPAY" },
        create: { orderId, amount, method: "RAZORPAY", status: "PENDING", razorpayOrderId },
      });
      await tx.paymentAttempt.create({ data: { paymentId: payment.id, razorpayOrderId, amount } });
      return payment;
    }),

  /** The attempt a Razorpay order id belongs to, with its payment and order. */
  attempt: (razorpayOrderId: string) =>
    prisma.paymentAttempt.findUnique({ where: { razorpayOrderId }, include: { payment: { include: { order: true } } } }),

  failAttempt: (razorpayOrderId: string, reason: string) =>
    prisma.paymentAttempt.updateMany({ where: { razorpayOrderId, status: "CREATED" }, data: { status: "FAILED", failureReason: reason.slice(0, 300) } }),

  /**
   * Records a captured payment for one attempt. The order flips to paid only if it is still unpaid
   * and not cancelled (checked in the same write), so a repeated verify or webhook does nothing.
   * A payment for a cancelled order, or a second payment for a paid one, is kept and reported.
   */
  capture: (razorpayOrderId: string, p: { razorpayPaymentId: string; razorpaySignature?: string | null; source: "verify" | "webhook" }) =>
    prisma.$transaction(async (tx): Promise<CaptureResult> => {
      const attempt = await tx.paymentAttempt.findUnique({ where: { razorpayOrderId }, include: { payment: true } });
      if (!attempt) throw notFound("Payment not found");
      const orderId = attempt.payment.orderId;
      if (attempt.status === "PAID") return { kind: "already", orderId };

      // a Razorpay order can fail once and then be paid; the earlier failure no longer applies
      await tx.paymentAttempt.update({ where: { id: attempt.id }, data: { status: "PAID", razorpayPaymentId: p.razorpayPaymentId, failureReason: null } });

      const flipped = await tx.order.updateMany({
        where: { id: orderId, paymentStatus: { notIn: RECEIVED }, status: { not: "CANCELLED" } },
        data: { paymentStatus: "PAID", status: "CONFIRMED" },
      });
      if (flipped.count === 1) {
        await tx.payment.update({
          where: { id: attempt.paymentId },
          data: {
            status: "PAID",
            amount: attempt.amount,
            transactionId: p.razorpayPaymentId,
            razorpayOrderId,
            razorpayPaymentId: p.razorpayPaymentId,
            razorpaySignature: p.razorpaySignature || (p.source === "webhook" ? "webhook" : "simulated"),
            paymentDetails: { razorpayOrderId, razorpayPaymentId: p.razorpayPaymentId, paidAt: new Date().toISOString(), via: p.source },
          },
        });
        await addHistory(tx, orderId, "CONFIRMED", p.source === "webhook" ? "Payment received via Razorpay (confirmed by webhook)" : "Payment received via Razorpay");
        return { kind: "paid", orderId };
      }

      const order = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
      if (!RECEIVED.includes(order.paymentStatus)) {
        // cancelled before the money arrived: keep it as this order's payment and wait for the refund
        await tx.payment.update({
          where: { id: attempt.paymentId },
          data: { status: "REFUND_PENDING", amount: attempt.amount, transactionId: p.razorpayPaymentId, razorpayOrderId, razorpayPaymentId: p.razorpayPaymentId },
        });
        await tx.order.update({ where: { id: orderId }, data: { paymentStatus: "REFUND_PENDING" } });
        await addHistory(tx, orderId, order.status, "Payment arrived after the order was cancelled — refund pending");
        return { kind: "after-cancel", orderId };
      }
      await addHistory(tx, orderId, order.status, `A second payment (${p.razorpayPaymentId}) was received for this order — it is being sent back`);
      return { kind: "duplicate", orderId, paymentId: attempt.paymentId, razorpayPaymentId: p.razorpayPaymentId, amount: money(attempt.amount) };
    }),

  /**
   * Reserves a refund before it is sent to the gateway. The payment row is locked, so two clicks
   * can't both refund the same money. `amount` null = everything still not refunded.
   */
  reserveRefund: (orderId: string, input: { amount: number | null; reason: string; staffId: string | null }) =>
    prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId } });
      if (!order) throw notFound("Order not found");
      if (order.status !== "CANCELLED" && order.status !== "REFUNDED") throw badRequest("Cancel the order first — a refund is sent for a cancelled order");
      const locked = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Payment" WHERE "orderId" = ${orderId} FOR UPDATE`;
      if (!locked.length) throw badRequest("This order has no online payment to refund");
      const payment = await tx.payment.findUniqueOrThrow({ where: { orderId }, include: { refunds: true } });
      if (!REFUNDABLE.includes(payment.status) || !payment.razorpayPaymentId) throw badRequest("There is no received payment waiting for a refund on this order");
      const committed = payment.refunds
        .filter((r) => r.status !== "FAILED" && r.razorpayPaymentId === payment.razorpayPaymentId)
        .reduce((a, r) => a + Number(r.amount), 0);
      const left = money(Number(payment.amount) - committed);
      if (left <= 0) throw conflict("This payment has already been refunded in full");
      const amount = input.amount == null ? left : money(input.amount);
      if (!(amount > 0)) throw badRequest("The refund amount must be more than ₹0");
      if (amount > left + 0.001) throw badRequest(`At most ₹${left.toLocaleString("en-IN")} is left to refund`);
      const refund = await tx.refund.create({
        data: { paymentId: payment.id, amount, reason: input.reason, razorpayPaymentId: payment.razorpayPaymentId, createdById: input.staffId },
      });
      return { refund, payment };
    }),

  /** A refund for a duplicate payment (not part of the order's own payment). */
  reserveDuplicateRefund: (paymentId: string, razorpayPaymentId: string, amount: number) =>
    prisma.refund.create({ data: { paymentId, amount, reason: "Duplicate payment", razorpayPaymentId } }),

  setGatewayRefundId: (refundId: string, razorpayRefundId: string) =>
    prisma.refund.update({ where: { id: refundId }, data: { razorpayRefundId } }),

  refundByGatewayId: (razorpayRefundId: string) => prisma.refund.findUnique({ where: { razorpayRefundId } }),
  paymentByGatewayPaymentId: (razorpayPaymentId: string) =>
    prisma.payment.findFirst({ where: { OR: [{ razorpayPaymentId }, { attempts: { some: { razorpayPaymentId } } }] } }),

  /** A refund made outside the store (Razorpay dashboard) that we hear about by webhook. */
  recordOutsideRefund: (paymentId: string, razorpayPaymentId: string, razorpayRefundId: string, amount: number) =>
    prisma.refund.create({ data: { paymentId, amount, reason: "Refunded in the Razorpay dashboard", razorpayPaymentId, razorpayRefundId } }),

  /**
   * Marks a refund processed (once) and updates the payment and order: fully refunded → REFUNDED,
   * otherwise PARTIALLY_REFUNDED. Refunds of a duplicate payment don't count toward the order's own.
   */
  refundProcessed: (refundId: string) =>
    prisma.$transaction(async (tx) => {
      const done = await tx.refund.updateMany({ where: { id: refundId, status: "PENDING" }, data: { status: "PROCESSED", processedAt: new Date() } });
      if (done.count === 0) return null;
      const refund = await tx.refund.findUniqueOrThrow({ where: { id: refundId }, include: { payment: true } });
      const payment = refund.payment;
      const amountText = `₹${Number(refund.amount).toLocaleString("en-IN")}`;
      if (refund.razorpayPaymentId && refund.razorpayPaymentId !== payment.razorpayPaymentId) {
        const order = await tx.order.findUniqueOrThrow({ where: { id: payment.orderId } });
        await addHistory(tx, payment.orderId, order.status, `Duplicate payment of ${amountText} refunded`);
        return refund;
      }
      const refunded = money(Number(payment.amountRefunded) + Number(refund.amount));
      const full = refunded >= money(Number(payment.amount)) - 0.001;
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          amountRefunded: refunded,
          status: full ? "REFUNDED" : "PARTIALLY_REFUNDED",
          refundId: refund.razorpayRefundId ?? payment.refundId,
          refundReason: refund.reason,
          refundedAt: new Date(),
        },
      });
      await tx.order.update({
        where: { id: payment.orderId },
        data: full ? { paymentStatus: "REFUNDED", status: "REFUNDED" } : { paymentStatus: "PARTIALLY_REFUNDED" },
      });
      await addHistory(tx, payment.orderId, full ? "REFUNDED" : "CANCELLED", full ? `Refund of ${amountText} processed — fully refunded` : `Refund of ${amountText} processed`);
      return refund;
    }),

  refundFailed: (refundId: string, reason: string) =>
    prisma.$transaction(async (tx) => {
      const done = await tx.refund.updateMany({ where: { id: refundId, status: "PENDING" }, data: { status: "FAILED", failureReason: reason.slice(0, 300) } });
      if (done.count === 0) return null;
      const refund = await tx.refund.findUniqueOrThrow({ where: { id: refundId }, include: { payment: true } });
      const order = await tx.order.findUniqueOrThrow({ where: { id: refund.payment.orderId } });
      await addHistory(tx, order.id, order.status, `Refund of ₹${Number(refund.amount).toLocaleString("en-IN")} failed: ${reason.slice(0, 200)}`);
      return refund;
    }),

  /** true the first time an event id is seen; false for a resent event. */
  firstTimeEvent: async (id: string, provider: string, event: string) => {
    try {
      await prisma.webhookEvent.create({ data: { id, provider, event } });
      return true;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return false;
      throw e;
    }
  },
};
