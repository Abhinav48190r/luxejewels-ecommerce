import { useState, useRef, useEffect } from 'react';
import { uploadService } from '../../services/uploadService';

// Motion/fit classes belong on the <img> only. Sizing/position classes go on the wrapper too,
// so the placeholder takes the same space (and a hover zoom isn't applied twice).
const IMG_ONLY = /^(?:[a-z-]+:)*(?:scale-|transition|duration-|ease-|object-|opacity-|rotate-|translate-)/;
const splitClasses = (className) => {
  const all = className.split(/\s+/).filter(Boolean);
  return { wrapper: all.filter((c) => !IMG_ONLY.test(c)).join(' '), img: all.join(' ') };
};

/**
 * @param {{ src: string, alt?: string, width?: number, className?: string, sizes?: string, priority?: boolean, style?: object, [key: string]: any }} props
 */
const OptimizedImage = ({
  src,
  alt = '',
  width = 400,
  className = '',
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  priority = false,
  style,
  ...props
}) => {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const imgRef = useRef(null);
  const cls = splitClasses(className);

  // reset when the picture changes; catch images that were already in the browser cache
  useEffect(() => {
    setError(false);
    setLoaded(!!imgRef.current?.complete && imgRef.current.naturalWidth > 0);
  }, [src]);

  if (!src || error) {
    return (
      <div className={`relative flex items-center justify-center bg-obsidian-800/60 border border-white/5 ${cls.wrapper}`} role={alt ? 'img' : undefined} aria-label={alt || undefined}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gold-400/30" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
        </svg>
      </div>
    );
  }

  // Cloudinary images get resized versions; other URLs are used as they are
  const optimizedSrc = uploadService.getOptimizedUrl(src, width);
  const srcSet = src.includes('cloudinary.com')
    ? [width, Math.round(width * 1.5), width * 2]
        .map((w) => `${uploadService.getOptimizedUrl(src, Math.round(w))} ${Math.round(w)}w`)
        .join(', ')
    : undefined;

  return (
    <div className={`relative overflow-hidden ${cls.wrapper}`}>
      {!loaded && (
        <div className="absolute inset-0 bg-obsidian-800/80 overflow-hidden" aria-hidden="true">
          <div className="absolute inset-0 animate-shimmer bg-shimmer" />
        </div>
      )}
      <img
        ref={imgRef}
        src={optimizedSrc}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchpriority={priority ? 'high' : 'auto'}
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
        className={cls.img}
        // fade in on load without overriding the caller's own transform transition (hover zoom)
        style={{ opacity: loaded ? 1 : 0, transition: 'opacity 0.5s ease, transform 1.2s cubic-bezier(0.16, 1, 0.3, 1)', ...style }}
        {...props}
      />
    </div>
  );
};

export default OptimizedImage;
