// Orders: placing, reading, status changes, cancel and refund. Every multi-step write runs in one transaction.
import { Prisma } from "@prisma/client";
import prisma from "../config/database.js";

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

async function moveStock(tx: Tx, lines: StockLine[], direction: "out" | "back") {
  for (const line of lines) {
    if (!line.variantId) continue;
    const q = line.quantity;
    await tx.inventory.update({
      where: { productVariantId: line.variantId },
      data:
        direction === "out"
          ? { stockQuantity: { decrement: q }, soldQuantity: { increment: q } }
          : { stockQuantity: { increment: q }, soldQuantity: { decrement: q } },
    });
  }
}

export const orderRepository = {
  addressOf: (userId: string, id: string) => prisma.address.findFirst({ where: { id, userId } }),
  stockOf: (variantId: string) => prisma.inventory.findUnique({ where: { productVariantId: variantId } }),

  /** Creates the order with its first history entry, takes the stock, counts the coupon use and empties the bag. */
  place: (input: { userId: string; data: Omit<Prisma.OrderUncheckedCreateInput, "userId">; stock: StockLine[]; couponCode: string | null }) =>
    prisma.$transaction(async (tx) => {
      const order = await tx.order.create({ data: { ...input.data, userId: input.userId }, include: { orderItems: true } });
      await tx.orderStatusHistory.create({ data: { orderId: order.id, status: "PENDING", note: "Order placed successfully" } });
      await moveStock(tx, input.stock, "out");
      if (input.couponCode) {
        await tx.coupon.update({ where: { code: input.couponCode }, data: { usedCount: { increment: 1 } } });
      }
      await tx.cartItem.deleteMany({ where: { userId: input.userId } });
      return order;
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
  findWithItems: (id: string) => prisma.order.findUnique({ where: { id }, include: { orderItems: true } }),
  findWithItemsAndPayment: (id: string) => prisma.order.findUnique({ where: { id }, include: { orderItems: true, payment: true } }),

  /** Writes an optional history entry, updates the order, then upserts its shipping info when given. */
  applyUpdate: (input: {
    orderId: string;
    history: { status: Prisma.OrderStatusHistoryUncheckedCreateInput["status"]; note: string } | null;
    data: Prisma.OrderUpdateInput;
    shipping: ((updated: { shippedAt: Date | null; deliveredAt: Date | null }) => Record<string, unknown>) | null;
  }) =>
    prisma.$transaction(async (tx) => {
      const { orderId } = input;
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
      return updated;
    }),

  /** Puts the stock back, records the cancellation and marks the order cancelled (payment status is left alone). */
  cancel: (orderId: string, stock: StockLine[], note: string) =>
    prisma.$transaction(async (tx) => {
      await moveStock(tx, stock, "back");
      await tx.orderStatusHistory.create({ data: { orderId, status: "CANCELLED", note } });
      return tx.order.update({ where: { id: orderId }, data: { status: "CANCELLED" } });
    }),

  /** Marks the payment refunded (when there is one), puts the stock back and marks the order refunded. */
  refund: (orderId: string, stock: StockLine[], hasPayment: boolean, note: string) =>
    prisma.$transaction(async (tx) => {
      if (hasPayment) {
        await tx.payment.update({
          where: { orderId },
          data: { status: "REFUNDED", refundReason: "Admin refund", refundedAt: new Date() },
        });
      }
      await moveStock(tx, stock, "back");
      await tx.orderStatusHistory.create({ data: { orderId, status: "REFUNDED", note } });
      return tx.order.update({ where: { id: orderId }, data: { status: "REFUNDED", paymentStatus: "REFUNDED" } });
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
