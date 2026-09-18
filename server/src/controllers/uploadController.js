import {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
  extractPublicIdFromUrl,
} from "../middleware/upload.js";
import { sendSuccess, sendError } from "../utils/response.js";

class UploadController {
  // ============================================
  // UPLOAD SINGLE IMAGE
  // ============================================
  async uploadSingle(req, res, next) {
    try {
      if (!req.file) {
        return sendError(res, "No file uploaded", [], 400);
      }

      const folder = req.uploadFolder || "products";
      const result = await uploadBufferToCloudinary(req.file.buffer, folder, {
        public_id: `${Date.now()}-${Math.round(Math.random() * 1e9)}`,
      });

      sendSuccess(
        res,
        "Image uploaded to Cloudinary",
        {
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          size: result.bytes,
          originalName: req.file.originalname,
        },
        null,
        201,
      );
    } catch (error) {
      console.error("Cloudinary upload error:", error);
      next(error);
    }
  }

  // ============================================
  // UPLOAD MULTIPLE IMAGES
  // ============================================
  async uploadMultiple(req, res, next) {
    try {
      if (!req.files || req.files.length === 0) {
        return sendError(res, "No files uploaded", [], 400);
      }

      const folder = req.uploadFolder || "products";

      const uploads = await Promise.all(
        req.files.map((file, index) =>
          uploadBufferToCloudinary(file.buffer, folder, {
            public_id: `${Date.now()}-${index}-${Math.round(Math.random() * 1e9)}`,
          }),
        ),
      );

      const files = uploads.map((result, index) => ({
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
        format: result.format,
        size: result.bytes,
        originalName: req.files[index].originalname,
      }));

      sendSuccess(
        res,
        `${files.length} image(s) uploaded to Cloudinary`,
        files,
        null,
        201,
      );
    } catch (error) {
      console.error("Cloudinary upload error:", error);
      next(error);
    }
  }

  // ============================================
  // DELETE IMAGE
  // ============================================
  async deleteImage(req, res, next) {
    try {
      const { publicId, url } = req.body;

      // Accept either publicId directly or extract from URL
      const idToDelete = publicId || extractPublicIdFromUrl(url);

      if (!idToDelete) {
        return sendError(res, "Public ID or Cloudinary URL required", [], 400);
      }

      const deleted = await deleteFromCloudinary(idToDelete);

      if (deleted) {
        sendSuccess(res, "Image deleted from Cloudinary");
      } else {
        sendError(res, "Failed to delete image", [], 404);
      }
    } catch (error) {
      next(error);
    }
  }
}

export default new UploadController();
