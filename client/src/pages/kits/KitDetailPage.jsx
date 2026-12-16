import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { Heart } from 'lucide-react';
import RecentlyViewed from '../../components/product/RecentlyViewed';
import { addRecent } from '../../utils/recentlyViewed';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { kitService } from '../../services/kitService';
import { useCart } from '../../context/CartContext';
import Loader from '../../components/common/Loader';
import Breadcrumb from '../../components/common/Breadcrumb';
import OptimizedImage from '../../components/common/OptimizedImage';
import KitComponentGroup from '../../components/kit/KitComponentGroup';
import KitCard from '../../components/kit/KitCard';
import {
  Layers, ShoppingBag, Sparkles, Shield, Truck, Award,
  ChevronLeft, ChevronRight, X, ZoomIn, ArrowRight,
  Diamond,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SetConfigurator from '../../components/kit/SetConfigurator';
import { useLiveQuote, LivePriceCard } from '../../components/product/LivePricing';
import SetInfoTabs from '../../components/kit/SetInfoTabs';
import { useSeo } from '../../hooks/useSeo';

const KIT_TYPE_LABELS = {
  HATH_PHOOL: 'Hath Phool', COUPLE_BANDS: 'Couple Bands', RING_BRACELET_SET: 'Ring + Bracelet Set',
  NECKLACE_EARRING_SET: 'Necklace + Earring Set', NECKLACE_SET: 'Necklace Set', BRIDAL_SET: 'Bridal Set',
  BANGLE_SET: 'Bangle Set', ANKLET_SET: 'Anklet Set', CUSTOM_BUNDLE: 'Bundle',
};

const GROUP_ORDER = { medallion: 1, bracelet: 2, 'main-chain': 3 };

const KitDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  const [kit, setKit] = useState(null);
  useSeo(kit ? {
    title: kit.name,
    description: kit.shortDescription || kit.description,
    image: kit.images?.[0]?.url,
    type: 'product',
    jsonLd: {
      '@context': 'https://schema.org', '@type': 'Product', name: kit.name,
      image: (kit.images || []).slice(0, 4).map((i) => i.url),
      description: String(kit.shortDescription || kit.description || '').slice(0, 500),
      brand: { '@type': 'Brand', name: 'LuxeJewels' },
      offers: { '@type': 'Offer', priceCurrency: 'INR', price: Math.round(Number(kit.pricing?.quote?.total || kit.pricing?.from || kit.basePrice) || 0) || undefined, availability: 'https://schema.org/InStock', url: window.location.href },
    },
  } : { title: 'Jewellery set' });
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [showZoom, setShowZoom] = useState(false);
  const [relatedKits, setRelatedKits] = useState([]);
  const [relatedLoading, setRelatedLoading] = useState(false);
  // sets made with the new pricing engine: customer builds the set, server prices it
  const live = useLiveQuote({ kitId: kit?.pricing ? kit.id : null, initialQuote: kit?.pricing?.quote || null });

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const r = await kitService.getKitBySlug(slug);
        if (r.success) {
          setKit(r.data); setActiveImage(0);
          addRecent({ type: 'set', slug: r.data.slug, name: r.data.name, image: r.data.images?.[0]?.url, price: r.data.pricing?.from || r.data.basePrice, label: 'Set' });
        }
      } catch (err) { toast.error('Set not found'); navigate('/kits'); } 
      finally { setLoading(false); }
    };
    load();
  }, [slug, navigate]);

  useEffect(() => {
    if (!kit?.category?.slug) return;
    const loadRelated = async () => {
      try {
        setRelatedLoading(true);
        const r = await kitService.getAllKits({ category: kit.category.slug, limit: 8, isActive: 'true' });
        if (r.success) setRelatedKits((r.data || []).filter((k) => k.id !== kit.id).slice(0, 4));
      } catch (e) { console.warn('[related kits]', e.message); } 
      finally { setRelatedLoading(false); }
    };
    loadRelated();
  }, [kit?.id, kit?.category?.slug]);

  useEffect(() => {
    if (!showZoom) return;
    const images = kit?.images || [];
    const handler = (e) => {
      if (e.key === 'Escape') setShowZoom(false);
      if (e.key === 'ArrowLeft' && images.length > 1) setActiveImage((i) => (i - 1 + images.length) % images.length);
      if (e.key === 'ArrowRight' && images.length > 1) setActiveImage((i) => (i + 1) % images.length);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [showZoom, kit?.images]);

  useEffect(() => {
    document.body.style.overflow = showZoom ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [showZoom]);

  // guests can shop too — the bag lives in the browser until they sign in to pay
  const handleAddToCart = useCallback(async (openBag = true) => {
    setAdding(true);
    try {
      const result = kit.pricing
        ? await addToCart(null, null, quantity, kit.id, live.quote?.selection || live.sel, { openBag })
        : await addToCart(null, null, quantity, kit.id, null, { openBag });
      if (result.success) { if (!openBag) toast.success('Set added to your bag'); }
      else toast.error(result.message || 'Failed to add');
      return !!result.success;
    } catch (err) { toast.error('Failed to add to bag'); return false; }
    finally { setAdding(false); }
  }, [addToCart, quantity, kit?.id, kit?.pricing, live.quote, live.sel]);

  const handleBuyNow = async () => { if (await handleAddToCart(false)) navigate('/checkout'); };

  // wishlist (sets can be saved too); guests are sent to sign in and brought back
  const inWishlist = kit ? isInWishlist(kit.id) : false;
  const handleWishlist = async () => {
    if (!isAuthenticated) {
      toast('Sign in to save sets to your wishlist', { icon: '♡' });
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    const r = inWishlist ? await removeFromWishlist(kit.id) : await addToWishlist({ kitId: kit.id });
    if (r?.success === false) toast.error(r.message || 'Could not update your wishlist');
    else toast.success(inWishlist ? 'Removed from wishlist' : 'Saved to wishlist');
  };
  const cantBuy = adding || (kit?.pricing && (!live.quote || live.loading || live.quote.missing));

  const breakdownRaw = kit?.priceBreakdown;
  const breakdown = useMemo(() => {
    if (!breakdownRaw) return null;
    return { ...breakdownRaw, lineTotal: parseFloat(((breakdownRaw.unitTotal || 0) * quantity).toFixed(2)), quantity };
  }, [breakdownRaw, quantity]);

  const discountPct = useMemo(() => {
    if (!breakdown || !breakdown.subtotal || breakdown.discount <= 0) return 0;
    return Math.round((breakdown.discount / breakdown.subtotal) * 100);
  }, [breakdown]);

  const breakdownsMap = useMemo(() => {
    const map = {};
    for (const b of breakdownRaw?.componentBreakdowns || []) if (b.id) map[b.id] = b;
    return map;
  }, [breakdownRaw]);

  const aggregatedStones = useMemo(() => {
    if (!breakdownRaw?.componentBreakdowns) return [];
    const map = {};
    for (const comp of breakdownRaw.componentBreakdowns) {
      for (const stone of comp.stones || []) {
        const key = `${stone.stoneType}-${stone.shape || 'x'}-${stone.clarity || 'x'}`;
        if (!map[key]) map[key] = { stoneType: stone.stoneType, shape: stone.shape, clarity: stone.clarity, totalCarat: 0, stoneCount: 0 };
        map[key].totalCarat += parseFloat(stone.totalCarat) || 0;
        map[key].stoneCount += parseInt(stone.stoneCount) || 1;
      }
    }
    return Object.values(map);
  }, [breakdownRaw]);

  const totalStoneCarat = useMemo(() => aggregatedStones.reduce((sum, s) => sum + s.totalCarat, 0), [aggregatedStones]);
  const totalStoneCount = useMemo(() => aggregatedStones.reduce((sum, s) => sum + s.stoneCount, 0), [aggregatedStones]);

  if (loading) return <div className="flex justify-center items-center min-h-[70vh]"><Loader size="lg" /></div>;
  if (!kit) return <div className="container-lux py-20 text-center"><h1 className="font-serif text-3xl">Set not found</h1></div>;

  const images = kit.images || [];
  const currentImage = images[activeImage];
  const discount = Math.round(kit.discount || 0);
  const formatINR = (n) => parseFloat(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const groups = kit.groupedComponents || {};
  const groupKeys = Object.keys(groups).sort((a, b) => (GROUP_ORDER[a] || 100) - (GROUP_ORDER[b] || 100));
  const totalComponents = Object.values(groups).flat().length;

  return (
    <div className="container-lux pt-8 pb-28 lg:py-12">
      <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'Sets', link: '/kits' }, { label: kit.name }]} />

      <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 mt-8 mb-16">
        {/* IMAGES */}
        <div>
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-obsidian-800 mb-4 group">
            {currentImage ? (
              <>
                <OptimizedImage src={currentImage.url} alt={currentImage.altText || kit.name} width={800} priority={true} className="w-full h-full object-cover cursor-zoom-in" sizes="(max-width: 1024px) 100vw, 50vw" onClick={() => setShowZoom(true)} />
                <button onClick={() => setShowZoom(true)} className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/20 opacity-0 group-hover:opacity-100 transition-all duration-300">
                  <span className="w-14 h-14 rounded-full bg-white/15 border border-white/25 flex items-center justify-center"><ZoomIn size={22} className="text-white" /></span>
                </button>
              </>
            ) : (<div className="w-full h-full flex items-center justify-center"><Layers size={64} className="text-gold-400/40" /></div>)}
            {discount > 0 && <span className="absolute top-4 left-4 badge-ruby">{discount}% Off</span>}
            {images.length > 1 && <div className="absolute top-4 right-4 bg-black/50 text-white text-xs font-medium px-3 py-1.5 rounded-full">{activeImage + 1} / {images.length}</div>}
            {images.length > 1 && (
              <>
                <button onClick={() => setActiveImage((i) => (i - 1 + images.length) % images.length)} className="media-btn absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" ><ChevronLeft size={18} className="text-white" /></button>
                <button onClick={() => setActiveImage((i) => (i + 1) % images.length)} className="media-btn absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" ><ChevronRight size={18} className="text-white" /></button>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div className="grid grid-cols-5 gap-3">
              {images.map((img, i) => (
                <button key={img.id || i} type="button" onClick={() => setActiveImage(i)} aria-label={`Show image ${i + 1} of ${images.length}`} aria-pressed={i === activeImage} className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${i === activeImage ? 'border-gold-400 shadow-gold-glow' : 'border-transparent hover:border-gold-400/40'}`}>
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* INFO */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="badge-gold"><Layers size={10} />{KIT_TYPE_LABELS[kit.kitType] || 'Set'}</span>
            {kit.ringCount && <span className="badge-jade text-xs">{kit.ringCount} Ring{kit.ringCount > 1 ? 's' : ''}</span>}
            {totalComponents > 0 && <span className="badge-gold text-xs"><Sparkles size={9} />{totalComponents} pieces</span>}
          </div>

          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50 leading-tight mb-4">{kit.name}</h1>
          <div className="flex flex-wrap items-center gap-3 mb-6 text-sm text-obsidian-400">
            {kit.brand && <span>{kit.brand}</span>} {kit.brand && kit.occasion && <span>·</span>} {kit.occasion && <span className="capitalize">{kit.occasion}</span>}
          </div>

          {kit.description && <p className="text-obsidian-300 leading-relaxed">{kit.description}</p>}

          {/* LIVE PRICING + SET BUILDER (new engine) */}
          {kit.pricing && (
            <>
              <div className="py-8 border-b border-white/5">
                <LivePriceCard quote={live.quote} loading={live.loading} error={live.error} quantity={quantity} from={kit.pricing.from} note="Full set as configured" />
              </div>
              <div className="py-8 border-b border-white/5">
                <SetConfigurator options={kit.pricing.options} sel={live.sel} onChange={live.setSel} result={live.quote} />
              </div>
            </>
          )}

          {/* PRICE BLOCK (sets made with the old form) */}
          {!kit.pricing && (
          <div className="py-8 border-b border-white/5">
            <div className="glass-card p-6">
              {breakdown ? (
                <>
                  <div className="flex items-baseline gap-4 flex-wrap">
                    <span className="font-serif text-4xl md:text-5xl font-bold text-gradient-gold tabular-nums">₹{Math.round(breakdown.unitTotal).toLocaleString('en-IN')}</span>
                    {kit.compareAtPrice && parseFloat(kit.compareAtPrice) > breakdown.unitTotal && <span className="text-lg text-obsidian-500 line-through tabular-nums">₹{Math.round(parseFloat(kit.compareAtPrice)).toLocaleString('en-IN')}</span>}
                  </div>
                  <p className="text-xs text-obsidian-500 mt-2">Full set · Inclusive of all taxes</p>
                  
                  <div className="mt-6 pt-4 border-t border-white/5 space-y-2 text-xs text-obsidian-400">
                    <div className="flex justify-between"><span>Metal & wastage</span><span className="text-obsidian-100 tabular-nums">₹{formatINR(breakdown.metal)}</span></div>
                    <div className="flex justify-between"><span>Making charges</span><span className="text-obsidian-100 tabular-nums">₹{formatINR(breakdown.making)}</span></div>
                    {breakdown.stones > 0 && <div className="flex justify-between"><span>Stones</span><span className="text-obsidian-100 tabular-nums">₹{formatINR(breakdown.stones)}</span></div>}
                    {breakdown.hallmarking > 0 && <div className="flex justify-between"><span>Hallmarking</span><span className="text-obsidian-100 tabular-nums">₹{breakdown.hallmarking}</span></div>}
                    <div className="flex justify-between pt-3 mt-3 border-t border-white/5 font-medium"><span className="text-obsidian-300">Subtotal</span><span className="text-obsidian-50 tabular-nums">₹{formatINR(breakdown.subtotal)}</span></div>
                    {breakdown.discount > 0 && <div className="flex justify-between text-jade-400"><span>Discount ({discountPct}%)</span><span className="tabular-nums">− ₹{formatINR(breakdown.discount)}</span></div>}
                    <div className="flex justify-between"><span>GST (3%)</span><span className="text-obsidian-100 tabular-nums">₹{formatINR(breakdown.gst)}</span></div>
                    <div className="flex justify-between pt-3 mt-3 border-t border-white/5 font-medium text-sm"><span className="text-obsidian-200">Unit price</span><span className="text-obsidian-50 tabular-nums">₹{formatINR(breakdown.unitTotal)}</span></div>
                    {quantity > 1 && <div className="flex justify-between pt-2 mt-2 border-t border-white/5 font-serif text-base font-semibold"><span className="text-obsidian-50">Total ({quantity} sets)</span><span className="text-gradient-gold tabular-nums">₹{formatINR(breakdown.lineTotal)}</span></div>}
                  </div>

                  {kit.currentRate && (
                    <div className="mt-4 pt-4 border-t border-white/5 text-xs text-obsidian-500 flex items-center gap-2">
                      <Sparkles size={10} className="text-gold-500" /> Live rate: {kit.currentRate.purity} {kit.currentRate.metalType} · ₹{kit.currentRate.effectiveRate.toFixed(2)}/g
                    </div>
                  )}
                </>
              ) : (
                <span className="font-serif text-4xl font-bold text-gradient-gold">₹{Math.round(parseFloat(kit.basePrice || 0)).toLocaleString('en-IN')}</span>
              )}
            </div>
          </div>
          )}

          {/* Quantity + Add */}
          <div className="flex flex-col gap-3 mb-8 mt-8">
            <div className="flex gap-3">
              <div className="flex items-center rounded-full border border-white/10 bg-white/[0.02]">
                <button type="button" aria-label="Fewer sets" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1} className="w-11 h-11 text-obsidian-300 hover:text-gold-400 transition-colors disabled:opacity-30">−</button>
                <span className="w-8 text-obsidian-50 tabular-nums text-center" aria-live="polite">{quantity}</span>
                <button type="button" aria-label="More sets" onClick={() => setQuantity((q) => Math.min(10, q + 1))} disabled={quantity >= 10} className="w-11 h-11 text-obsidian-300 hover:text-gold-400 transition-colors disabled:opacity-30">+</button>
              </div>

              <button type="button" onClick={() => handleAddToCart()} disabled={cantBuy} className="btn-liquid-gold flex-1 justify-center">
                <ShoppingBag size={18} /> {adding ? 'Adding...' : 'Add Set to Bag'}
              </button>
              <button type="button" onClick={handleWishlist}
                aria-label={inWishlist ? 'Remove this set from your wishlist' : 'Save this set to your wishlist'}
                aria-pressed={inWishlist} title={inWishlist ? 'Saved' : 'Save'}
                className={`w-12 h-12 shrink-0 inline-flex items-center justify-center border rounded-lg ${inWishlist ? 'border-ruby-600 text-ruby-600' : 'border-obsidian-600 text-obsidian-200 hover:border-obsidian-50 hover:text-obsidian-50'}`}>
                <Heart size={18} strokeWidth={1.75} className={inWishlist ? 'fill-current' : ''} />
              </button>
            </div>
            <button type="button" onClick={handleBuyNow} disabled={cantBuy} className="btn-glass justify-center !py-4">Buy Now</button>
          </div>

          {/* Trust strip */}
          <div className="grid grid-cols-3 gap-4 py-6 border-t border-white/5">
            {[{ icon: Award, label: 'BIS Hallmarked' }, { icon: Shield, label: 'Lifetime Warranty' }, { icon: Truck, label: 'Free Shipping' }].map((item) => (
              <div key={item.label} className="flex flex-col items-center gap-2">
                <item.icon size={20} className="text-gold-400" strokeWidth={1.5} />
                <span className="text-xs uppercase tracking-[0.15em] text-obsidian-400 text-center">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* DESCRIPTION / DETAILS / CERTIFICATION */}
      {kit.pricing && <SetInfoTabs kit={kit} quote={live.quote} />}

      {/* OLD-FORM SETS: component groups */}
      {!kit.pricing && groupKeys.length > 0 && (
        <section className="mb-16">
          <h2 className="font-serif text-3xl text-obsidian-50 mb-6">What's in the set</h2>
          <div className="space-y-4">
            {groupKeys.map((g) => <KitComponentGroup key={g} groupId={g} components={groups[g]} breakdowns={breakdownsMap} />)}
          </div>
          {aggregatedStones.length > 0 && <p className="text-xs text-obsidian-500 mt-4">{totalStoneCount} stones · {totalStoneCarat.toFixed(2)} ct in total</p>}
        </section>
      )}

      {/* RELATED SETS */}
      {!relatedLoading && relatedKits.length > 0 && (
        <section className="mb-16">
          <div className="flex items-center justify-between mb-6"><h2 className="font-serif text-3xl text-obsidian-50">You may also like</h2><Link to="/kits" className="text-xs uppercase tracking-[0.2em] text-gold-400 inline-flex items-center gap-1">All sets <ArrowRight size={12} /></Link></div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{relatedKits.map((k) => <KitCard key={k.id} kit={k} />)}</div>
        </section>
      )}

      <div className="container-lux">
        <RecentlyViewed exclude={{ type: 'set', slug: kit.slug }} className="mt-20 pt-16 pb-8 border-t border-obsidian-700/30" />
      </div>

      {/* Sticky add-to-bag on mobile */}
      {kit.pricing && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--color-border-strong)] bg-[var(--color-surface)] shadow-[0_-4px_16px_rgba(0,0,0,0.08)] px-4 py-3 flex items-center gap-3" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-[0.2em] text-obsidian-400 truncate">{kit.name}</p>
            <p className="font-serif text-xl text-gold-400 tabular-nums">₹{Math.round((live.quote?.total || 0) * quantity).toLocaleString('en-IN')}</p>
          </div>
          <button type="button" onClick={() => handleAddToCart()} disabled={cantBuy} className="btn-liquid-gold !py-3 !px-5 shrink-0"><ShoppingBag size={16} /> {adding ? 'Adding…' : 'Add to Bag'}</button>
        </div>
      )}

      {showZoom && currentImage && (
        <div className="fixed inset-0 bg-black/95 z-[100] flex items-center justify-center p-4" onClick={() => setShowZoom(false)}>
          <button onClick={() => setShowZoom(false)} className="media-btn absolute top-6 right-6 w-12 h-12 rounded-full flex items-center justify-center transition-colors hover:bg-white/20 z-10" ><X size={22} className="text-white" /></button>
          <img src={currentImage.url} alt={currentImage.altText || kit.name} className="max-w-full max-h-[90vh] object-contain" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
};

export default KitDetailPage;