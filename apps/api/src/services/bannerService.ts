import { bannerBodySchema, bannerUpdateSchema, BANNER_POSITIONS, type BannerBody } from "@luxe/shared/catalogue";

const isPosition = (p: unknown): p is NonNullable<BannerBody["position"]> => (BANNER_POSITIONS as readonly unknown[]).includes(p);
import { bannerRepository as repo } from "../repositories/catalogueRepository.ts";
import { parseBody } from "../lib/validate.ts";
import { notFound } from "../lib/errors.ts";
import { deleteFromCloudinary } from "../middleware/upload.js";

async function mustFind(id: string) {
  const banner = await repo.findById(id);
  if (!banner) throw notFound("Banner not found");
  return banner;
}

const bannerService = {
  // an unknown ?position= simply returns no banners instead of a database error
  getBanners: (position: unknown = null) => (position && !isPosition(position) ? Promise.resolve([]) : repo.listActive(isPosition(position) ? position : undefined)),
  getAllBanners: () => repo.listAll(),
  getBannerById: mustFind,

  createBanner: (body: unknown) => repo.create(parseBody(bannerBodySchema, body)),

  async updateBanner(id: string, body: unknown) {
    const data = parseBody(bannerUpdateSchema, body);
    const banner = await mustFind(id);
    // replacing the image: remove the old file from Cloudinary
    if (data.image && banner.publicId && data.publicId !== banner.publicId) await deleteFromCloudinary(banner.publicId);
    return repo.update(id, data);
  },

  async deleteBanner(id: string) {
    const banner = await mustFind(id);
    if (banner.publicId) await deleteFromCloudinary(banner.publicId);
    return repo.remove(id);
  },
};

export default bannerService;
