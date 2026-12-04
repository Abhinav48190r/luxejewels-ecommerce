import authService from "../services/authService.js";
import { sendSuccess, sendError } from "../utils/response.js";

class AuthController {
  // ============================================
  // AUTH
  // ============================================
  async register(req, res, next) {
    try {
      const { user, token } = await authService.register(req.body);
      sendSuccess(res, "Registration successful", { user, token }, null, 201);
    } catch (error) {
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const { user, token } = await authService.login(email, password, "CUSTOMER");
      sendSuccess(res, "Login successful", { user, token });
    } catch (error) {
      next(error);
    }
  }

  async adminLogin(req, res, next) {
    try {
      const { email, password } = req.body;
      const { user, token } = await authService.login(email, password, "ADMIN");
      sendSuccess(res, "Admin login successful", { user, token });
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
      sendSuccess(res, "Profile updated successfully", user);
    } catch (error) {
      next(error);
    }
  }

  async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.body;
      const result = await authService.changePassword(
        req.user.id,
        currentPassword,
        newPassword,
      );
      sendSuccess(res, result.message, { token: result.token });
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
