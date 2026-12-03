import { useState } from 'react';
import { uploadService } from '../../services/uploadService';

const OptimizedImage = ({
  src,
  alt = '',
  width = 400,
  className = '',
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  priority = false,
  ...props
}) => {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  // ---------- Fallback: no src or load error ----------
  if (!src || error) {
    return (
      <div
        className={`relative flex items-center justify-center bg-obsidian-800/60 border border-white/5 ${className}`}
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="text-gold-400/30"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
        </svg>
      </div>
    );
  }

  // ---------- Cloudinary URL optimization ----------
  const optimizedSrc = uploadService.getOptimizedUrl(src, width);

  const srcSet = src.includes('cloudinary.com')
    ? [width, Math.round(width * 1.5), width * 2]
        .map((w) => {
          const rounded = Math.round(w);
          return `${uploadService.getOptimizedUrl(src, rounded)} ${rounded}w`;
        })
        .join(', ')
    : undefined;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Shimmer placeholder while loading */}
      {!loaded && (
        <div
          className="absolute inset-0 bg-obsidian-800/80 overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="absolute inset-0 animate-shimmer"
            style={{
              backgroundImage:
                'linear-gradient(90deg, transparent 0%, rgba(212,175,55,0.08) 50%, transparent 100%)',
              backgroundSize: '200% 100%',
            }}
          />
        </div>
      )}

      <img
        src={optimizedSrc}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchpriority={priority ? 'high' : 'auto'}
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
        className={`transition-opacity duration-500 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
        {...props}
      />
    </div>
  );
};

export default OptimizedImage;