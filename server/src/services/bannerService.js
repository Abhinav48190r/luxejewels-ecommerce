import prisma from "../config/database.js";
import { deleteFromCloudinary } from "../middleware/upload.js";

class BannerService {
  async getBanners(position = null) {
    const where = { isActive: true };
    if (position) where.position = position;

    return await prisma.banner.findMany({
      where,
      orderBy: { sortOrder: "asc" },
    });
  }

  async getAllBanners() {
    return await prisma.banner.findMany({
      orderBy: [{ position: "asc" }, { sortOrder: "asc" }],
    });
  }

  async getBannerById(id) {
    const banner = await prisma.banner.findUnique({ where: { id } });
    if (!banner) throw new Error("Banner not found");
    return banner;
  }

  async createBanner(data) {
    return await prisma.banner.create({ data });
  }

  async updateBanner(id, data) {
    const banner = await prisma.banner.findUnique({ where: { id } });
    if (!banner) throw new Error("Banner not found");

    // If image is being replaced, delete the old one from Cloudinary
    if (data.image && banner.publicId && data.publicId !== banner.publicId) {
      await deleteFromCloudinary(banner.publicId);
    }

    // Only pick valid fields to prevent mass assignment
    const updateData = {};
    const allowedFields = [
      "title",
      "subtitle",
      "description",
      "image",
      "publicId",
      "link",
      "buttonText",
      "position",
      "sortOrder",
      "isActive",
    ];
    allowedFields.forEach((field) => {
      if (data[field] !== undefined) updateData[field] = data[field];
    });

    return await prisma.banner.update({ where: { id }, data: updateData });
  }

  async deleteBanner(id) {
    const banner = await prisma.banner.findUnique({ where: { id } });
    if (!banner) throw new Error("Banner not found");

    // Delete image from Cloudinary
    if (banner.publicId) {
      await deleteFromCloudinary(banner.publicId);
    }

    return await prisma.banner.delete({ where: { id } });
  }
}

export default new BannerService();
