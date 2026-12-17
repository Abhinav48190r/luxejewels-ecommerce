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
  getOptimizedUrl: (url, width = 800) => {
    if (!url || !url.includes("cloudinary.com")) return url;

    // Insert transformation between /upload/ and the rest
    // https://res.cloudinary.com/demo/image/upload/v123/luxejewels/products/x.jpg
    // → https://res.cloudinary.com/demo/image/upload/w_800,q_auto,f_auto/v123/luxejewels/products/x.jpg
    return url.replace("/upload/", `/upload/w_${width},q_auto,f_auto/`);
  },
};
