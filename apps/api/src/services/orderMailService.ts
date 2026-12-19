// Mails a customer gets about an order: placed, shipped, delivered, cancelled, refunded. They go out
// after the change is saved and never hold it up or undo it (sendMail logs delivery problems).
import { orderRepository } from "../repositories/orderRepository.ts";
import { sendMail, layout, escapeHtml as esc } from "../utils/mailer.js";
import settingsService from "./settingsService.js";
import env from "../config/env.ts";
import { logger } from "../lib/logger.ts";

export type OrderMail = "placed" | "shipped" | "delivered" | "cancelled" | "refunded";

const inr = (v: unknown) => `₹${Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const day = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ");

async function send(kind: OrderMail, orderId: string, refundAmount?: number) {
  const order = await orderRepository.forMail(orderId);
  if (!order?.user?.email) return;
  const { store } = await settingsService.get();
  const no = order.orderNumber;
  const cod = order.paymentMethod === "COD";
  const courier = oneLine(`${order.trackingCompany || "our courier"}, tracking number ${order.trackingNumber || "to follow"}`);

  const copy: Record<OrderMail, { subject: string; title: string; lines: string[] }> = {
    placed: {
      subject: `Order ${no} confirmed`,
      title: "Thank you for your order",
      lines: [
        `We have received your order ${no}${cod ? `. Please keep ${inr(order.total)} ready to pay on delivery.` : ` and your payment of ${inr(order.total)}.`}`,
        ...(order.estimatedDelivery ? [`Expected delivery: by ${day(order.estimatedDelivery)}.`] : []),
      ],
    },
    shipped: {
      subject: `Order ${no} is on its way`,
      title: "Your order has shipped",
      lines: [
        `Your order ${no} was handed to ${courier}.`,
        ...(order.estimatedDelivery ? [`Expected delivery: by ${day(order.estimatedDelivery)}.`] : []),
        ...(cod && order.paymentStatus !== "PAID" ? [`Please keep ${inr(order.total)} ready to pay on delivery.`] : []),
      ],
    },
    delivered: {
      subject: `Order ${no} delivered`,
      title: "Your order has been delivered",
      lines: [`Your order ${no} has been delivered. We hope you love it.`, "Your tax invoice is on the order page. You can also review your pieces there."],
    },
    cancelled: {
      subject: `Order ${no} cancelled`,
      title: "Your order has been cancelled",
      lines: [
        `Your order ${no} has been cancelled.`,
        order.paymentStatus === "REFUND_PENDING" ? `Your payment of ${inr(order.total)} will be refunded to the original payment method. We will write again when it is sent.` : "You have not been charged.",
      ],
    },
    refunded: {
      subject: `Refund for order ${no}`,
      title: "Your refund has been sent",
      lines: [`We have refunded ${inr(refundAmount)} for order ${no} to your original payment method. Banks usually take 5 to 7 working days to show it.`],
    },
  };
  const { subject, title, lines } = copy[kind];

  const items = kind === "placed" || kind === "shipped" ? order.orderItems : [];
  const link = `${env.siteUrl}/account/orders/${order.id}`;
  const table = items.length
    ? `<table style="width:100%;border-collapse:collapse;font-size:14px;margin:0 0 16px">${items
        .map((i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #eee">${esc(i.productName)} × ${i.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right">${inr(i.total)}</td></tr>`)
        .join("")}<tr><td style="padding:8px 0;font-weight:700">Total, with GST and shipping</td><td style="padding:8px 0;text-align:right;font-weight:700">${inr(order.total)}</td></tr></table>`
    : "";
  const body = `<p style="margin:0 0 12px">Hello ${esc(order.user.name)},</p>${lines.map((l) => `<p style="margin:0 0 12px">${esc(l)}</p>`).join("")}${table}
<p style="margin:16px 0 0"><a href="${esc(link)}" style="color:#A16207;font-weight:600">View your order</a></p>`;
  await sendMail({
    to: order.user.email,
    subject,
    html: layout({ title, body, storeName: store.storeName }),
    text: [`Hello ${order.user.name},`, ...lines, ...items.map((i) => `${i.productName} × ${i.quantity}: ${inr(i.total)}`), link].join("\n\n"),
    kind: `order-${kind}`,
  });
}

/** Sends in the background; a failure is logged, never thrown. */
export function mailOrder(kind: OrderMail, orderId: string, refundAmount?: number): void {
  send(kind, orderId, refundAmount).catch((e) => logger.warn({ err: e, orderId, kind }, "order mail failed"));
}
