// GST invoices: consecutive numbers per financial year, issued inside the caller's transaction so a
// rolled-back status change never leaves a gap.
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";
import { buildInvoice, financialYear, invoiceNumber, type InvoiceOrder } from "@luxe/shared/invoice";

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/** Issues the order's invoice if it has none yet. The counter row stays locked until the transaction ends. */
export async function issueInvoice(tx: Tx, order: InvoiceOrder & { id: string }, store: Record<string, unknown>) {
  const existing = await tx.invoice.findUnique({ where: { orderId: order.id } });
  if (existing) return existing;
  const issuedAt = new Date();
  const fy = financialYear(issuedAt);
  const [row] = await tx.$queryRaw<{ last: number }[]>`
    INSERT INTO "InvoiceCounter" ("fy", "last") VALUES (${fy}, 1)
    ON CONFLICT ("fy") DO UPDATE SET "last" = "InvoiceCounter"."last" + 1
    RETURNING "last"`;
  const seq = Number(row!.last);
  const document = buildInvoice(order, store) as unknown as Prisma.InputJsonObject;
  return tx.invoice.create({ data: { orderId: order.id, number: invoiceNumber(fy, seq), fy, seq, document, issuedAt } });
}

export const invoiceRepository = {
  ofOrder: (orderId: string) => prisma.invoice.findUnique({ where: { orderId } }),

  /** For orders shipped before invoices were stored: issues one, with the order row locked against a double issue. */
  issueFor: (orderId: string, store: Record<string, unknown>) =>
    prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${orderId} FOR UPDATE`;
      const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { orderItems: true } });
      return issueInvoice(tx, order, store);
    }),
};
