// Live-chat transcripts received from Tawk.to, and the admin view of them.
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";

const CUSTOMER = { select: { id: true, name: true, email: true } };

export const chatRepository = {
  /** Id of the account with this email, if the visitor has one. */
  userIdByEmail: async (email: string) => (await prisma.user.findUnique({ where: { email }, select: { id: true } }))?.id ?? null,

  upsertSession: (tawkChatId: string, create: Omit<Prisma.ChatSessionUncheckedCreateInput, "tawkChatId">, update: Prisma.ChatSessionUncheckedUpdateInput) =>
    prisma.chatSession.upsert({ where: { tawkChatId }, create: { tawkChatId, ...create }, update }),

  /** Swaps the stored messages of a session for the full transcript, in one transaction. */
  replaceMessages: (sessionId: string, messages: Omit<Prisma.ChatMessageCreateManyInput, "sessionId">[]) =>
    prisma.$transaction([
      prisma.chatMessage.deleteMany({ where: { sessionId } }),
      ...(messages.length ? [prisma.chatMessage.createMany({ data: messages.map((m) => ({ ...m, sessionId })) })] : []),
    ]),

  endSession: (tawkChatId: string, endedAt: Date) => prisma.chatSession.updateMany({ where: { tawkChatId }, data: { endedAt } }),

  // ---- admin
  page: (search: string | undefined, skip: number, take: number) => {
    const where: Prisma.ChatSessionWhereInput = {};
    if (search) {
      const q = { contains: search, mode: "insensitive" as const };
      where.OR = [{ visitorName: q }, { visitorEmail: q }];
    }
    return Promise.all([
      prisma.chatSession.findMany({ where, orderBy: { createdAt: "desc" }, skip, take, include: { user: CUSTOMER, _count: { select: { messages: true } } } }),
      prisma.chatSession.count({ where }),
    ]);
  },

  find: (id: string) => prisma.chatSession.findUnique({ where: { id }, include: { user: CUSTOMER, messages: { orderBy: { sentAt: "asc" } } } }),

  stats: (since: Date) =>
    Promise.all([prisma.chatSession.count(), prisma.chatMessage.count(), prisma.chatSession.count({ where: { createdAt: { gte: since } } })]),
};
