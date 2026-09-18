import { Link } from 'react-router-dom';
import { Heart, Star, ShoppingBag } from 'lucide-react';
import { memo, useCallback, useState } from 'react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import OptimizedImage from '../common/OptimizedImage';
import toast from 'react-hot-toast';

const ProductCard = memo(({ product }) => {
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  const inWishlist = isInWishlist(product.id);
  const discount = Math.round(product.discount || 0);
  const basePrice = parseFloat(product.basePrice || 0);
  const comparePrice = product.compareAtPrice
    ? parseFloat(product.compareAtPrice)
    : null;

  // Final price = base + 10% making + 3% GST
  const makingCharges = basePrice * 0.1;
  const subtotal = basePrice + makingCharges;
  const gst = subtotal * 0.03;
  const finalPrice = subtotal + gst;

  // ============================================
  // ADD TO CART — memoized
  // ============================================
  const handleAddToCart = useCallback(
    async (e) => {
      e.preventDefault();
      e.stopPropagation();

      if (!isAuthenticated) {
        toast.error('Please sign in to add items');
        return;
      }

      setIsAddingToCart(true);

      try {
        const variant = product.variants?.[0];
        const result = await addToCart(product.id, variant?.id || null, 1);

        if (result.success) toast.success('Added to bag');
        else toast.error(result.message);
      } catch {
        toast.error('Failed to add');
      } finally {
        setIsAddingToCart(false);
      }
    },
    [isAuthenticated, addToCart, product.id, product.variants]
  );

  // ============================================
  // WISHLIST TOGGLE — memoized
  // ============================================
  const handleWishlist = useCallback(
    async (e) => {
      e.preventDefault();
      e.stopPropagation();

      if (!isAuthenticated) {
        toast.error('Please sign in');
        return;
      }

      try {
        if (inWishlist) {
          await removeFromWishlist(product.id);
          toast.success('Removed from wishlist');
        } else {
          await addToWishlist(product.id);
          toast.success('Saved to wishlist');
        }
      } catch {
        toast.error('Failed to update');
      }
    },
    [isAuthenticated, inWishlist, addToWishlist, removeFromWishlist, product.id]
  );

  return (
    <Link
      to={`/products/${product.slug}`}
      className="group block bg-white overflow-hidden transition-all duration-500 hover:shadow-lux"
    >
      {/* ============================================ */}
      {/* IMAGE */}
      {/* ============================================ */}
      <div className="relative aspect-[4/5] overflow-hidden bg-ivory-200">
        <OptimizedImage
          src={product.images?.[0]?.url}
          alt={product.images?.[0]?.altText || product.name}
          width={500}
          className="w-full h-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
        />

        {/* Badges */}
        <div className="absolute top-4 left-4 flex flex-col gap-2 z-10">
          {discount > 0 && (
            <span className="bg-ink-900 text-ivory-100 text-[10px] font-semibold uppercase tracking-[0.15em] px-3 py-1.5">
              {discount}% Off
            </span>
          )}

          {product.isNewArrival && (
            <span className="bg-gold-500 text-white text-[10px] font-semibold uppercase tracking-[0.15em] px-3 py-1.5">
              New
            </span>
          )}

          {product.isBestSeller && (
            <span className="bg-blush-400 text-white text-[10px] font-semibold uppercase tracking-[0.15em] px-3 py-1.5">
              Bestseller
            </span>
          )}
        </div>

        {/* Wishlist button */}
        <button
          onClick={handleWishlist}
          className="absolute top-4 right-4 w-10 h-10 bg-white/95 backdrop-blur-sm flex items-center justify-center shadow-lux-sm hover:bg-white transition-all duration-300 z-10"
          aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart
            size={16}
            strokeWidth={1.75}
            className={
              inWishlist ? 'fill-blush-500 text-blush-500' : 'text-ink-700'
            }
          />
        </button>

        {/* Hover CTA */}
        <div className="absolute inset-x-0 bottom-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out">
          <button
            onClick={handleAddToCart}
            disabled={isAddingToCart}
            className="w-full bg-ivory-100 text-ink-900 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] hover:bg-ink-900 hover:text-ivory-100 disabled:opacity-70 transition-colors duration-300 flex items-center justify-center gap-2"
          >
            <ShoppingBag size={14} />
            {isAddingToCart ? 'Adding...' : 'Add to Bag'}
          </button>
        </div>
      </div>

      {/* ============================================ */}
      {/* INFO */}
      {/* ============================================ */}
      <div className="p-5">
        <p className="text-[10px] uppercase tracking-[0.24em] text-taupe-400 mb-2">
          {product.category?.name || 'Jewelry'}
        </p>

        <h3 className="font-serif text-lg text-ink-900 leading-snug mb-3 line-clamp-2 group-hover:text-gold-600 transition-colors duration-300">
          {product.name}
        </h3>

        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="font-sans text-base font-semibold tabular-nums text-ink-900">
              ₹{Math.round(finalPrice).toLocaleString('en-IN')}
            </span>

            {comparePrice && comparePrice > basePrice && (
              <span className="text-xs text-taupe-400 line-through tabular-nums">
                ₹{Math.round(comparePrice).toLocaleString('en-IN')}
              </span>
            )}
          </div>

          {product.rating > 0 && (
            <div className="flex items-center gap-1">
              <Star size={12} className="fill-gold-400 text-gold-400" />
              <span className="text-xs text-taupe-500 font-medium tabular-nums">
                {product.rating.toFixed(1)}
              </span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
});

ProductCard.displayName = 'ProductCard';

export default ProductCard;