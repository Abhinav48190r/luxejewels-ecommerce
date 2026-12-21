// Orders: placing, reading, status changes and cancel. Every multi-step write runs in one transaction.
import { Prisma, type OrderStatus } from "@prisma/client";
import prisma from "../config/database.js";
import { MADE_TO_ORDER_STOCK } from "@luxe/shared/catalogue";
import { AppError, conflict } from "../lib/errors.ts";
import { issueInvoice } from "./invoiceRepository.ts";

// The transaction client of the extended client (see config/numberFields.ts).
type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

const FIRST_IMAGE = { take: 1, orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }], select: { url: true } };
const KIT_CARD = {
  select: { id: true, name: true, slug: true, kitType: true, images: { where: { isPrimary: true }, take: 1, select: { url: true } } },
};
const ORDER_DETAIL_ITEMS = { include: { product: { include: { images: true } }, kit: KIT_CARD } };
const CUSTOMER_CARD = { select: { id: true, name: true, email: true, phone: true } };
const HISTORY_NEWEST = { orderBy: { createdAt: "desc" as const } };

/** A line whose stock moves when the order is placed, cancelled or refunded. */
export interface StockLine {
  variantId: string | null;
  quantity: number;
  /** for the "no longer in stock" message */
  name?: string | null;
  /** days this piece takes to make when it isn't taken from ready stock */
  makeDays?: number;
}

export interface AdminOrderFilter {
  status?: string[];
  paymentStatus?: string[];
  paymentMethod?: string;
  search?: string;
}

// one value → equals, several → any of them
const oneOrMany = (list: string[]) => (list.length > 1 ? { in: list } : list[0]);

function adminWhere(f: AdminOrderFilter): Prisma.OrderWhereInput {
  const where: Record<string, unknown> = {};
  if (f.status?.length) where.status = oneOrMany(f.status);
  if (f.paymentStatus?.length) where.paymentStatus = oneOrMany(f.paymentStatus);
  if (f.paymentMethod) where.paymentMethod = f.paymentMethod;
  if (f.search) {
    const q = f.search;
    where.OR = [
      { orderNumber: { contains: q, mode: "insensitive" } },
      { trackingNumber: { contains: q, mode: "insensitive" } },
      { user: { phone: { contains: q } } },
      { user: { email: { contains: q, mode: "insensitive" } } },
      { user: { name: { contains: q, mode: "insensitive" } } },
    ];
  }
  return where as Prisma.OrderWhereInput;
}

/**
 * Takes the stock for an order. The check and the write are one statement per line, so two orders
 * can never both take the last piece. A line that ready stock can't cover is made to order when the
 * variant allows it: its stock stays as it is and only the sale is counted (same rule as stockState).
 * Every line is written to the StockMove ledger, which is what a cancel gives back.
 * Returns the longest making time among the lines that have to be made.
 */
async function takeStock(tx: Tx, orderId: string, lines: StockLine[]): Promise<number> {
  let makeDays = 0;
  for (const line of lines) {
    if (!line.variantId) continue;
    const q = line.quantity;
    const real = await tx.inventory.updateMany({
      where: { productVariantId: line.variantId, stockQuantity: { gte: q, lt: MADE_TO_ORDER_STOCK } },
      data: { stockQuantity: { decrement: q }, soldQuantity: { increment: q } },
    });
    let madeToOrder = false;
    if (real.count === 0) {
      const made = await tx.inventory.updateMany({
        where: { productVariantId: line.variantId, OR: [{ stockQuantity: { gte: MADE_TO_ORDER_STOCK } }, { productVariant: { madeToOrder: true } }] },
        data: { soldQuantity: { increment: q } },
      });
      if (made.count === 0) throw conflict(`${line.name || "A piece in your bag"} is no longer in stock in that quantity. Please update your bag.`, { code: "OUT_OF_STOCK" });
      madeToOrder = true;
      makeDays = Math.max(makeDays, line.makeDays || 0);
    }
    await tx.stockMove.create({ data: { variantId: line.variantId, orderId, quantity: -q, reason: "ORDER", madeToOrder } });
  }
  return makeDays;
}

