import authService from "../services/authService.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { startSession, rotateSession, endSession, endAllSessions } from "../utils/session.js";

// Browsers get httpOnly cookies (see utils/session.js). The body still carries a short-lived
// (15 min) access token for API scripts that send "Authorization: Bearer".
class AuthController {
  // ============================================
  // AUTH
  // ============================================
  async register(req, res, next) {
    try {
      const { user } = await authService.register(req.body);
      const token = await startSession(req, res, user);
      sendSuccess(res, "Registration successful", { user, token }, null, 201);
    } catch (error) {
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const { user } = await authService.login(email, password, "CUSTOMER");
      const token = await startSession(req, res, user);
      sendSuccess(res, "Login successful", { user, token });
    } catch (error) {
      next(error);
    }
  }

  // same answer whether or not the email has an account
  async forgotPassword(req, res, next) {
    try {
      // not awaited: the reply takes the same time whether or not a mail is sent
      authService.requestPasswordReset(req.body.email).catch((e) => console.warn("password reset:", e.message));
      sendSuccess(res, "If an account exists for that email, we have sent a 6-digit code. It works for 10 minutes.");
    } catch (error) {
      next(error);
    }
  }

  async resetPassword(req, res, next) {
    try {
      const { email, code, newPassword } = req.body;
      const { user } = await authService.resetPassword(email, code, newPassword);
      await endAllSessions(user.id);
      const token = await startSession(req, res, user);
      sendSuccess(res, "Password updated — you are signed in", { user, token });
    } catch (error) {
      next(error);
    }
  }

  async adminLogin(req, res, next) {
    try {
      const { email, password } = req.body;
      const { user } = await authService.login(email, password, "ADMIN");
      const token = await startSession(req, res, user);
      sendSuccess(res, "Admin login successful", { user, token });
    } catch (error) {
      next(error);
    }
  }

  // new access cookie from the refresh cookie (rotates the session)
  async refresh(req, res, next) {
    try {
      if (req.headers["x-csrf"] !== "1") return res.status(403).json({ success: false, message: "Missing CSRF header" });
      const user = await rotateSession(req, res);
      sendSuccess(res, "Session refreshed", { user });
    } catch (error) {
      next(error);
    }
  }

  async logout(req, res, next) {
    try {
      if (req.headers["x-csrf"] !== "1") return res.status(403).json({ success: false, message: "Missing CSRF header" });
      await endSession(req, res);
      sendSuccess(res, "Signed out");
    } catch (error) {
      next(error);
    }
  }

  async getCurrentUser(req, res, next) {
    try {
      const user = await authService.getCurrentUser(req.user.id);
      sendSuccess(res, "User retrieved successfully", user);
    } catch (error) {
      next(error);
    }
  }

  async updateProfile(req, res, next) {
    try {
      const user = await authService.updateProfile(req.user.id, req.body);
      if (user.token) {
        // email changed: every other session is signed out, this one continues
        await endAllSessions(user.id);
        user.token = await startSession(req, res, user);
      }
      sendSuccess(res, "Profile updated successfully", user);
    } catch (error) {
      next(error);
    }
  }

  async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.body;
      const result = await authService.changePassword(req.user.id, currentPassword, newPassword);
      await endAllSessions(req.user.id);
      const token = await startSession(req, res, req.user);
      sendSuccess(res, result.message, { token });
    } catch (error) {
      next(error);
    }
  }

  // ============================================
  // ADDRESSES
  // ============================================
  async getAddresses(req, res, next) {
    try {
      const addresses = await authService.getAddresses(req.user.id);
      sendSuccess(res, "Addresses retrieved successfully", addresses);
    } catch (error) {
      next(error);
    }
  }

  async createAddress(req, res, next) {
    try {
      const address = await authService.createAddress(req.user.id, req.body);
      sendSuccess(res, "Address created successfully", address, null, 201);
    } catch (error) {
      next(error);
    }
  }

  async updateAddress(req, res, next) {
    try {
      const address = await authService.updateAddress(
        req.user.id,
        req.params.id,
        req.body,
      );
      sendSuccess(res, "Address updated successfully", address);
    } catch (error) {
      next(error);
    }
  }

  async deleteAddress(req, res, next) {
    try {
      const result = await authService.deleteAddress(
        req.user.id,
        req.params.id,
      );
      sendSuccess(res, result.message);
    } catch (error) {
      next(error);
    }
  }
}

export default new AuthController();
