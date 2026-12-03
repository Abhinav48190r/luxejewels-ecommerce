import { Router } from "express";
import uploadController from "../controllers/uploadController.js";
import { upload } from "../middleware/upload.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";

const router = Router();

router.use(requireAuth);
router.use(requireAdmin);

// ============================================
// FOLDER VALIDATION MIDDLEWARE
// ============================================
const validateFolder = (req, res, next) => {
  const allowedFolders = [
    "products",
    "variants", // 🆕 Added for per-variant images
    "kits", // 🆕 Added for kit images
    "categories",
    "collections",
    "banners",
    "avatars",
  ];
  const folder = req.params.folder;

  if (!allowedFolders.includes(folder)) {
    return res.status(400).json({
      success: false,
      message: `Invalid folder. Allowed: ${allowedFolders.join(", ")}`,
    });
  }

  req.uploadFolder = folder;
  next();
};

// Single image
router.post(
  "/single/:folder",
  validateFolder,
  upload.single("image"),
  uploadController.uploadSingle,
);

// Multiple images (up to 10)
router.post(
  "/multiple/:folder",
  validateFolder,
  upload.array("images", 10),
  uploadController.uploadMultiple,
);

// Delete
router.delete("/delete", uploadController.deleteImage);

export default router;
