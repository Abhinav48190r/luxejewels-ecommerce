import { v2 as cloudinary } from "cloudinary";
import env from "./env.ts";

// ============================================
// CONFIGURE CLOUDINARY
// ============================================
cloudinary.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
  secure: true, // Always use HTTPS
});

// Verify config on startup
export const cloudinaryReady = !!(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
if (
  env.cloudinary.cloudName &&
  env.cloudinary.apiKey &&
  env.cloudinary.apiSecret
) {
  console.log("✅ Cloudinary configured");
} else {
  console.warn("⚠️  Cloudinary not configured. Image uploads will fail.");
}

// ============================================
// FOLDER STRUCTURE ON CLOUDINARY
// ============================================
export const FOLDERS = {
  products: "luxejewels/products",
  categories: "luxejewels/categories",
  collections: "luxejewels/collections",
  banners: "luxejewels/banners",
  avatars: "luxejewels/avatars",
  reviews: "luxejewels/reviews",
};

export default cloudinary;
