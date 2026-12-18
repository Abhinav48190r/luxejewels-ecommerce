import { imageUrl } from "../lib/images";
import api from "../lib/api";

export const uploadService = {
  // ============================================
  // UPLOAD SINGLE IMAGE
  // ============================================
  uploadSingle: async (file, folder = "products") => {
    const formData = new FormData();
    formData.append("image", file);

    const response = await api.post(`/upload/single/${folder}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    return response.data;
    // Returns: { url, publicId, width, height, format, size }
  },

  // ============================================
  // UPLOAD MULTIPLE IMAGES
  // ============================================
  uploadMultiple: async (files, folder = "products") => {
    const formData = new FormData();
    Array.from(files).forEach((file) => {
      formData.append("images", file);
    });

    const response = await api.post(`/upload/multiple/${folder}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    return response.data;
    // Returns: array of { url, publicId, ... }
  },

  // ============================================
  // DELETE IMAGE
  // ============================================
  deleteImage: async (publicIdOrUrl) => {
    const body = publicIdOrUrl?.startsWith("http")
      ? { url: publicIdOrUrl }
      : { publicId: publicIdOrUrl };

    const response = await api.delete("/upload/delete", { data: body });
    return response.data;
  },

  // ============================================
  // GET FULL URL — Cloudinary URLs are already full
  // ============================================
  getFullUrl: (url) => {
    if (!url) return "";
    // Cloudinary URLs are absolute
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    // Legacy local upload fallback
    const baseUrl =
      import.meta.env.VITE_API_URL?.replace("/api", "") ||
      "http://localhost:5000";
    return `${baseUrl}${url}`;
  },

  // ============================================
  // OPTIMIZED URL — Cloudinary transforms
  // ============================================
  // resized, auto-format copy (see lib/images.ts)
  getOptimizedUrl: (url, width = 800) => imageUrl(url, width) || url,
};
