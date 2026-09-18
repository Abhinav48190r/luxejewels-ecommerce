import { useState, useEffect } from 'react';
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
  Diamond, Gem, FileCheck, ArrowRight
} from 'lucide-react';
import toast from 'react-hot-toast';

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

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to continue');
      navigate('/login');
      return;
    }
    setIsAddingToCart(true);
    try {
      const result = await addToCart(product.id, selectedVariant?.id || null, quantity);
      if (result.success) toast.success('Added to bag');
      else toast.error(result.message);
    } catch {
      toast.error('Failed to add');
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to continue');
      navigate('/login');
      return;
    }
    await handleAddToCart();
    navigate('/checkout');
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      toast.error('Please sign in');
      navigate('/login');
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

  // Pricing
  const unitBase = parseFloat(selectedVariant?.price || product.basePrice || 0);
  const unitCompare = product.compareAtPrice ? parseFloat(product.compareAtPrice) : null;
  const makingCharges = unitBase * 0.10;
  const subtotal = unitBase + makingCharges;
  const gst = subtotal * 0.03;
  const unitFinal = subtotal + gst;
  const totalFinal = unitFinal * quantity;

  return (
    <div className="bg-ivory-100">
      {/* ============================================
          BREADCRUMB + MAIN
      ============================================ */}
      <div className="container-lux py-8 lg:py-12">
        <Breadcrumb
          items={[
            { label: 'Home', link: '/' },
            { label: 'Jewelry', link: '/products' },
            { label: product.name }
          ]}
        />

        <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 mt-8">
          {/* ==========================================
              GALLERY
          ========================================== */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            {/* Main image */}
            <div className="relative aspect-square bg-ivory-200 overflow-hidden group">
              <img
                src={product.images?.[selectedImage]?.url || 'https://via.placeholder.com/800'}
                alt={product.images?.[selectedImage]?.altText || product.name}
                className="w-full h-full object-cover"
              />

              {discount > 0 && (
                <div className="absolute top-5 left-5 bg-ink-900 text-ivory-100 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.15em]">
                  {discount}% Off
                </div>
              )}

              <button
                onClick={() => setShowZoom(true)}
                className="absolute top-5 right-5 w-10 h-10 bg-ivory-100/95 backdrop-blur
                           flex items-center justify-center opacity-0 group-hover:opacity-100
                           transition-opacity duration-300"
              >
                <ZoomIn size={16} />
              </button>

              {product.images?.length > 1 && (
                <>
                  <button
                    onClick={() => setSelectedImage((i) => (i - 1 + product.images.length) % product.images.length)}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-ivory-100/95 backdrop-blur
                               flex items-center justify-center opacity-0 group-hover:opacity-100
                               transition-opacity duration-300"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    onClick={() => setSelectedImage((i) => (i + 1) % product.images.length)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-ivory-100/95 backdrop-blur
                               flex items-center justify-center opacity-0 group-hover:opacity-100
                               transition-opacity duration-300"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnails */}
            {product.images?.length > 1 && (
              <div className="flex gap-3 mt-4 overflow-x-auto no-scrollbar">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(i)}
                    className={`flex-shrink-0 w-20 h-20 overflow-hidden border-2 transition-all ${
                      selectedImage === i ? 'border-gold-500' : 'border-transparent hover:border-taupe-300'
                    }`}
                  >
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ==========================================
              INFO
          ========================================== */}
          <div>
            <Link
              to={`/categories/${product.category?.slug}`}
              className="text-[11px] uppercase tracking-[0.24em] text-gold-600 hover:text-gold-700 font-semibold"
            >
              {product.category?.name || 'Jewelry'}
            </Link>

            <h1 className="font-serif text-3xl md:text-4xl lg:text-5xl font-bold text-ink-900 mt-3 leading-tight">
              {product.name}
            </h1>

            {product.shortDescription && (
              <p className="text-taupe-500 mt-4 leading-relaxed">{product.shortDescription}</p>
            )}

            {/* Rating + SKU */}
            <div className="flex items-center gap-6 mt-5 pb-5 border-b border-taupe-200">
              {product.rating > 0 && (
                <div className="flex items-center gap-2">
                  <div className="flex gap-0.5">
                    {[1,2,3,4,5].map(s => (
                      <Star
                        key={s}
                        size={14}
                        className={s <= Math.round(product.rating)
                          ? 'fill-gold-400 text-gold-400'
                          : 'text-taupe-300'
                        }
                      />
                    ))}
                  </div>
                  <span className="text-xs text-taupe-500">
                    {product.rating.toFixed(1)} ({product.reviews?.length || 0})
                  </span>
                </div>
              )}
              {selectedVariant?.sku && (
                <span className="text-xs font-mono text-taupe-400">
                  SKU: {selectedVariant.sku}
                </span>
              )}
            </div>

            {/* ============================================
                PRICE BLOCK
            ============================================ */}
            <div className="py-6 border-b border-taupe-200">
              <div className="flex items-baseline gap-4">
                <span className="font-serif text-3xl md:text-4xl font-bold text-ink-900">
                  ₹{Math.round(unitFinal).toLocaleString('en-IN')}
                </span>
                {unitCompare && unitCompare > unitBase && (
                  <span className="text-lg text-taupe-400 line-through">
                    ₹{Math.round(unitCompare).toLocaleString('en-IN')}
                  </span>
                )}
              </div>
              <p className="text-xs text-taupe-400 mt-2">Inclusive of all taxes · Per piece</p>

              {/* Breakdown */}
              <div className="mt-5 space-y-1.5 text-xs text-taupe-500">
                <div className="flex justify-between">
                  <span>Base price {quantity > 1 && `× ${quantity}`}</span>
                  <span className="text-ink-800">₹{(unitBase * quantity).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Making charges (10%)</span>
                  <span className="text-ink-800">₹{Math.round(makingCharges * quantity).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST (3%)</span>
                  <span className="text-ink-800">₹{Math.round(gst * quantity).toLocaleString('en-IN')}</span>
                </div>
                {quantity > 1 && (
                  <div className="flex justify-between pt-2 mt-2 border-t border-taupe-200 text-sm font-semibold text-ink-900">
                    <span>Total ({quantity} pieces)</span>
                    <span>₹{Math.round(totalFinal).toLocaleString('en-IN')}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Variants */}
            {product.variants?.length > 0 && (
              <div className="py-6 border-b border-taupe-200">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-taupe-500">
                    {product.variants[0]?.size ? 'Size' : 'Option'}
                  </h3>
                  <button className="text-[11px] uppercase tracking-[0.2em] text-gold-600 hover:text-gold-700 font-semibold">
                    Size Guide
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => (
                    <button
                      key={variant.id}
                      onClick={() => setSelectedVariant(variant)}
                      disabled={variant.stockQuantity === 0}
                      className={`min-w-[48px] px-4 py-3 text-sm font-medium border transition-all ${
                        selectedVariant?.id === variant.id
                          ? 'border-ink-900 bg-ink-900 text-ivory-100'
                          : 'border-taupe-300 text-ink-700 hover:border-ink-900'
                      } ${variant.stockQuantity === 0 ? 'opacity-30 line-through cursor-not-allowed' : ''}`}
                    >
                      {variant.size || variant.sku}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="py-6 border-b border-taupe-200">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-taupe-500 mb-4">
                Quantity
              </h3>
              <div className="flex items-center gap-6">
                <div className="flex items-center border border-taupe-300">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    className="w-12 h-12 flex items-center justify-center hover:bg-ivory-200 transition-colors disabled:opacity-30"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="w-14 text-center font-medium text-ink-900">{quantity}</span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    disabled={selectedVariant?.stockQuantity != null && quantity >= selectedVariant.stockQuantity}
                    className="w-12 h-12 flex items-center justify-center hover:bg-ivory-200 transition-colors disabled:opacity-30"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                {selectedVariant && (
                  <p className="text-xs text-taupe-500">
                    {selectedVariant.stockQuantity > 10 ? (
                      <span className="flex items-center gap-1.5 text-sage-600">
                        <Check size={12} /> In Stock
                      </span>
                    ) : selectedVariant.stockQuantity > 0 ? (
                      <span className="text-gold-600">Only {selectedVariant.stockQuantity} left</span>
                    ) : (
                      <span className="text-blush-500">Out of Stock</span>
                    )}
                  </p>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="py-8 space-y-3">
              <button
                onClick={handleAddToCart}
                disabled={isAddingToCart || selectedVariant?.stockQuantity === 0}
                className="w-full btn btn-primary justify-center"
              >
                <ShoppingBag size={18} />
                {isAddingToCart ? 'Adding...' : 'Add to Bag'}
              </button>

              <div className="flex gap-3">
                <button
                  onClick={handleBuyNow}
                  disabled={selectedVariant?.stockQuantity === 0}
                  className="flex-1 btn btn-outline justify-center"
                >
                  Buy Now
                </button>
                <button
                  onClick={handleWishlist}
                  className={`w-14 h-14 flex items-center justify-center border transition-colors ${
                    inWishlist
                      ? 'border-blush-400 bg-blush-100/50'
                      : 'border-taupe-300 hover:border-blush-400'
                  }`}
                >
                  <Heart
                    size={18}
                    strokeWidth={1.75}
                    className={inWishlist ? 'fill-blush-500 text-blush-500' : 'text-ink-700'}
                  />
                </button>
              </div>
            </div>

            {/* Trust Grid */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 py-6 border-t border-taupe-200">
              {[
                { icon: Truck, text: 'Complimentary Shipping' },
                { icon: Shield, text: 'Secure Payment' },
                { icon: Award, text: 'Certified Authentic' },
                { icon: RefreshCcw, text: '30-Day Returns' }
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-3 text-xs text-taupe-600">
                  <Icon size={16} className="text-gold-500 flex-shrink-0" strokeWidth={1.75} />
                  {text}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ============================================
            TABS
        ============================================ */}
        <div className="mt-20 border-t border-taupe-200 pt-12">
          {/* Tab headers */}
          <div className="flex overflow-x-auto no-scrollbar border-b border-taupe-200">
            {[
              { key: 'description', label: 'Description' },
              { key: 'specifications', label: 'Details' },
              { key: 'certification', label: 'Certification' },
              { key: 'reviews', label: `Reviews (${product.reviews?.length || 0})` }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-6 py-4 text-[11px] uppercase tracking-[0.24em] font-semibold whitespace-nowrap
                           transition-colors border-b-2 -mb-px ${
                  activeTab === tab.key
                    ? 'border-gold-500 text-ink-900'
                    : 'border-transparent text-taupe-500 hover:text-ink-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="py-10 max-w-4xl">
            {activeTab === 'description' && (
              <div className="space-y-8">
                <p className="text-taupe-600 leading-[1.8] text-base">
                  {product.description}
                </p>

                {product.careInstructions && (
                  <div className="bg-ivory-200 p-6 border-l-2 border-gold-500">
                    <h4 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-gold-600 mb-3">
                      Care Instructions
                    </h4>
                    <p className="text-sm text-taupe-600 leading-relaxed">
                      {product.careInstructions}
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'specifications' && (
              <div className="space-y-10">
                {/* Metal */}
                {(product.metalType || product.metalKarat) && (
                  <SpecBlock icon={Gem} title="Metal">
                    <SpecRow label="Type" value={product.metalType} />
                    <SpecRow label="Karat / Purity" value={product.metalKarat || product.metalPurity} />
                    <SpecRow label="Color" value={product.metalColor} />
                    <SpecRow label="Weight" value={product.metalWeight ? `${parseFloat(product.metalWeight)} g` : null} />
                    <SpecRow label="Finish" value={product.metalFinish} />
                    <SpecRow label="Hallmark" value={product.hallmark} />
                  </SpecBlock>
                )}

                {/* Stone */}
                {(product.stoneType || product.stoneCarat) && (
                  <SpecBlock icon={Diamond} title="Stone">
                    <SpecRow label="Type" value={product.stoneType} />
                    <SpecRow label="Shape" value={product.stoneShape} />
                    <SpecRow
                      label="Carat"
                      value={product.stoneCarat ? `${parseFloat(product.stoneCarat)} ct` : null}
                    />
                    <SpecRow label="Cut" value={product.stoneCut} />
                    <SpecRow label="Color" value={product.stoneColorGrade || product.stoneColor} />
                    <SpecRow label="Clarity" value={product.stoneClarity} />
                    <SpecRow label="Stone Count" value={product.stoneCount} />
                    <SpecRow label="Setting" value={product.stoneSetting} />
                    <SpecRow label="Polish" value={product.stonePolish} />
                    <SpecRow label="Symmetry" value={product.stoneSymmetry} />
                  </SpecBlock>
                )}

                {/* Measurements */}
                {(product.dimensions || product.size) && (
                  <SpecBlock title="Measurements">
                    <SpecRow label="Dimensions" value={product.dimensions} />
                    <SpecRow label="Size" value={product.size} />
                    <SpecRow label="Length" value={product.length} />
                    <SpecRow label="Width" value={product.width} />
                    <SpecRow label="Thickness" value={product.thickness} />
                    <SpecRow label="Weight" value={product.weight ? `${parseFloat(product.weight)} g` : null} />
                  </SpecBlock>
                )}

                {/* Additional */}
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
                  <div className="bg-ivory-200 border border-taupe-200 p-8 md:p-12">
                    <div className="flex items-start gap-6">
                      <div className="w-16 h-16 bg-gold-500 flex items-center justify-center flex-shrink-0">
                        <FileCheck size={28} className="text-white" strokeWidth={1.5} />
                      </div>
                      <div className="flex-1">
                        <p className="text-[11px] uppercase tracking-[0.24em] text-gold-600 font-semibold mb-1">
                          Certified Authentic
                        </p>
                        <h3 className="font-serif text-3xl text-ink-900 mb-4">
                          {product.certification} Certified
                        </h3>
                        <p className="text-taupe-600 leading-relaxed mb-6">
                          Each piece has been independently verified and certified by {product.certification},
                          one of the world's most trusted gemological institutes. Your certificate confirms
                          the authenticity and quality of every material.
                        </p>

                        <div className="grid sm:grid-cols-2 gap-4 pt-6 border-t border-taupe-300">
                          <div>
                            <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500 mb-1">Certificate No.</p>
                            <p className="font-mono text-ink-900">{product.certificationNo || '—'}</p>
                          </div>
                          {product.certificationDate && (
                            <div>
                              <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500 mb-1">Issued</p>
                              <p className="text-ink-900">
                                {new Date(product.certificationDate).toLocaleDateString('en-IN', {
                                  day: 'numeric', month: 'long', year: 'numeric'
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
                    <FileCheck size={40} className="text-taupe-300 mx-auto mb-4" strokeWidth={1.5} />
                    <p className="text-taupe-500">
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

        {/* ============================================
            RELATED
        ============================================ */}
        {product.relatedProducts?.length > 0 && (
          <div className="mt-20 pt-16 border-t border-taupe-200">
            <div className="flex items-end justify-between mb-12">
              <div>
                <p className="section-eyebrow">Continue Exploring</p>
                <h2 className="section-title">You May Also Like</h2>
              </div>
              <Link
                to="/products"
                className="group inline-flex items-center gap-3 text-sm font-medium uppercase tracking-[0.2em] text-ink-900 hover:text-gold-500 transition-colors"
              >
                View All
                <span className="w-8 h-px bg-ink-900 group-hover:w-14 group-hover:bg-gold-500 transition-all duration-500" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {product.relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Zoom modal */}
      {showZoom && (
        <div
          className="fixed inset-0 bg-ink-900/95 z-50 flex items-center justify-center p-4"
          onClick={() => setShowZoom(false)}
        >
          <button
            onClick={() => setShowZoom(false)}
            className="absolute top-6 right-6 w-12 h-12 bg-ivory-100/10 hover:bg-ivory-100/20 text-ivory-100
                       flex items-center justify-center transition-colors"
          >
            <X size={22} />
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

// ============================================
// HELPERS
// ============================================
const SpecBlock = ({ icon: Icon, title, children }) => (
  <div>
    <div className="flex items-center gap-3 mb-6">
      {Icon && <Icon size={18} className="text-gold-500" strokeWidth={1.75} />}
      <h3 className="font-serif text-xl text-ink-900">{title}</h3>
    </div>
    <div className="divide-y divide-taupe-200 border-t border-b border-taupe-200">
      {children}
    </div>
  </div>
);

const SpecRow = ({ label, value }) => {
  if (!value || value === 'null') return null;
  return (
    <div className="flex justify-between py-3.5 text-sm">
      <span className="text-taupe-500">{label}</span>
      <span className="text-ink-900 font-medium text-right">{value}</span>
    </div>
  );
};

export default ProductDetailPage;