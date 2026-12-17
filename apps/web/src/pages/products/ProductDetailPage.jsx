import { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { productService } from '../../services/productService';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import ProductCard from '../../components/product/ProductCard';
import ReviewsSection from '../../components/reviews/ReviewsSection';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import Breadcrumb from '../../components/common/Breadcrumb';
import {
  ShoppingBag, Heart, Star, Truck, Shield, Award, RefreshCcw,
  Minus, Plus, ChevronLeft, ChevronRight, ZoomIn, X, Check,
  Diamond, Gem, FileCheck, Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useLiveQuote, ProductOptionPicker, LivePriceCard } from '../../components/product/LivePricing';
import SizeGuideModal, { guideKindFor } from '../../components/common/SizeGuideModal';
import RecentlyViewed from '../../components/product/RecentlyViewed';
import RateWatch from '../../components/product/RateWatch';
import Modal from '../../components/common/Modal';
import RingSizer from '../../components/product/RingSizer';
import TryOn from '../../components/product/TryOn';
import { Ruler, Camera } from 'lucide-react';
import { inr } from '../../utils/format';
import { addRecent } from '../../utils/recentlyViewed';
import { useSeo } from '../../hooks/useSeo';

const ProductDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [activeTab, setActiveTab] = useState('description');
  const [showZoom, setShowZoom] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [showSizer, setShowSizer] = useState(false);
  const [showTryOn, setShowTryOn] = useState(false);
  const touchX = useRef(null);
  // products made with the new pricing engine: customer picks metal/colour/size/stone, server prices it
  // Product structured data from what the page actually shows (live price, stock, reviews)
  const seoPrice = product ? Math.round(Number(product.pricing?.quote?.total || product.pricing?.from || product.displayPrice || product.basePrice) || 0) : 0;
  useSeo(product ? {
    title: product.name,
    description: product.shortDescription || product.description,
    image: product.images?.[0]?.url,
    type: 'product',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      image: (product.images || []).slice(0, 4).map((i) => i.url),
      description: String(product.shortDescription || product.description || '').slice(0, 500),
      sku: product.variants?.[0]?.sku || product.slug,
      brand: { '@type': 'Brand', name: 'LuxeJewels' },
      category: product.category?.name,
      offers: { '@type': 'Offer', priceCurrency: 'INR', price: seoPrice || undefined, availability: product.isActive === false ? 'https://schema.org/Discontinued' : 'https://schema.org/InStock', url: window.location.href },
      ...(product.reviewCount > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: product.rating, reviewCount: product.reviewCount } } : {}),
    },
  } : { title: 'Jewellery' });
  const live = useLiveQuote({ productId: product?.pricing ? product.id : null, initialQuote: product?.pricing?.quote || null });

  useEffect(() => {
    loadProduct();
  }, [slug]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  const loadProduct = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await productService.getProductBySlug(slug);
      if (response.success) {
        setProduct(response.data);
        const d = response.data;
        addRecent({ type: 'product', slug: d.slug, name: d.name, image: d.images?.[0]?.url, price: d.pricing?.from || d.basePrice, label: d.category?.name });
        if (response.data.variants?.length > 0) {
          setSelectedVariant(response.data.variants[0]);
        }
      } else {
        setError(response.message);
      }
    } catch (err) {
      setError('Failed to load product');
    } finally {
      setLoading(false);
    }
  };

  // guests can shop too — the bag lives in the browser until they sign in to pay
  const handleAddToCart = async (openBag = true) => {
    setIsAddingToCart(true);
    try {
      const result = product.pricing
        ? await addToCart(product.id, null, quantity, null, live.quote?.selection || live.sel, { openBag })
        : await addToCart(product.id, selectedVariant?.id || null, quantity, null, null, { openBag });
      if (result.success) { if (!openBag) toast.success('Added to bag'); }
      else toast.error(result.message);
      return !!result.success;
    } catch {
      toast.error('Failed to add');
      return false;
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (await handleAddToCart(false)) navigate('/checkout');
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      toast.error('Please sign in');
      navigate('/login', { state: { from: window.location.pathname } });
      return;
    }
    try {
      if (isInWishlist(product.id)) {
        await removeFromWishlist(product.id);
        toast.success('Removed from wishlist');
      } else {
        await addToWishlist(product.id);
        toast.success('Saved to wishlist');
      }
    } catch {
      toast.error('Failed to update');
    }
  };

  useEffect(() => {
    if (!showZoom) return undefined;
    const onKey = (e) => e.key === 'Escape' && setShowZoom(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [showZoom]);

  const activeBreakdownRaw =
    selectedVariant?.priceBreakdown || product?.priceBreakdown;

  const activeBreakdown = useMemo(() => {
    if (!activeBreakdownRaw) return null;
    return {
      ...activeBreakdownRaw,
      lineTotal: parseFloat(
        ((activeBreakdownRaw.unitTotal || 0) * quantity).toFixed(2),
      ),
      quantity,
    };
  }, [activeBreakdownRaw, quantity]);

  const discountPct = useMemo(() => {
    if (
      !activeBreakdown ||
      !activeBreakdown.subtotal ||
      activeBreakdown.discount <= 0
    )
      return 0;
    return Math.round(
      (activeBreakdown.discount / activeBreakdown.subtotal) * 100,
    );
  }, [activeBreakdown]);

  // 🆕 Stones table data (from product.stones)
  const stones = product?.stones || [];
  const hasStones = stones.length > 0;
  const totalStoneCarat = useMemo(
    () =>
      stones.reduce(
        (sum, s) =>
          sum + (parseFloat(s.totalCarat) || parseFloat(s.caratPerStone) * s.stoneCount || 0),
        0,
      ),
    [stones],
  );
  const totalStoneCount = useMemo(
    () => stones.reduce((sum, s) => sum + (parseInt(s.stoneCount) || 1), 0),
    [stones],
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container-lux py-20">
        <ErrorState
          title="Not found"
          message={error || 'This piece is no longer available.'}
          onRetry={loadProduct}
        />
      </div>
    );
  }

  const discount = Math.round(product.discount || 0);
  const inWishlist = isInWishlist(product.id);

  const formatINR = (n) =>
    parseFloat(n || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const fmtInt = (n) => Math.round(parseFloat(n) || 0).toLocaleString('en-IN');

  return (
    <div className="relative">
      <div
        className="glow-orb w-[600px] h-[600px] bg-gold-500/8 top-0 -right-40"
        aria-hidden="true"
      />

      <div className="container-lux pt-8 pb-28 lg:py-12 relative">
        <Breadcrumb
          items={[
            { label: 'Home', link: '/' },
            { label: 'Jewellery', link: '/products' },
            ...(product.category ? [{ label: product.category.name, link: `/products?category=${product.category.slug}` }] : []),
            { label: product.name },
          ]}
        />

        <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 mt-8">
          {/* GALLERY */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            <div
              className="relative aspect-square glass-card !p-0 overflow-hidden rounded-3xl group"
              onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
              onTouchEnd={(e) => {
                const n = product.images?.length || 0;
                if (touchX.current === null || n < 2) return;
                const dx = e.changedTouches[0].clientX - touchX.current;
                if (Math.abs(dx) > 40) setSelectedImage((i) => (dx < 0 ? (i + 1) % n : (i - 1 + n) % n));
                touchX.current = null;
              }}
            >
              <img
                src={
                  product.images?.[selectedImage]?.url ||
                  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1" fill="%231a1a1a"/></svg>'
                }
                alt={product.images?.[selectedImage]?.altText || product.name}
                className="w-full h-full object-cover"
              />

              {discount > 0 && (
                <div className="absolute top-5 left-5">
                  <span className="badge-ruby">{discount}% Off</span>
                </div>
              )}

              <button
                onClick={() => setShowZoom(true)}
                className="media-btn absolute top-5 right-5 w-11 h-11 rounded-full flex items-center justify-center opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-300"
                
                aria-label="Zoom"
              >
                <ZoomIn size={16} className="text-white" />
              </button>

              {product.images?.length > 1 && (
                <>
                  <button
                    onClick={() =>
                      setSelectedImage(
                        (i) =>
                          (i - 1 + product.images.length) %
                          product.images.length,
                      )
                    }
                    className="media-btn absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-300"
                    
                    aria-label="Previous image"
                  >
                    <ChevronLeft size={18} className="text-white" />
                  </button>
                  <button
                    onClick={() =>
                      setSelectedImage(
                        (i) => (i + 1) % product.images.length,
                      )
                    }
                    className="media-btn absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-300"
                    
                    aria-label="Next image"
                  >
                    <ChevronRight size={18} className="text-white" />
                  </button>
                </>
              )}
            </div>

            {product.images?.length > 1 && (
              <div className="flex gap-3 mt-4 overflow-x-auto no-scrollbar">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(i)}
                    aria-label={`Show image ${i + 1}`}
                    className={`flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                      selectedImage === i
                        ? 'border-gold-400 shadow-gold-glow'
                        : 'border-obsidian-700/30 hover:border-gold-400/50'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* INFO */}
          <div>
            <Link
              to={product.category ? `/products?category=${product.category.slug}` : '/products'}
              className="text-xs uppercase tracking-[0.28em] text-gold-500 hover:text-gold-400 font-semibold transition-colors"
            >
              {product.category?.name || 'Jewellery'}
            </Link>

            <h1 className="font-serif text-4xl lg:text-5xl xl:text-6xl font-bold text-obsidian-50 mt-3 leading-[1.05]">
              {product.name}
            </h1>

            {product.shortDescription && (
              <p className="text-obsidian-300 mt-5 leading-relaxed">
                {product.shortDescription}
              </p>
            )}

            <div className="flex items-center gap-6 mt-6 pb-6 border-b border-obsidian-700/30">
              {product.rating > 0 && (
                <div className="flex items-center gap-2">
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={14}
                        className={
                          s <= Math.round(product.rating)
                            ? 'fill-gold-400 text-gold-400'
                            : 'text-obsidian-600'
                        }
                      />
                    ))}
                  </div>
                  <span className="text-xs text-obsidian-400">
                    {product.rating.toFixed(1)} ({product.reviews?.length || 0})
                  </span>
                </div>
              )}
              {!product.pricing && selectedVariant?.sku && (
                <span className="text-xs font-mono text-obsidian-400">
                  SKU: {selectedVariant.sku}
                </span>
              )}
            </div>

            {/* LIVE PRICING (new engine) */}
            {product.pricing && (
              <>
                <div className="py-8">
                  <LivePriceCard quote={live.quote} loading={live.loading} error={live.error} quantity={quantity} from={product.pricing.from} note={live.quote?.stock === 'ready' && live.quote?.inStock ? 'In stock' : 'Made to order'} />
                </div>
                <div className="py-6 border-t border-obsidian-700/30">
                  <ProductOptionPicker options={product.pricing.options} sel={live.sel} resolved={live.quote?.selection} onChange={live.setSel} onSizeGuide={guideKindFor(product.pricing.options.cat) ? () => setShowSizeGuide(true) : undefined} />
                </div>
                {/* find my size + photo try-on */}
                <div className="pb-6 flex flex-wrap gap-2">
                  {guideKindFor(product.pricing.options.cat) === 'ring' && (
                    <button type="button" onClick={() => setShowSizer(true)} className="btn-glass !py-2.5"><Ruler size={15} /> Find my ring size</button>
                  )}
                  <button type="button" onClick={() => setShowTryOn(true)} className="btn-glass !py-2.5"><Camera size={15} /> Try it on with a photo</button>
                </div>
                <div className="py-6 border-t border-obsidian-700/30">
                  <RateWatch product={product} quote={live.quote} metalId={String(live.quote?.selection?.v || 'gold').split(':')[0]} />
                </div>
              </>
            )}

            {/* PRICE BLOCK */}
            {!product.pricing && (<>
            <div className="py-8">
              <div className="glass-card p-6">
                {activeBreakdown ? (
                  <>
                    <div className="flex items-baseline gap-4 flex-wrap">
                      <span className="font-serif text-4xl md:text-5xl font-bold text-gradient-gold tabular-nums">
                        ₹
                        {Math.round(
                          activeBreakdown.unitTotal,
                        ).toLocaleString('en-IN')}
                      </span>
                      {product.compareAtPrice &&
                        parseFloat(product.compareAtPrice) >
                          activeBreakdown.unitTotal && (
                          <span className="text-lg text-obsidian-500 line-through tabular-nums">
                            ₹
                            {Math.round(
                              parseFloat(product.compareAtPrice),
                            ).toLocaleString('en-IN')}
                          </span>
                        )}
                    </div>
                    <p className="text-xs text-obsidian-500 mt-2">
                      Inclusive of all taxes · Per piece
                    </p>

                    <div className="mt-6 pt-4 border-t border-obsidian-700/30 space-y-2 text-xs text-obsidian-400">
                      <div className="flex justify-between">
                        <span>Metal & wastage</span>
                        <span className="text-obsidian-100 tabular-nums">
                          ₹{formatINR(activeBreakdown.metal)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Making charges</span>
                        <span className="text-obsidian-100 tabular-nums">
                          ₹{formatINR(activeBreakdown.making)}
                        </span>
                      </div>
                      {activeBreakdown.stones > 0 && (
                        <div className="flex justify-between">
                          <span>Stones</span>
                          <span className="text-obsidian-100 tabular-nums">
                            ₹{formatINR(activeBreakdown.stones)}
                          </span>
                        </div>
                      )}
                      {activeBreakdown.hallmarking > 0 && (
                        <div className="flex justify-between">
                          <span>Hallmarking</span>
                          <span className="text-obsidian-100 tabular-nums">
                            ₹{formatINR(activeBreakdown.hallmarking)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between pt-3 mt-3 border-t border-obsidian-700/30 font-medium">
                        <span className="text-obsidian-300">Subtotal</span>
                        <span className="text-obsidian-50 tabular-nums">
                          ₹{formatINR(activeBreakdown.subtotal)}
                        </span>
                      </div>
                      {activeBreakdown.discount > 0 && (
                        <div className="flex justify-between text-jade-400">
                          <span>
                            Discount
                            {discountPct > 0 && (
                              <span className="ml-1 opacity-80">
                                ({discountPct}%)
                              </span>
                            )}
                          </span>
                          <span className="tabular-nums">
                            − ₹{formatINR(activeBreakdown.discount)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>GST (3%)</span>
                        <span className="text-obsidian-100 tabular-nums">
                          ₹{formatINR(activeBreakdown.gst)}
                        </span>
                      </div>

                      <div className="flex justify-between pt-3 mt-3 border-t border-obsidian-700/30 font-medium text-sm">
                        <span className="text-obsidian-200">Unit price</span>
                        <span className="text-obsidian-50 tabular-nums">
                          ₹{formatINR(activeBreakdown.unitTotal)}
                        </span>
                      </div>

                      {quantity > 1 && (
                        <div className="flex justify-between pt-2 mt-2 border-t border-obsidian-700/30 font-serif text-base font-semibold">
                          <span className="text-obsidian-50">
                            Total ({quantity}{' '}
                            {quantity === 1 ? 'piece' : 'pieces'})
                          </span>
                          <span className="text-gradient-gold tabular-nums">
                            ₹{formatINR(activeBreakdown.lineTotal)}
                          </span>
                        </div>
                      )}
                    </div>

                    {product.currentRate && (
                      <div className="mt-4 pt-4 border-t border-obsidian-700/30 text-xs text-obsidian-500 flex items-center gap-2">
                        <Sparkles size={10} className="text-gold-500" />
                        Live rate: {product.currentRate.purity}{' '}
                        {product.currentRate.metalType} · ₹
                        {product.currentRate.effectiveRate.toFixed(2)}/g
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex items-baseline gap-4">
                      <span className="font-serif text-4xl md:text-5xl font-bold text-gradient-gold">
                        ₹
                        {Math.round(
                          parseFloat(
                            selectedVariant?.price || product.basePrice || 0,
                          ),
                        ).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="text-xs text-obsidian-500 mt-2">
                      Inclusive of all taxes
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Variants */}
            {product.variants?.length > 0 && (
              <div className="py-6 border-t border-obsidian-700/30">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-500">
                    {product.variants[0]?.size ? 'Size' : 'Option'}
                  </h3>
                  <button type="button" onClick={() => setShowSizeGuide(true)} className="text-xs uppercase tracking-[0.2em] text-gold-500 hover:text-gold-400 font-semibold transition-colors">
                    Size Guide
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    const isOut = variant.stockQuantity === 0;
                    return (
                      <button
                        key={variant.id}
                        onClick={() => setSelectedVariant(variant)}
                        disabled={isOut}
                        className={`min-w-[52px] px-5 py-3 text-sm font-medium rounded-xl border transition-all duration-300 ${
                          isSelected
                            ? 'border-gold-400 bg-gold-400/15 text-gold-600 shadow-gold-glow'
                            : 'border-obsidian-700/40 text-obsidian-200 hover:border-gold-400/60 hover:bg-gold-400/5'
                        } ${
                          isOut
                            ? 'opacity-30 line-through cursor-not-allowed'
                            : ''
                        }`}
                      >
                        {variant.size || variant.sku}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            </>)}

            {/* Quantity */}
            <div className="py-6 border-t border-obsidian-700/30">
              <h3 className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-500 mb-4">
                Quantity
              </h3>
              <div className="flex items-center gap-6">
                <div className="flex items-center rounded-xl border border-obsidian-700/40 bg-obsidian-700/20">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    className="w-12 h-12 flex items-center justify-center text-obsidian-200 hover:text-gold-500 transition-colors disabled:opacity-30"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="w-14 text-center font-medium text-obsidian-50 tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity(quantity + 1)}
                    disabled={
                      product.pricing ? quantity >= 10 : selectedVariant?.stockQuantity != null &&
                      quantity >= selectedVariant.stockQuantity
                    }
                    className="w-12 h-12 flex items-center justify-center text-obsidian-200 hover:text-gold-500 transition-colors disabled:opacity-30"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                {selectedVariant && !product.pricing && (
                  <p className="text-xs">
                    {selectedVariant.stockQuantity > 10 ? (
                      <span className="flex items-center gap-1.5 text-jade-500">
                        <Check size={12} /> In Stock
                      </span>
                    ) : selectedVariant.stockQuantity > 0 ? (
                      <span className="text-gold-500">
                        Only {selectedVariant.stockQuantity} left
                      </span>
                    ) : (
                      <span className="text-ruby-500">Out of Stock</span>
                    )}
                  </p>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="py-8 space-y-3">
              <button
                onClick={() => handleAddToCart()}
                disabled={
                  isAddingToCart || (product.pricing ? !live.quote || live.loading || live.quote.missing || live.quote.offered === false : selectedVariant?.stockQuantity === 0)
                }
                className="w-full btn-liquid-gold justify-center !py-4"
              >
                <ShoppingBag size={18} />
                {isAddingToCart ? 'Adding...' : 'Add to Bag'}
              </button>

              <div className="flex gap-3">
                <button
                  onClick={handleBuyNow}
                  disabled={product.pricing ? !live.quote || live.loading || live.quote.missing || live.quote.offered === false : selectedVariant?.stockQuantity === 0}
                  className="flex-1 btn-glass justify-center !py-4"
                >
                  Buy Now
                </button>
                <button
                  onClick={handleWishlist}
                  className={`w-14 h-14 flex items-center justify-center rounded-2xl border transition-all duration-300 ${
                    inWishlist
                      ? 'border-ruby-400/60 bg-ruby-500/10'
                      : 'border-obsidian-700/40 bg-obsidian-700/20 hover:border-ruby-400/60 hover:bg-ruby-500/5'
                  }`}
                  aria-label="Wishlist"
                >
                  <Heart
                    size={18}
                    strokeWidth={1.75}
                    className={
                      inWishlist
                        ? 'fill-ruby-400 text-ruby-400'
                        : 'text-obsidian-200'
                    }
                  />
                </button>
              </div>
            </div>

            {/* Trust Grid */}
            <div className="grid grid-cols-2 gap-3 py-6">
              {[
                { icon: Truck, text: 'Complimentary Shipping' },
                { icon: Shield, text: 'Secure Payment' },
                { icon: Award, text: 'Certified Authentic' },
                { icon: RefreshCcw, text: '30-Day Returns' },
              ].map(({ icon: Icon, text }) => (
                <div
                  key={text}
                  className="flex items-center gap-3 text-xs text-obsidian-300 p-3 rounded-xl border border-obsidian-700/30 bg-obsidian-700/10"
                >
                  <Icon
                    size={16}
                    className="text-gold-400 flex-shrink-0"
                    strokeWidth={1.75}
                  />
                  {text}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* TABS */}
        <div className="mt-24 pt-12 border-t border-obsidian-700/30">
          <div className="flex overflow-x-auto no-scrollbar gap-1 mb-10">
            {[
              { key: 'description', label: 'Description' },
              { key: 'specifications', label: 'Details' },
              { key: 'certification', label: 'Certification' },
              {
                key: 'reviews',
                label: `Reviews (${product.reviews?.length || 0})`,
              },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-6 py-3 text-xs uppercase tracking-[0.24em] font-semibold whitespace-nowrap rounded-full transition-all duration-300 ${
                  activeTab === tab.key
                    ? 'bg-gold-400/15 text-gold-600 border border-gold-400/50 shadow-gold-glow'
                    : 'text-obsidian-400 hover:text-obsidian-100 border border-transparent hover:border-obsidian-700/40'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="max-w-4xl">
            {activeTab === 'description' && (
              <div className="space-y-8">
                <p className="text-obsidian-200 leading-[1.9] text-base">
                  {product.description}
                </p>

                {product.careInstructions && (
                  <div className="glass-card p-8 border-l-2 !border-l-gold-400">
                    <h4 className="text-xs uppercase tracking-[0.24em] font-semibold text-gold-500 mb-3">
                      Care Instructions
                    </h4>
                    <p className="text-sm text-obsidian-300 leading-relaxed">
                      {product.careInstructions}
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'specifications' && product.pricing && (
              <div className="space-y-10">
                <SpecBlock icon={Gem} title="Metal (as selected)">
                  {(() => {
                    const sel = live.quote?.selection || {};
                    const m = product.pricing.options.metals.find((x) => x.value === sel.v);
                    return (<>
                      <SpecRow label="Metal" value={m ? `${m.metal} ${m.purity}` : null} />
                      <SpecRow label="Colour" value={sel.col} />
                      {sel.sz && sel.sz !== '—' && <SpecRow label={product.pricing.options.sizeLabel} value={sel.sz} />}
                      <SpecRow label="Net metal weight" value={live.quote?.weight ? `${live.quote.weight} g` : null} />
                      <SpecRow label="Hallmark" value={product.pricing.options.huid ? 'BIS hallmarked with HUID' : null} />
                      <SpecRow label="Sold as" value={product.pricing.options.sold === 'pair' ? 'A pair' : 'Single piece'} />
                    </>);
                  })()}
                </SpecBlock>
                {product.pricing.options.stoneLayout?.length > 0 && (
                  <SpecBlock icon={Diamond} title="Stones">
                    {product.pricing.options.stoneLayout.map((g) => (
                      <SpecRow key={g.pos} label={g.pos}
                        value={`${g.pcs} × ${g.ctEach} ct ${g.shape} · ${g.setting} · ${g.mode === 'fixed' ? g.stone : (product.pricing.options.stones.find((o) => o.key === live.quote?.selection?.opt)?.label || 'Your choice')}`} />
                    ))}
                  </SpecBlock>
                )}
                <SpecBlock title="Good to know">
                  <SpecRow label="Price" value="Live — follows today's metal rate" />
                  <SpecRow label="Made" value={live.quote?.stock === 'ready' ? 'Ready to ship' : 'Made to order for you'} />
                  <SpecRow label="Gender" value={product.gender} />
                </SpecBlock>
              </div>
            )}

            {activeTab === 'specifications' && !product.pricing && (
              <div className="space-y-10">
                {(product.metalType || product.metalKarat) && (
                  <SpecBlock icon={Gem} title="Metal">
                    <SpecRow label="Type" value={product.metalType} />
                    <SpecRow
                      label="Karat / Purity"
                      value={product.metalKarat || product.metalPurity}
                    />
                    <SpecRow label="Color" value={product.metalColor} />
                    <SpecRow
                      label="Net Weight"
                      value={
                        product.metalNetWeight
                          ? `${parseFloat(product.metalNetWeight)} g`
                          : null
                      }
                    />
                    <SpecRow
                      label="Gross Weight"
                      value={
                        product.grossWeight
                          ? `${parseFloat(product.grossWeight)} g`
                          : null
                      }
                    />
                    <SpecRow label="Finish" value={product.metalFinish} />
                    <SpecRow label="Hallmark" value={product.hallmark} />
                  </SpecBlock>
                )}

                {/* 🆕 STONES TABLE */}
                {hasStones && (
                  <SpecBlock icon={Diamond} title="Stones">
                    {/* Summary row */}
                    <div className="pb-4 mb-2 border-b border-obsidian-700/30 grid grid-cols-2 gap-4">
                      <div className="text-center">
                        <p className="text-xs uppercase tracking-[0.15em] text-gold-500/80 mb-1">
                          Total Stones
                        </p>
                        <p className="font-serif text-2xl text-obsidian-50 tabular-nums">
                          {totalStoneCount}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs uppercase tracking-[0.15em] text-gold-500/80 mb-1">
                          Total Carat
                        </p>
                        <p className="font-serif text-2xl text-obsidian-50 tabular-nums">
                          {totalStoneCarat.toFixed(2)} ct
                        </p>
                      </div>
                    </div>

                    {/* Stone rows */}
                    <div className="overflow-x-auto pt-2">
                      <table className="w-full min-w-[500px]">
                        <thead>
                          <tr className="text-xs uppercase tracking-[0.15em] text-obsidian-500 border-b border-obsidian-700/30">
                            <th className="text-left py-2 pr-3">Type</th>
                            <th className="text-left py-2 pr-3">Shape</th>
                            <th className="text-left py-2 pr-3">Clarity</th>
                            <th className="text-right py-2 pr-3">Carat</th>
                            <th className="text-right py-2 pr-3">Count</th>
                            <th className="text-right py-2">Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-obsidian-700/20">
                          {stones.map((stone, i) => (
                            <tr key={stone.id || i}>
                              <td className="py-3 pr-3 text-sm text-obsidian-100">
                                {stone.stoneType}
                              </td>
                              <td className="py-3 pr-3 text-sm text-obsidian-300">
                                {stone.shape || '—'}
                              </td>
                              <td className="py-3 pr-3 text-sm text-obsidian-300">
                                {stone.clarity || '—'}
                              </td>
                              <td className="py-3 pr-3 text-sm text-obsidian-300 text-right tabular-nums">
                                {parseFloat(
                                  stone.caratPerStone ||
                                    stone.totalCarat / stone.stoneCount ||
                                    0,
                                ).toFixed(3)}
                              </td>
                              <td className="py-3 pr-3 text-sm text-obsidian-300 text-right tabular-nums">
                                {stone.stoneCount}
                              </td>
                              <td className="py-3 text-sm text-obsidian-100 text-right tabular-nums">
                                ₹
                                {fmtInt(
                                  (parseFloat(
                                    stone.caratPerStone ||
                                      stone.totalCarat / stone.stoneCount ||
                                      0,
                                  ) *
                                    stone.stoneCount) *
                                    (parseFloat(
                                      stone.ratePerCarat || stone.rate || 0,
                                    )),
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </SpecBlock>
                )}

                {/* Legacy single-stone specs (fallback) */}
                {!hasStones && (product.stoneType || product.stoneCarat) && (
                  <SpecBlock icon={Diamond} title="Stone">
                    <SpecRow label="Type" value={product.stoneType} />
                    <SpecRow label="Shape" value={product.stoneShape} />
                    <SpecRow
                      label="Carat"
                      value={
                        product.stoneCarat
                          ? `${parseFloat(product.stoneCarat)} ct`
                          : null
                      }
                    />
                    <SpecRow label="Cut" value={product.stoneCut} />
                    <SpecRow
                      label="Color"
                      value={product.stoneColorGrade || product.stoneColor}
                    />
                    <SpecRow label="Clarity" value={product.stoneClarity} />
                    <SpecRow label="Stone Count" value={product.stoneCount} />
                    <SpecRow label="Setting" value={product.stoneSetting} />
                  </SpecBlock>
                )}

                {(product.dimensions || product.size) && (
                  <SpecBlock title="Measurements">
                    <SpecRow label="Dimensions" value={product.dimensions} />
                    <SpecRow label="Size" value={product.size} />
                    <SpecRow label="Length" value={product.length} />
                    <SpecRow label="Width" value={product.width} />
                    <SpecRow label="Thickness" value={product.thickness} />
                  </SpecBlock>
                )}

                <SpecBlock title="Additional Information">
                  <SpecRow label="Brand" value={product.brand} />
                  <SpecRow label="Gender" value={product.gender} />
                  <SpecRow label="Made In" value={product.madeIn} />
                  <SpecRow label="Warranty" value={product.warranty} />
                </SpecBlock>
              </div>
            )}

            {activeTab === 'certification' && (
              <div>
                {product.certification ? (
                  <div className="glass-card p-10">
                    <div className="flex items-start gap-6">
                      <div className="w-16 h-16 rounded-2xl bg-obsidian-50 flex items-center justify-center flex-shrink-0 shadow-gold-glow-strong">
                        <FileCheck
                          size={28}
                          className="text-obsidian-950"
                          strokeWidth={1.5}
                        />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs uppercase tracking-[0.28em] text-gold-500 font-semibold mb-2">
                          Certified Authentic
                        </p>
                        <h3 className="font-serif text-3xl text-obsidian-50 mb-4">
                          {product.certification} Certified
                        </h3>
                        <p className="text-obsidian-300 leading-relaxed mb-8">
                          Each piece has been independently verified and
                          certified by {product.certification}, one of the
                          world's most trusted gemological institutes.
                        </p>

                        <div className="grid sm:grid-cols-2 gap-6 pt-6 border-t border-obsidian-700/30">
                          <div>
                            <p className="text-xs uppercase tracking-[0.24em] text-obsidian-500 mb-1">
                              Certificate No.
                            </p>
                            <p className="font-mono text-obsidian-100">
                              {product.certificationNo || '—'}
                            </p>
                          </div>
                          {product.certificationDate && (
                            <div>
                              <p className="text-xs uppercase tracking-[0.24em] text-obsidian-500 mb-1">
                                Issued
                              </p>
                              <p className="text-obsidian-100">
                                {new Date(
                                  product.certificationDate,
                                ).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric',
                                })}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-16">
                    <FileCheck
                      size={40}
                      className="text-obsidian-600 mx-auto mb-4"
                      strokeWidth={1.5}
                    />
                    <p className="text-obsidian-400">
                      This piece includes LuxeJewels' authenticity guarantee.
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'reviews' && (
              <ReviewsSection productId={product.id} />
            )}
          </div>
        </div>

        {/* COMPLETE THE LOOK — pieces from other categories that go with this one */}
        {product.completeTheLook?.length > 0 && (
          <section className="mt-24 pt-16 border-t border-obsidian-700/30" aria-labelledby="look-title">
            <p className="eyebrow mb-3">Style it with</p>
            <h2 id="look-title" className="font-serif text-3xl md:text-4xl text-obsidian-50 font-bold mb-10">
              Complete the <span className="text-gradient-gold">look</span>
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {product.completeTheLook.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* SETS THAT INCLUDE THIS PIECE */}
        {product.partOfSets?.length > 0 && (
          <section className="mt-16" aria-labelledby="sets-title">
            <h2 id="sets-title" className="font-serif text-2xl text-obsidian-50 font-bold mb-6">Also part of these sets</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {product.partOfSets.map((k) => (
                <Link key={k.id} to={`/kits/${k.slug}`} className="group flex items-center gap-4 p-3 border border-[var(--color-border)] hover:border-gold-400/60 transition-colors" style={{ borderRadius: 'var(--radius-lg)' }}>
                  <div className="w-20 h-20 shrink-0 overflow-hidden bg-obsidian-800" style={{ borderRadius: 'var(--radius-control)' }}>
                    {k.image && <img src={k.image} alt="" loading="lazy" className="w-full h-full object-cover" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs uppercase tracking-[0.08em] text-obsidian-400">Set</p>
                    <p className="font-medium text-obsidian-50 group-hover:text-gold-500 transition-colors line-clamp-2">{k.name}</p>
                    {k.fromPrice > 0 && <p className="text-sm tabular-nums text-obsidian-300 mt-0.5">From {inr(Math.round(k.fromPrice))}</p>}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* RELATED */}
        {product.relatedProducts?.length > 0 && (
          <div className="mt-24 pt-16 border-t border-obsidian-700/30">
            <div className="flex items-end justify-between mb-12">
              <div>
                <p className="eyebrow mb-3">Continue Exploring</p>
                <h2 className="font-serif text-3xl md:text-4xl text-obsidian-50 font-bold">
                  You May Also{' '}
                  <span className="text-gradient-gold">
                    Like
                  </span>
                </h2>
              </div>
              <Link
                to="/products"
                className="group inline-flex items-center gap-3 text-sm font-medium uppercase tracking-[0.2em] text-obsidian-100 hover:text-gold-500 transition-colors"
              >
                View All
                <span className="w-8 h-px bg-obsidian-100 group-hover:w-14 group-hover:bg-gold-400 transition-all duration-500" />
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {product.relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="container-lux">
        <RecentlyViewed exclude={{ type: 'product', slug: product.slug }} className="mt-20 pt-16 border-t border-obsidian-700/30" />
      </div>

      {product.pricing && (
        <>
          <Modal isOpen={showSizer} onClose={() => setShowSizer(false)} title="Find your ring size" size="lg">
            <RingSizer
              offered={product.pricing.options.sizes || []}
              onPick={(sz) => { live.setSel({ ...(live.quote?.selection || live.sel), sz }); setShowSizer(false); toast.success(`Size ${sz} selected`); }}
            />
          </Modal>
          <Modal isOpen={showTryOn} onClose={() => setShowTryOn(false)} title={`Try on — ${product.name}`} size="lg">
            <TryOn
              name={product.name}
              category={product.pricing.options.cat || product.category?.slug || ''}
              metalHex={(() => {
                const s = live.quote?.selection || live.sel || {};
                const m = (product.pricing.options.metals || []).find((x) => x.value === s.v) || product.pricing.options.metals?.[0];
                return m?.colours?.find((c) => c.name === s.col)?.hex || m?.colours?.[0]?.hex || '#d9b35c';
              })()}
              stoneHex={(() => {
                const s = String((live.quote?.selection || live.sel || {}).opt || '').toLowerCase();
                return /emerald/.test(s) ? '#2e8b57' : /ruby/.test(s) ? '#c0143c' : /sapphire/.test(s) ? '#1f4fa8' : '#eaf2ff';
              })()}
            />
          </Modal>
        </>
      )}

      <SizeGuideModal open={showSizeGuide} onClose={() => setShowSizeGuide(false)} kind={guideKindFor(product.pricing?.options?.cat || product.category?.slug || '')} />

      {/* Sticky add-to-bag on mobile */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--color-border-strong)] bg-[var(--color-surface)] shadow-[0_-4px_16px_rgba(0,0,0,0.08)] px-4 py-3 flex items-center gap-3" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-[0.2em] text-obsidian-400 truncate">{product.name}</p>
          <p className="font-serif text-xl text-gold-400 tabular-nums">
            ₹{Math.round(product.pricing ? (live.quote?.total || 0) * quantity : activeBreakdown?.lineTotal || 0).toLocaleString('en-IN')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleAddToCart()}
          disabled={isAddingToCart || (product.pricing ? !live.quote || live.loading || live.quote.missing || live.quote.offered === false : selectedVariant?.stockQuantity === 0)}
          className="btn-liquid-gold !py-3 !px-5 shrink-0"
        >
          <ShoppingBag size={16} /> {isAddingToCart ? 'Adding…' : 'Add to Bag'}
        </button>
      </div>

      {/* Zoom modal */}
      {showZoom && (
        <div
          className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4"
          onClick={() => setShowZoom(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed image"
        >
          <button
            onClick={() => setShowZoom(false)}
            className="media-btn absolute top-6 right-6 w-12 h-12 rounded-full flex items-center justify-center transition-colors"
            
            aria-label="Close"
          >
            <X size={22} className="text-white" />
          </button>
          <img
            src={product.images?.[selectedImage]?.url}
            alt={product.name}
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

// HELPERS
const SpecBlock = ({ icon: Icon, title, children }) => (
  <div className="glass-card p-6 md:p-8">
    <div className="flex items-center gap-3 mb-6">
      {Icon && <Icon size={18} className="text-gold-400" strokeWidth={1.75} />}
      <h3 className="font-serif text-xl text-obsidian-50">{title}</h3>
    </div>
    <div className="divide-y divide-obsidian-700/30">{children}</div>
  </div>
);

const SpecRow = ({ label, value }) => {
  if (!value || value === 'null') return null;
  return (
    <div className="flex justify-between py-4 text-sm">
      <span className="text-obsidian-400">{label}</span>
      <span className="text-obsidian-100 font-medium text-right">{value}</span>
    </div>
  );
};

export default ProductDetailPage;