/** Gives back exactly what the order took (from the ledger). Orders placed before the ledger use their items. */
async function giveBackStock(tx: Tx, orderId: string, itemsForOldOrders: StockLine[]) {
  const moves = await tx.stockMove.findMany({ where: { orderId, reason: "ORDER" } });
  const lines = moves.length
    ? moves.map((m) => ({ variantId: m.variantId, quantity: -m.quantity, madeToOrder: m.madeToOrder as boolean | null }))
    : itemsForOldOrders.filter((l) => l.variantId).map((l) => ({ variantId: l.variantId as string, quantity: l.quantity, madeToOrder: null as boolean | null }));
  for (const line of lines) {
    const q = line.quantity;
    let madeToOrder = line.madeToOrder;
    if (madeToOrder === null) {
      const inv = await tx.inventory.findUnique({ where: { productVariantId: line.variantId }, select: { stockQuantity: true } });
      if (!inv) continue;
      madeToOrder = inv.stockQuantity >= MADE_TO_ORDER_STOCK;
    }
    await tx.inventory.updateMany({
      where: { productVariantId: line.variantId },
      data: madeToOrder ? { soldQuantity: { decrement: q } } : { stockQuantity: { increment: q }, soldQuantity: { decrement: q } },
    });
    await tx.stockMove.create({ data: { variantId: line.variantId, orderId, quantity: q, reason: "CANCEL", madeToOrder } });
  }
}

