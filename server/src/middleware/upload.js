import multer from "multer";
import cloudinary, { FOLDERS } from "../config/cloudinary.js";

// ============================================
// MULTER — MEMORY STORAGE (buffer to Cloudinary)
// ============================================
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedMimes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        "Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed.",
      ),
      false,
    );
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
});

// ============================================
// SET FOLDER MIDDLEWARE
// ============================================
export const setUploadFolder = (folder) => (req, res, next) => {
  req.uploadFolder = folder;
  next();
};

// ============================================
// STREAM BUFFER TO CLOUDINARY
// ============================================
export const uploadBufferToCloudinary = (buffer, folder, options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: FOLDERS[folder] || `luxejewels/${folder}`,
        resource_type: "image",
        transformation: [
          {
            quality: "auto:good",
            fetch_format: "auto",
          },
        ],
        ...options,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      },
    );

    uploadStream.end(buffer);
  });
};

// ============================================
// DELETE FROM CLOUDINARY BY PUBLIC_ID
// ============================================
export const deleteFromCloudinary = async (publicId) => {
  try {
    if (!publicId) return false;
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      invalidate: true,
    });
    return result.result === "ok";
  } catch (error) {
    console.error("Cloudinary delete error:", error.message);
    return false;
  }
};

// ============================================
// EXTRACT PUBLIC_ID FROM A CLOUDINARY URL
// ============================================
// https://res.cloudinary.com/demo/image/upload/v1234567890/luxejewels/products/abc.jpg
// → luxejewels/products/abc
export const extractPublicIdFromUrl = (url) => {
  try {
    if (!url || !url.includes("cloudinary.com")) return null;
    const parts = url.split("/upload/");
    if (parts.length < 2) return null;
    const afterUpload = parts[1];
    // Remove version prefix (v12345/)
    const withoutVersion = afterUpload.replace(/^v\d+\//, "");
    // Remove extension
    const withoutExt = withoutVersion.replace(/\.[^/.]+$/, "");
    return withoutExt;
  } catch (error) {
    return null;
  }
};
