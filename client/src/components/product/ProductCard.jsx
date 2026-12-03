import { Link } from 'react-router-dom';
import { Heart, Star, ArrowRight } from 'lucide-react';
import { memo, useCallback } from 'react';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import OptimizedImage from '../common/OptimizedImage';
import toast from 'react-hot-toast';

// Every product is priced live from the chosen metal / size / stone, so the card
// sends shoppers to the product page to choose — it never adds a guessed variant.
const ProductCard = memo(({ product }) => {
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();

  const inWishlist = isInWishlist(product.id);
  const discount = Math.round(product.discount || 0);
  const finalPrice = Number(product.displayPrice) > 0 ? Number(product.displayPrice) : Number(product.basePrice) || 0;
  const comparePrice = product.compareAtPrice ? parseFloat(product.compareAtPrice) : null;
  const href = `/products/${product.slug}`;

  const handleWishlist = useCallback(async () => {
    if (!isAuthenticated) { toast.error('Please sign in to save pieces'); return; }
    try {
      if (inWishlist) { await removeFromWishlist(product.id); toast.success('Removed from wishlist'); }
      else { await addToWishlist(product.id); toast.success('Saved to wishlist'); }
    } catch {
      toast.error('Failed to update');
    }
  }, [isAuthenticated, inWishlist, addToWishlist, removeFromWishlist, product.id]);

  return (
    <article className="group glass-card overflow-hidden relative flex flex-col has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-gold-400">
      {/* IMAGE */}
      <Link to={href} className="relative block aspect-[4/5] overflow-hidden bg-obsidian-800" aria-label={product.name} tabIndex={-1}>
        <OptimizedImage
          src={product.images?.[0]?.url}
          alt={product.images?.[0]?.altText || product.name}
          width={500}
          className="w-full h-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60 group-hover:opacity-30 transition-opacity duration-500 pointer-events-none" />
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {discount > 0 && <span className="badge-ruby shadow-lg shadow-ruby-500/30">{discount}% Off</span>}
          {product.isNewArrival && <span className="badge-gold shadow-gold-glow">New</span>}
          {product.isBestSeller && <span className="badge-jade">Bestseller</span>}
        </div>
        {/* desktop: reveal on hover */}
        <span className="hidden lg:flex absolute inset-x-4 bottom-4 z-10 translate-y-[150%] group-hover:translate-y-0 group-focus-within:translate-y-0 transition-transform duration-500 ease-out btn-liquid-gold justify-center text-xs uppercase tracking-[0.2em] !py-3">
          Choose options <ArrowRight size={14} />
        </span>
      </Link>

      {/* wishlist sits outside the link so it is its own control */}
      <button
        type="button"
        onClick={handleWishlist}
        className="absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center z-20 backdrop-blur-xl transition-all duration-300 bg-black/55 border border-white/15 hover:scale-105"
        aria-label={inWishlist ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        aria-pressed={inWishlist}
      >
        <Heart size={16} strokeWidth={1.75} className={inWishlist ? 'fill-ruby-400 text-ruby-400' : 'text-white'} />
      </button>

      {/* INFO */}
      <div className="p-4 sm:p-5 relative flex flex-col flex-1">
        <div className="absolute top-0 left-5 right-5 h-px bg-gradient-to-r from-transparent via-gold-400/30 to-transparent" />
        <p className="text-[10px] uppercase tracking-[0.24em] text-gold-500 mb-1.5 font-medium truncate">{product.category?.name || 'Jewelry'}</p>
        <h3 className="font-serif text-base sm:text-lg text-obsidian-50 leading-snug mb-3 line-clamp-2 group-hover:text-gold-500 transition-colors duration-300">
          <Link to={href} className="focus:outline-none after:absolute after:inset-0 after:content-['']">{product.name}</Link>
        </h3>
        <div className="mt-auto flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            {product.livePricing && <span className="text-[10px] uppercase tracking-wider text-obsidian-300">From</span>}
            <span className="font-sans text-sm sm:text-base font-semibold tabular-nums text-gradient-gold">₹{Math.round(finalPrice).toLocaleString('en-IN')}</span>
            {comparePrice && comparePrice > finalPrice && (
              <span className="text-xs text-obsidian-400 line-through tabular-nums">₹{Math.round(comparePrice).toLocaleString('en-IN')}</span>
            )}
          </div>
          {product.rating > 0 && (
            <div className="flex items-center gap-1 shrink-0">
              <Star size={12} className="fill-gold-400 text-gold-400" />
              <span className="text-xs text-obsidian-300 font-medium tabular-nums">{product.rating.toFixed(1)}</span>
            </div>
          )}
        </div>
        {/* mobile: always visible */}
        <span className="lg:hidden mt-3 text-[11px] uppercase tracking-[0.18em] text-gold-500 font-semibold inline-flex items-center gap-1">Choose options <ArrowRight size={12} /></span>
      </div>
    </article>
  );
});

ProductCard.displayName = 'ProductCard';

export default ProductCard;
