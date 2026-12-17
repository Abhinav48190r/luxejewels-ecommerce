import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Heart, Star, Plus, Truck } from 'lucide-react';
import { memo, useCallback, useState, Suspense } from 'react';
import lazyWithReload from '../../utils/lazyWithReload';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import OptimizedImage from '../common/OptimizedImage';
import { inr } from '../../utils/format';
import toast from 'react-hot-toast';

// loaded only when someone opens it
const QuickAddModal = lazyWithReload(() => import('./QuickAddModal'));

/** What a card needs from a listing row (other API fields are ignored). */
export interface CardProduct {
  id: string;
  slug: string;
  name: string;
  discount?: number | string | null;
  displayPrice?: number | string | null;
  basePrice?: number | string | null;
  compareAtPrice?: number | string | null;
  images?: { url?: string; altText?: string | null }[];
  image?: string | null;
  category?: { name?: string } | null;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  livePricing?: boolean;
  rating?: number;
  /** listing only: whether a piece is in stock now, made on order, or unavailable */
  stock?: 'ready' | 'made-to-order' | 'out';
}

// Card → Quick Add (metal / colour / size / qty) or the product page for everything else.
const ProductCard = memo(({ product }: { product: CardProduct }) => {
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [quickOpen, setQuickOpen] = useState(false);

  const inWishlist = isInWishlist(product.id);
  const discount = Math.round(Number(product.discount) || 0);
  const out = product.stock === 'out';
  const finalPrice = Number(product.displayPrice) > 0 ? Number(product.displayPrice) : Number(product.basePrice) || 0;
  const comparePrice = product.compareAtPrice ? parseFloat(String(product.compareAtPrice)) : null;
  const href = `/products/${product.slug}`;
  const image = product.images?.[0]?.url || product.image;

  const handleWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      toast('Sign in to save pieces to your wishlist', { icon: '♡' });
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    const r = inWishlist ? await removeFromWishlist(product.id) : await addToWishlist(product.id);
    if (r?.success === false) toast.error(r.message || 'Could not update your wishlist');
    else toast.success(inWishlist ? 'Removed from wishlist' : 'Saved to wishlist');
  }, [isAuthenticated, inWishlist, addToWishlist, removeFromWishlist, product.id, navigate, location]);

  return (
    <article className="group glass-card overflow-hidden relative isolate flex flex-col has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-gold-400">
      {/* IMAGE */}
      <Link to={href} className="relative block aspect-[4/5] overflow-hidden bg-obsidian-800" aria-label={product.name} tabIndex={-1}>
        <OptimizedImage
          src={image || ''}
          alt={product.images?.[0]?.altText || product.name}
          width={500}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
        />
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {discount > 0 && <span className="badge-ruby bg-obsidian-950">{discount}% off</span>}
          {product.isNewArrival && <span className="badge-gold bg-obsidian-950">New</span>}
          {product.isBestSeller && <span className="badge-jade bg-obsidian-950">Bestseller</span>}
        </div>
        {product.stock === 'ready' && (
          <span className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 text-[#0C0A09] text-xs font-medium shadow-sm">
            <Truck size={12} aria-hidden="true" /> Ready to ship
          </span>
        )}
        {out && (
          <span className="absolute inset-x-0 bottom-0 z-10 py-2 text-center text-xs font-semibold uppercase tracking-[0.12em] bg-obsidian-950/85 text-obsidian-50">
            Out of stock
          </span>
        )}
      </Link>

      {/* wishlist — its own control, clearly visible on any photo */}
      <button
        type="button"
        onClick={handleWishlist}
        className="absolute top-2 right-2 z-20 w-11 h-11 rounded-full flex items-center justify-center bg-white/95 text-[#0C0A09] shadow-sm hover:bg-white"
        aria-label={inWishlist ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        aria-pressed={inWishlist}
        title={inWishlist ? 'Saved' : 'Save'}
      >
        <Heart size={17} strokeWidth={1.75} className={inWishlist ? 'fill-ruby-600 text-ruby-600' : ''} />
      </button>

      {/* INFO */}
      <div className="p-4 sm:p-5 flex flex-col flex-1">
        <p className="text-xs uppercase tracking-[0.08em] text-obsidian-400 mb-1.5 font-medium line-clamp-2">{product.category?.name || 'Jewellery'}</p>
        <h3 className="text-[15px] sm:text-base font-semibold text-obsidian-50 leading-snug mb-3 line-clamp-2 tracking-[-0.01em]">
          <Link to={href} className="focus:outline-none after:absolute after:inset-0 after:content-[''] hover:underline underline-offset-4">{product.name}</Link>
        </h3>
        <div className="mt-auto flex items-end justify-between gap-2">
          <div className="min-w-0">
            {product.livePricing && <span className="block text-xs text-obsidian-400">From</span>}
            <span className="text-base sm:text-lg font-bold tabular-nums text-obsidian-50">{inr(Math.round(finalPrice))}</span>
            {comparePrice && comparePrice > finalPrice && (
              <span className="ml-1.5 text-xs text-obsidian-400 line-through tabular-nums">{inr(Math.round(comparePrice))}</span>
            )}
          </div>
          {(product.rating ?? 0) > 0 && (
            <span className="flex items-center gap-1 shrink-0 text-xs text-obsidian-300 tabular-nums">
              <Star size={12} className="fill-gold-400 text-gold-400" aria-hidden="true" />
              {(product.rating ?? 0).toFixed(1)}
            </span>
          )}
        </div>
        {/* sits above the stretched link so it opens the popup, not the page */}
        {out ? (
          <Link to={href} className="btn-glass relative z-10 mt-4 w-full !px-3 !py-2.5 text-[13px] whitespace-nowrap justify-center" aria-label={`${product.name} is out of stock, see details`}>
            See details
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            className="btn-liquid-gold relative z-10 mt-4 w-full !px-3 !py-2.5 text-[13px] whitespace-nowrap"
            aria-label={`Add ${product.name} to bag`}
          >
            <Plus size={15} /> Add to bag
          </button>
        )}
      </div>

      {quickOpen && (
        <Suspense fallback={null}>
          <QuickAddModal slug={product.slug} isOpen={quickOpen} onClose={() => setQuickOpen(false)} />
        </Suspense>
      )}
    </article>
  );
});

ProductCard.displayName = 'ProductCard';

export default ProductCard;
