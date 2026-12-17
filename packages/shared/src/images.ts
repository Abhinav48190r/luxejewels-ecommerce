// Gallery images of products and sets. Every image needs alt text: screen readers
// read it out and search engines index it, so it must describe the photo.

export const ALT_TEXT_MIN = 3;
export const ALT_TEXT_MAX = 150;
export const MAX_GALLERY_IMAGES = 10;

export interface GalleryImage {
  url: string;
  publicId: string | null;
  altText: string;
  isPrimary?: boolean;
}

const text = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

/** What is wrong with one image's alt text, or null. `n` is the image number the admin sees (from 1). */
export function altTextProblem(altText: unknown, n: number): string | null {
  const alt = text(altText);
  if (alt.length < ALT_TEXT_MIN) return `Image ${n} needs alt text: describe what the photo shows (at least ${ALT_TEXT_MIN} characters)`;
  if (alt.length > ALT_TEXT_MAX) return `Image ${n} alt text is too long (at most ${ALT_TEXT_MAX} characters)`;
  return null;
}

/** The first problem with a gallery, or null when it can be saved. */
export function galleryProblem(images: unknown): string | null {
  if (images == null) return null;
  if (!Array.isArray(images)) return "Images must be a list";
  if (images.length > MAX_GALLERY_IMAGES) return `At most ${MAX_GALLERY_IMAGES} images`;
  for (const [i, img] of images.entries()) {
    const n = i + 1;
    if (!img || typeof img !== "object" || !text((img as { url?: unknown }).url)) return `Image ${n} has no URL`;
    const problem = altTextProblem((img as { altText?: unknown }).altText, n);
    if (problem) return problem;
  }
  return null;
}

/** Trimmed copy of a gallery that passed galleryProblem. */
export function cleanGallery(images: unknown): GalleryImage[] {
  if (!Array.isArray(images)) return [];
  return images.map((img: { url: unknown; publicId?: unknown; altText: unknown; isPrimary?: unknown }) => ({
    url: text(img.url),
    publicId: text(img.publicId) || null,
    altText: text(img.altText),
    ...(typeof img.isPrimary === "boolean" ? { isPrimary: img.isPrimary } : {}),
  }));
}
