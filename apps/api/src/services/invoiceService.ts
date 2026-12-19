// What the invoice / gift slip page shows. Until the order is packed there is no tax invoice, only an
// order summary without a number.
import { buildInvoice, type InvoiceDoc } from "@luxe/shared/invoice";
import { INVOICE_AT } from "@luxe/shared/orderRules";
import { invoiceRepository as repo } from "../repositories/invoiceRepository.ts";
import { orderRepository } from "../repositories/orderRepository.ts";
import { notFound } from "../lib/errors.ts";
import settingsService from "./settingsService.js";

const invoiceService = {
  /** `userId` set: only that customer's own order; anyone else's looks missing. */
  async forOrder(orderId: string, userId: string | null = null) {
    const order = await orderRepository.findWithItems(orderId);
    if (!order || (userId && order.userId !== userId)) throw notFound("Order not found");
    const { store } = await settingsService.get();
    let invoice = await repo.ofOrder(orderId);
    if (!invoice && (INVOICE_AT as readonly string[]).includes(order.status)) invoice = await repo.issueFor(orderId, store);
    return {
      invoice: invoice ? { number: invoice.number, issuedAt: invoice.issuedAt, cancelledAt: invoice.cancelledAt } : null,
      document: invoice ? (invoice.document as unknown as InvoiceDoc) : buildInvoice(order, store),
      order: { id: order.id, status: order.status, paymentStatus: order.paymentStatus },
      gift: { isGift: order.isGift, message: order.giftMessage, hidePrices: order.giftHidePrices },
    };
  },
};

export default invoiceService;
