import prisma from "../config/database.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { generateToken, generateRefreshToken } from "../utils/jwt.js";

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;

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

    return { user: userWithoutSensitive, token, refreshToken };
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
    return user;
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
