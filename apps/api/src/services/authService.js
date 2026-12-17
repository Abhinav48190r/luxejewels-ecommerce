import prisma from "../config/database.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { generateToken, generateRefreshToken } from "../utils/jwt.js";
import crypto from "crypto";
import { sendMail, layout, escapeHtml } from "../utils/mailer.js";
import settingsService from "./settingsService.js";
import env from "../config/env.ts";
import { STAFF_ROLE_SELECT, toStaffAccess } from "./staffAccess.ts";

// Staff responses carry the role permissions the admin UI uses to show or hide modules.
function withAccess(user) {
  const { staffRole, staffRoleId: _r, ...rest } = user;
  return user.role === "ADMIN" ? { ...rest, access: toStaffAccess(staffRole) } : rest;
}

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;
const RESET_TTL_MS = 10 * 60 * 1000; // a reset code works for 10 minutes
const RESEND_AFTER_MS = 60 * 1000; // at most one new code a minute
const MAX_CODE_ATTEMPTS = 5;
// codes are short, so the hash is keyed with the user id and the server secret
const hashCode = (userId, code) => crypto.createHmac("sha256", env.jwt.secret).update(`${userId}:${code}`).digest("hex");

class AuthService {
  // ============================================
  // REGISTER
  // ============================================
  async register(userData) {
    const email = userData.email.toLowerCase().trim();

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new Error("An account with this email already exists");
    }

    const hashedPassword = await hashPassword(userData.password);

    const data = {
      name: userData.name.trim(),
      email,
      password: hashedPassword,
      role: "CUSTOMER",
      isActive: true,
    };

    if (userData.phone && userData.phone.trim()) {
      data.phone = userData.phone.trim();
    }

    const user = await prisma.user.create({
      data,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    const token = generateToken({ userId: user.id, role: user.role });
    const refreshToken = generateRefreshToken({ userId: user.id });

    console.log(`✅ New customer registered: ${user.email}`);

    return { user, token, refreshToken };
  }

  // ============================================
  // LOGIN — with brute-force protection
  // ============================================
  // requiredRole: "CUSTOMER" for the storefront login, "ADMIN" for the admin portal.
  // A wrong-role account gets the same generic error as an unknown email,
  // so neither page reveals which emails belong to admins.
  async login(email, password, requiredRole = "CUSTOMER") {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { staffRole: STAFF_ROLE_SELECT },
    });

    if (!user) throw new Error("Invalid email or password");
    if (user.role !== requiredRole) throw new Error("Invalid email or password");
    if (!user.isActive) throw new Error("Your account has been deactivated");