export const orderRepository = {
  addressOf: (userId: string, id: string) => prisma.address.findFirst({ where: { id, userId } }),
  /** What staff may see of an order's PAN (never the encrypted value). */
  panOf: (orderId: string) => prisma.orderPan.findUnique({ where: { orderId }, select: { last4: true, name: true, form60: true } }),

  /**
   * Creates the order with its first history entry, takes the stock, counts the coupon use and empties
   * the bag. If any of it fails (a piece sold out, the coupon used up meanwhile) nothing is kept.
   */
  place: (input: {
    userId: string;
    data: Omit<Prisma.OrderUncheckedCreateInput, "userId">;
    stock: StockLine[];
    /** days shipping takes at most; making time is added for pieces that have to be made */
    shipDays: number;
    couponCode: string | null;
    couponPerUserLimit?: number | null;
    /** PAN / Form 60 for orders above ₹2,00,000 (already encrypted) */
    pan?: { encrypted?: string; last4?: string; name: string | null; form60: boolean } | null;
  }) =>
    prisma.$transaction(async (tx) => {
      const order = await tx.order.create({ data: { ...input.data, userId: input.userId }, include: { orderItems: true } });
      await tx.orderStatusHistory.create({ data: { orderId: order.id, status: "PENDING", note: "Order placed successfully" } });
      // the date is set once it is certain which pieces come from stock
      const makeDays = await takeStock(tx, order.id, input.stock);
      const estimatedDelivery = new Date(Date.now() + (input.shipDays + makeDays) * 86400000);
      await tx.order.update({ where: { id: order.id }, data: { estimatedDelivery } });
      if (input.pan) await tx.orderPan.create({ data: { orderId: order.id, ...input.pan } });
      if (input.couponCode) {
        // counted only while uses are left, in the same statement as the check
        const counted = await tx.$executeRaw`UPDATE "Coupon" SET "usedCount" = "usedCount" + 1 WHERE "code" = ${input.couponCode} AND "isActive" = true AND "usedCount" < "usageLimit"`;
        if (counted === 0) throw new AppError(400, "This coupon has just been fully used. Remove it to place the order.", { code: "COUPON_USED_UP" });
        if (input.couponPerUserLimit != null) {
          const uses = await tx.order.count({ where: { userId: input.userId, couponCode: input.couponCode, status: { notIn: ["CANCELLED", "REFUNDED"] } } });
          if (uses > input.couponPerUserLimit) throw new AppError(400, "You have already used this coupon", { code: "COUPON_PER_USER" });
        }
      }
      await tx.cartItem.deleteMany({ where: { userId: input.userId } });
      return { ...order, estimatedDelivery };
    }),

  pageForUser: (userId: string, skip: number, take: number) =>
    Promise.all([
      prisma.order.findMany({
        where: { userId },
        // first image of each piece, for the thumbnails in "My orders"
        include: {
          orderItems: {
            include: { product: { select: { slug: true, images: FIRST_IMAGE } }, kit: { select: { slug: true, images: FIRST_IMAGE } } },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.order.count({ where: { userId } }),
    ]),

  findForCustomer: (userId: string, id: string) =>
    prisma.order.findFirst({
      where: { id, userId },
      include: { orderItems: ORDER_DETAIL_ITEMS, statusHistory: HISTORY_NEWEST, payment: true },
    }),

  adminPage: (filter: AdminOrderFilter, skip: number, take: number) => {
    const where = adminWhere(filter);
    return Promise.all([
      prisma.order.findMany({
        where,
        include: { user: CUSTOMER_CARD, orderItems: true, statusHistory: { ...HISTORY_NEWEST, take: 1 }, payment: true },
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.order.count({ where }),
    ]);
  },

  findForAdmin: (id: string) =>
    prisma.order.findUnique({
      where: { id },
      include: {
        user: CUSTOMER_CARD,
        orderItems: ORDER_DETAIL_ITEMS,
        statusHistory: HISTORY_NEWEST,
        payment: true,
        shippingInfo: true,
      },
    }),

  findById: (id: string) => prisma.order.findUnique({ where: { id } }),
  /** What an order mail needs: the customer's name and address, the lines and the tracking details. */
  forMail: (id: string) => prisma.order.findUnique({ where: { id }, include: { user: { select: { name: true, email: true } }, orderItems: { where: { parentItemId: null } } } }),
  findWithItems: (id: string) => prisma.order.findUnique({ where: { id }, include: { orderItems: true } }),
  findWithItemsAndPayment: (id: string) => prisma.order.findUnique({ where: { id }, include: { orderItems: true, payment: true } }),

  /** Writes an optional history entry, updates the order, then upserts its shipping info when given. */
  applyUpdate: (input: {
    orderId: string;
    /** the status the change was checked against; if the order has moved on meanwhile, nothing is changed */
    from: OrderStatus;
    /** store details to issue the tax invoice with, when this change is the one that issues it */
    invoiceStore: Record<string, unknown> | null;
    history: { status: Prisma.OrderStatusHistoryUncheckedCreateInput["status"]; note: string } | null;
    data: Prisma.OrderUpdateInput;
    shipping: ((updated: { shippedAt: Date | null; deliveredAt: Date | null }) => Record<string, unknown>) | null;
  }) =>
    prisma.$transaction(async (tx) => {
      const { orderId } = input;
      const still = await tx.order.updateMany({ where: { id: orderId, status: input.from }, data: { updatedAt: new Date() } });
      if (still.count === 0) throw conflict("This order has just changed. Refresh the page and try again.");
      if (input.history) await tx.orderStatusHistory.create({ data: { orderId, ...input.history } });
      const updated = await tx.order.update({
        where: { id: orderId },
        data: input.data,
        include: { orderItems: true, statusHistory: HISTORY_NEWEST },
      });
      if (input.shipping) {
        const info = input.shipping(updated);
        await tx.shippingInfo.upsert({
          where: { orderId },
          update: info,
          create: { orderId, shippingMethod: "STANDARD", ...info },
        });
      }
      if (input.invoiceStore) await issueInvoice(tx, updated, input.invoiceStore);
      return updated;
    }),

  /**
   * Cancels the order only if it is still in one of `from` (checked in the same write, so two cancels
   * can't both run), gives back its stock and its coupon use, and records it. Payment status is left alone.
   */
  cancel: (orderId: string, input: { from: OrderStatus[]; stock: StockLine[]; couponCode: string | null; note: string }) =>
    prisma.$transaction(async (tx) => {
      const changed = await tx.order.updateMany({ where: { id: orderId, status: { in: input.from } }, data: { status: "CANCELLED" } });
      if (changed.count === 0) throw conflict("This order has just changed. Refresh the page and try again.");
      // money already received now waits for an admin to approve the refund
      const owed = await tx.order.updateMany({ where: { id: orderId, paymentStatus: "PAID" }, data: { paymentStatus: "REFUND_PENDING" } });
      if (owed.count) await tx.payment.updateMany({ where: { orderId, status: "PAID" }, data: { status: "REFUND_PENDING" } });
      // packed but never sent: the invoice keeps its number in the register, marked cancelled
      await tx.invoice.updateMany({ where: { orderId, cancelledAt: null }, data: { cancelledAt: new Date() } });
      await giveBackStock(tx, orderId, input.stock);
      if (input.couponCode) {
        await tx.$executeRaw`UPDATE "Coupon" SET "usedCount" = "usedCount" - 1 WHERE "code" = ${input.couponCode} AND "usedCount" > 0`;
      }
      await tx.orderStatusHistory.create({ data: { orderId, status: "CANCELLED", note: input.note } });
      return tx.order.findUniqueOrThrow({ where: { id: orderId } });
    }),

  stats: async () => {
    const count = (status?: Prisma.OrderWhereInput["status"]) => prisma.order.count(status ? { where: { status } } : undefined);
    const [total, pending, confirmed, shipped, delivered, cancelled, paid] = await Promise.all([
      count(),
      count("PENDING"),
      count("CONFIRMED"),
      count("SHIPPED"),
      count("DELIVERED"),
      count("CANCELLED"),
      prisma.order.aggregate({ where: { paymentStatus: "PAID" }, _sum: { total: true } }),
    ]);
    return { total, pending, confirmed, shipped, delivered, cancelled, paidRevenue: paid._sum.total };
  },
};
