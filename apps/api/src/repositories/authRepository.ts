// Accounts, browser sessions and password-reset codes.
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";
import { STAFF_ROLE_SELECT } from "../services/staffAccess.ts";

/** What a signed-in request needs to know about its user. */
const SESSION_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  passwordChangedAt: true,
  staffRole: STAFF_ROLE_SELECT,
};

export const userRepository = {
  /** Full row (password hash included): only for sign-in, password and email checks. */
  byEmail: (email: string) => prisma.user.findUnique({ where: { email } }),
  byEmailForLogin: (email: string) => prisma.user.findUnique({ where: { email }, include: { staffRole: STAFF_ROLE_SELECT } }),
  byId: (id: string) => prisma.user.findUnique({ where: { id } }),
  emailTaken: async (email: string) => !!(await prisma.user.findUnique({ where: { email }, select: { id: true } })),

  sessionUser: (id: string) => prisma.user.findUnique({ where: { id }, select: SESSION_USER_SELECT }),

  /** The signed-in user's own account, with counts for the account page. */
  profile: (id: string) =>
    prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        staffRole: STAFF_ROLE_SELECT,
        _count: { select: { orders: true, addresses: true, wishlist: true, reviews: true } },
      },
    }),

  createCustomer: (data: Prisma.UserCreateInput) =>
    prisma.user.create({
      data,
      select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
    }),

  update: (id: string, data: Prisma.UserUpdateInput) => prisma.user.update({ where: { id }, data }),
  updateProfile: (id: string, data: Prisma.UserUpdateInput) =>
    prisma.user.update({ where: { id }, data, select: { id: true, name: true, email: true, phone: true, role: true, updatedAt: true } }),
};

export const sessionRepository = {
  create: (data: { id: string; userId: string; expiresAt: Date; userAgent: string | null }) => prisma.refreshSession.create({ data }),
  find: (id: string) => prisma.refreshSession.findUnique({ where: { id } }),

  /** Ends the old session and starts its replacement, together. */
  rotate: (oldId: string, next: { id: string; userId: string; expiresAt: Date; userAgent: string | null }) =>
    prisma.$transaction([
      prisma.refreshSession.update({ where: { id: oldId }, data: { revokedAt: new Date(), replacedBy: next.id } }),
      prisma.refreshSession.create({ data: next }),
    ]),

  revoke: (id: string) => prisma.refreshSession.updateMany({ where: { id, revokedAt: null }, data: { revokedAt: new Date() } }),
  revokeAllOf: (userId: string) => prisma.refreshSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }),
};

export const passwordResetRepository = {
  latest: (userId: string) => prisma.passwordReset.findFirst({ where: { userId }, orderBy: { createdAt: "desc" } }),
  latestUnused: (userId: string) => prisma.passwordReset.findFirst({ where: { userId, usedAt: null }, orderBy: { createdAt: "desc" } }),

  /** Retires any unused code, then stores the new one (only the newest code works). */
  issue: async (userId: string, codeHash: string, expiresAt: Date) => {
    await prisma.passwordReset.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } });
    return prisma.passwordReset.create({ data: { userId, codeHash, expiresAt } });
  },

  countWrongTry: (id: string) => prisma.passwordReset.update({ where: { id }, data: { attempts: { increment: 1 } } }),

  /** Uses the code and sets the new password in one transaction. */
  complete: (resetId: string, userId: string, user: Prisma.UserUpdateInput, at: Date) =>
    prisma.$transaction([
      prisma.passwordReset.update({ where: { id: resetId }, data: { usedAt: at } }),
      prisma.user.update({ where: { id: userId }, data: user }),
    ]),
};
