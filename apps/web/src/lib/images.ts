// Image delivery: ask the image host for the size a slot needs, in a modern format.
// Cloudinary (uploads) and Unsplash (demo catalogue) can resize on the fly; other URLs are used as they are.

/** Widths offered to the browser; it picks one from `sizes` and the screen density. */
export const IMAGE_WIDTHS = [320, 480, 640, 800, 1080, 1280, 1600] as const;

const isCloudinary = (u: string) => /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(u);
const isUnsplash = (u: string) => u.startsWith('https://images.unsplash.com/');

/** Whether the host can resize this image. */
export const canResize = (url: string | null | undefined): url is string => !!url && (isCloudinary(url) || isUnsplash(url));

/** The image at `width` pixels wide (never upscaled), auto format and quality. */
export function imageUrl(url: string | null | undefined, width: number): string {
  if (!url) return '';
  const w = Math.round(width);
  if (isCloudinary(url)) {
    // replace a size we added before, rather than stacking another one
    const rest = url.split('/image/upload/')[1] ?? '';
    const clean = rest.replace(/^(?:[a-z]_[^/,]+(?:,[a-z]_[^/,]+)*\/)(?=v\d+\/|[^/]+\/)/, (seg) => (/(^|,)w_\d+/.test(seg) ? '' : seg));
    return url.replace(/\/image\/upload\/.*$/, `/image/upload/w_${w},c_limit,q_auto,f_auto/${clean}`);
  }
  if (isUnsplash(url)) {
    try {
      const u = new URL(url);
      u.searchParams.set('w', String(w));
      u.searchParams.set('q', '75');
      u.searchParams.set('auto', 'format');
      u.searchParams.set('fit', 'max');
      return u.href;
    } catch { return url; }
  }
  return url;
}

/** srcset from 320 px up to `max` (the widest the slot can need, about 2× its CSS width). */
export function imageSrcSet(url: string | null | undefined, max = 1600): string | undefined {
  if (!canResize(url)) return undefined;
  const widths = IMAGE_WIDTHS.filter((w) => w <= Math.max(320, max));
  return widths.map((w) => `${imageUrl(url, w)} ${w}w`).join(', ');
}