    // Check lockout
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutesLeft = Math.ceil((user.lockedUntil - Date.now()) / 60000);
      throw new Error(
        `Account locked due to too many failed attempts. Try again in ${minutesLeft} minute(s).`,
      );
    }

    const isValidPassword = await comparePassword(password, user.password);

    if (!isValidPassword) {
      const failedAttempts = user.failedLoginAttempts + 1;
      const updateData = { failedLoginAttempts: failedAttempts };

      if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
        updateData.lockedUntil = new Date(
          Date.now() + LOCK_DURATION_MINUTES * 60 * 1000,
        );
        updateData.failedLoginAttempts = 0;
      }

      await prisma.user.update({
        where: { id: user.id },
        data: updateData,
      });

      if (updateData.lockedUntil) {
        throw new Error(
          `Too many failed attempts. Account locked for ${LOCK_DURATION_MINUTES} minutes.`,
        );
      }

      throw new Error("Invalid email or password");
    }

    // Success — reset failed attempts
    if (user.failedLoginAttempts > 0 || user.lockedUntil) {
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      });
    }

    const token = generateToken({ userId: user.id, role: user.role });
    const refreshToken = generateRefreshToken({ userId: user.id });

    const {
      password: _,
      failedLoginAttempts: __,
      lockedUntil: ___,
      ...userWithoutSensitive
    } = user;

    return { user: withAccess(userWithoutSensitive), token, refreshToken };
  }

  // ============================================
  // GET CURRENT USER
  // ============================================
  async getCurrentUser(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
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
        _count: {
          select: {
            orders: true,
            addresses: true,
            wishlist: true,
            reviews: true,
          },
        },
      },
    });

    if (!user) throw new Error("User not found");
    return withAccess(user);
  }

  // ============================================
  // UPDATE PROFILE
  // ============================================
  async updateProfile(userId, updateData) {
    const data = {};

    if (updateData.name) data.name = updateData.name.trim();
    if (updateData.phone !== undefined) {
      data.phone = updateData.phone?.trim() || null;
    }
    let emailChanged = false;
    if (updateData.email) {
      const email = updateData.email.toLowerCase().trim();
      const current = await prisma.user.findUnique({ where: { id: userId } });
      if (!current) throw new Error("User not found");
      if (email !== current.email) {
        // Changing the login email needs the current password, and the new
        // address must not belong to another account.
        if (!updateData.currentPassword) {
          throw new Error("Current password is required to change your email");
        }
        const ok = await comparePassword(updateData.currentPassword, current.password);
        if (!ok) throw new Error("Current password is incorrect");
        const taken = await prisma.user.findUnique({ where: { email } });
        if (taken) throw new Error("An account with this email already exists");
        data.email = email;
        data.passwordChangedAt = new Date(); // sign out other sessions
        emailChanged = true;
      }
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        updatedAt: true,
      },
    });
    // Other sessions were signed out; hand this one a fresh token.
    if (emailChanged) user.token = generateToken({ userId: user.id, role: user.role });
    return user;
  }

  // ============================================
  // FORGOT PASSWORD (email a 6-digit code)
  // ============================================
  // Always resolves the same way, so it never tells anyone which emails have accounts.
  async requestPasswordReset(email) {
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!user || !user.isActive || user.role !== "CUSTOMER") return;
    const last = await prisma.passwordReset.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
    if (last && Date.now() - last.createdAt.getTime() < RESEND_AFTER_MS) return; // too soon: keep the earlier code
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
    await prisma.passwordReset.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }); // only the newest code works
    await prisma.passwordReset.create({
      data: { userId: user.id, codeHash: hashCode(user.id, code), expiresAt: new Date(Date.now() + RESET_TTL_MS) },
    });
    const { store } = await settingsService.get();
    const body = `<p style="margin:0 0 16px">Hi ${escapeHtml(user.name)}, use this code to set a new password:</p>
<p style="margin:0 0 16px;font-size:32px;font-weight:700;letter-spacing:8px;font-family:monospace">${code}</p>
<p style="margin:0;color:#57534e">It works for 10 minutes. If you didn't ask for this, ignore this email — your password stays the same.</p>`;
    await sendMail({
      to: user.email,
      subject: `${code} is your ${store.storeName} password code`,
      html: layout({ title: "Reset your password", body, storeName: store.storeName }),
      text: `Your ${store.storeName} password code is ${code}. It works for 10 minutes.`,
      kind: "password-reset",
      redact: [code],
    });
  }

  async resetPassword(email, code, newPassword) {
    const bad = () => { const e = new Error("That code is wrong or has expired. Ask for a new one."); e.statusCode = 400; return e; };
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!user || !user.isActive || user.role !== "CUSTOMER") throw bad();
    const reset = await prisma.passwordReset.findFirst({ where: { userId: user.id, usedAt: null }, orderBy: { createdAt: "desc" } });
    if (!reset || reset.expiresAt < new Date() || reset.attempts >= MAX_CODE_ATTEMPTS) throw bad();
    const ok = crypto.timingSafeEqual(Buffer.from(reset.codeHash), Buffer.from(hashCode(user.id, code)));
    if (!ok) {
      await prisma.passwordReset.update({ where: { id: reset.id }, data: { attempts: { increment: 1 } } });
      throw bad();
    }
    const now = new Date();
    await prisma.$transaction([
      prisma.passwordReset.update({ where: { id: reset.id }, data: { usedAt: now } }),
      // new password; old sessions signed out; any lockout cleared
      prisma.user.update({ where: { id: user.id }, data: { password: await hashPassword(newPassword), passwordChangedAt: now, failedLoginAttempts: 0, lockedUntil: null } }),
    ]);
    const token = generateToken({ userId: user.id, role: user.role });
    const { password: _, failedLoginAttempts: __, lockedUntil: ___, passwordChangedAt: ____, ...safe } = user;
    return { user: safe, token };
  }

  // ============================================
  // CHANGE PASSWORD
  // ============================================
  async changePassword(userId, currentPassword, newPassword) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("User not found");

    const isValidPassword = await comparePassword(
      currentPassword,
      user.password,
    );
    if (!isValidPassword) throw new Error("Current password is incorrect");

    const hashedPassword = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: userId },
      // passwordChangedAt invalidates every token issued before now
      data: { password: hashedPassword, passwordChangedAt: new Date() },
    });

    const token = generateToken({ userId: user.id, role: user.role });
    return { message: "Password updated successfully", token };
  }

  // ============================================
  // ADDRESSES
  // ============================================
  async getAddresses(userId) {
    return await prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
  }

  async createAddress(userId, addressData) {
    const existingCount = await prisma.address.count({ where: { userId } });
    const shouldBeDefault =
      addressData.isDefault === true || existingCount === 0;

    if (shouldBeDefault) {
      await prisma.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    return await prisma.address.create({
      data: {
        userId,
        fullName: addressData.fullName,
        phone: addressData.phone,
        addressLine1: addressData.addressLine1,
        addressLine2: addressData.addressLine2 || null,
        city: addressData.city,
        state: addressData.state,
        postalCode: addressData.postalCode,
        country: addressData.country,
        isDefault: shouldBeDefault,
      },
    });
  }

  async updateAddress(userId, addressId, updateData) {
    const address = await prisma.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!address) throw new Error("Address not found");

    if (updateData.isDefault) {
      await prisma.address.updateMany({
        where: { userId, NOT: { id: addressId } },
        data: { isDefault: false },
      });
    }

    return await prisma.address.update({
      where: { id: addressId },
      data: updateData,
    });
  }

  async deleteAddress(userId, addressId) {
    const address = await prisma.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!address) throw new Error("Address not found");

    await prisma.address.delete({ where: { id: addressId } });
    return { message: "Address deleted successfully" };
  }
}

export default new AuthService();
