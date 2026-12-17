// Abandoned-bag reminders: idle bags, the customers behind them and the reminders already sent.
import prisma from "../config/database.js";

export const bagReminderRepository = {
  /** Per customer with a bag: when it last changed and how many pieces it holds. */
  bagActivity: () => prisma.cartItem.groupBy({ by: ["userId"], _max: { updatedAt: true }, _sum: { quantity: true } }),

  customers: (ids: string[]) =>
    prisma.user.findMany({ where: { id: { in: ids }, role: "CUSTOMER" }, select: { id: true, name: true, email: true, isActive: true, bagRemindersOff: true } }),

  /** Reminders sent to these customers, newest first. */
  remindersFor: (ids: string[]) => prisma.cartReminder.findMany({ where: { userId: { in: ids } }, orderBy: { sentAt: "desc" } }),

  recordReminder: (entry: { userId: string; itemCount: number; value: number; auto: boolean }) => prisma.cartReminder.create({ data: entry }),

  turnOff: (userId: string) => prisma.user.update({ where: { id: userId }, data: { bagRemindersOff: true } }),
};
