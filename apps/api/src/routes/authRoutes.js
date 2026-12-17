import { Router } from "express";
import authController from "../controllers/authController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { authLimiter, forgotLimiter } from "../middleware/rateLimiter.js";
import validate from "../middleware/validationMiddleware.js";
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/authValidator.js";
import {
  createAddressSchema,
  updateAddressSchema,
} from "../validators/addressValidator.js";

const router = Router();

// Public routes
router.post("/register", authLimiter, validate(registerSchema), authController.register);
router.post("/login", authLimiter, validate(loginSchema), authController.login);
router.post("/admin/login", authLimiter, validate(loginSchema), authController.adminLogin);
router.post("/forgot-password", forgotLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post("/refresh", authController.refresh);
router.post("/logout", authController.logout);
router.post("/reset-password", authLimiter, validate(resetPasswordSchema), authController.resetPassword);

// Protected routes
router.use(requireAuth);

router.get("/me", authController.getCurrentUser);
router.put(
  "/profile",
  validate(updateProfileSchema),
  authController.updateProfile,
);
router.put(
  "/change-password",
  validate(changePasswordSchema),
  authController.changePassword,
);

// Address routes
router.get("/addresses", authController.getAddresses);
router.post(
  "/addresses",
  validate(createAddressSchema),
  authController.createAddress,
);
router.put(
  "/addresses/:id",
  validate(updateAddressSchema),
  authController.updateAddress,
);
router.delete("/addresses/:id", authController.deleteAddress);

export default router;
