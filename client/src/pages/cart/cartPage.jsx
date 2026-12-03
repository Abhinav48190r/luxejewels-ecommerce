import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import Loader from '../../components/common/Loader';
import Breadcrumb from '../../components/common/Breadcrumb';
import { uploadService } from '../../services/uploadService';
import { inr } from '../../utils/format';
import {
  ShoppingBag, Trash2, Minus, Plus, ArrowRight, ArrowLeft,
  Layers, Package, Shield, Truck, Award, Tag, Info, Heart,
  ChevronDown, ChevronUp,
} from 'lucide-react';
import toast from 'react-hot-toast';

const MAX_QTY = 10;

const CartPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { cart, loading, error, updateCartItem, removeCartItem, loadCart } = useCart();
  const { addToWishlist, isInWishlist } = useWishlist();
  const [updatingId, setUpdatingId] = useState(null);
  const [expandedItems, setExpandedItems] = useState({});

  useEffect(() => {
    if (isAuthenticated) loadCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const toggleBreakdown = (itemId) =>
    setExpandedItems((prev) => ({ ...prev, [itemId]: !prev[itemId] }));

  const handleQuantityChange = async (itemId, newQty) => {
    if (newQty < 1 || newQty > MAX_QTY) return;
    setUpdatingId(itemId);
    try {
      const result = await updateCartItem(itemId, newQty);
      if (!result.success) toast.error(result.message || 'Could not update the quantity');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRemove = async (item, name) => {
    if (!window.confirm(`Remove ${name} from your bag?`)) return;
    setUpdatingId(item.id);
    try {
      const result = await removeCartItem(item.id);
      if (result.success) toast.success('Removed from your bag');
      else toast.error(result.message || 'Could not remove the item');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMoveToWishlist = async (item) => {
    setUpdatingId(item.id);
    try {
      const pid = item.product?.id;
      if (!isInWishlist(pid)) {
        const added = await addToWishlist(pid);
        if (!added.success) { toast.error(added.message || 'Could not save to your wishlist'); return; }
      }
      const removed = await removeCartItem(item.id);
      if (removed.success) toast.success('Moved to your wishlist');
    } finally {
      setUpdatingId(null);
    }
  };

  const items = cart?.items || [];
  const totals = cart?.totals || {};
  const unavailable = cart?.unavailableCount || 0;
  const canCheckout = updatingId === null && unavailable === 0;

  if (loading && items.length === 0) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="container-lux py-12 lg:py-20 max-w-2xl mx-auto text-center">
        <div className="glass-panel p-10 sm:p-16">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center mx-auto mb-6 shadow-gold-glow">
            <ShoppingBag size={36} className="text-gold-400" strokeWidth={1.5} />
          </div>
          <h1 className="font-serif text-3xl text-obsidian-50 mb-4">Sign in to view your bag</h1>
          <Link to="/login" state={{ from: '/cart' }} className="btn-liquid-gold inline-flex">
            Sign In <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  if (error && items.length === 0) {
    return (
      <div className="container-lux py-12 lg:py-20 max-w-2xl mx-auto">
        <div className="glass-panel p-12 text-center" role="alert">
          <h1 className="font-serif text-3xl text-obsidian-50 mb-3">We couldn't load your bag</h1>
          <p className="text-obsidian-400 mb-8">{error} Your items are safe — please try again.</p>
          <button type="button" onClick={loadCart} className="btn-liquid-gold inline-flex">Try again</button>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-lux py-12 lg:py-20 max-w-2xl mx-auto">
        <div className="glass-panel p-10 sm:p-16 text-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/15 to-gold-700/5 border border-gold-400/25 flex items-center justify-center mx-auto mb-6 shadow-gold-glow">
            <ShoppingBag size={32} className="text-gold-400" strokeWidth={1.5} />
          </div>
          <h1 className="font-serif text-3xl text-obsidian-50 mb-4">Your bag is empty</h1>
          <p className="text-obsidian-400 mb-8">Discover timeless pieces crafted to last a lifetime.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/products" className="btn-liquid-gold">Shop Jewellery <ArrowRight size={16} /></Link>
            <Link to="/kits" className="btn-glass">Browse Sets</Link>
          </div>
        </div>
      </div>
    );
  }

  const amountToFreeShipping = Math.max(0, (totals.freeShippingAbove ?? 5000) - (totals.subtotal || 0));
  const itemCount = cart?.itemCount || 0;

  return (
    <div className="container-lux py-8 lg:py-12 pb-32 lg:pb-12">
      <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'Shopping Bag' }]} />

      <div className="mt-8 mb-10">
        <p className="eyebrow mb-3">Your Selection</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
          Shopping <span className="text-gradient-gold italic font-normal">Bag</span>
        </h1>
        <p className="text-obsidian-400 mt-2 tabular-nums">
          {itemCount} {itemCount === 1 ? 'item' : 'items'} · prices follow today's metal rate
        </p>
      </div>

      {amountToFreeShipping > 0 && (
        <div className="glass-panel p-4 mb-6 border border-gold-400/20">
          <div className="flex items-center gap-3">
            <Truck size={18} className="text-gold-400 flex-shrink-0" />
            <p className="text-sm text-obsidian-100">
              Add <span className="text-gold-500 font-semibold tabular-nums">{inr(amountToFreeShipping)}</span> more to unlock{' '}
              <span className="text-gold-500">free shipping</span>
            </p>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-8">
        {/* LEFT — ITEMS */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => {
            const isKit = item.type === 'KIT';
            const bd = item.priceBreakdown || {};
            const isExpanded = expandedItems[item.id];
            const busy = updatingId === item.id;

            const image = isKit ? item.kit?.image : item.product?.image;
            const name = isKit ? item.kit?.name : item.product?.name;
            const slug = isKit ? item.kit?.slug : item.product?.slug;
            const linkTo = isKit ? `/kits/${slug}` : `/products/${slug}`;
            const lines = (bd.lines || []).filter((l) => l.value);

            return (
              <div key={item.id} className={`glass-panel p-4 sm:p-5 relative overflow-hidden transition-opacity ${busy ? 'opacity-60' : ''} ${item.available === false ? 'border border-ruby-500/40' : ''}`}>
                {isKit && <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-gold-500 via-gold-400 to-gold-600" />}

                <div className="flex gap-4 lg:gap-6">
                  <Link to={linkTo} className="w-24 h-24 lg:w-32 lg:h-32 rounded-xl overflow-hidden bg-obsidian-800 flex-shrink-0 relative group" tabIndex={-1} aria-hidden="true">
                    {image ? (
                      <img src={uploadService.getOptimizedUrl(image, 400)} alt="" loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        {isKit ? <Layers size={28} className="text-gold-400/40" /> : <Package size={28} className="text-obsidian-500" />}
                      </div>
                    )}
                    {isKit && (
                      <span className="absolute top-1.5 left-1.5 bg-gold-500 text-white text-[9px] font-bold uppercase tracking-[0.15em] px-2 py-0.5 rounded">Set</span>
                    )}
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3 mb-1">
                      <div className="min-w-0">
                        <Link to={linkTo} className="font-serif text-base sm:text-lg text-obsidian-50 hover:text-gold-500 transition-colors line-clamp-2">
                          {name}
                        </Link>
                        <p className="text-[10px] uppercase tracking-[0.15em] mt-1 text-gold-500 font-semibold">
                          {isKit ? `Set · ${item.kit?.componentCount || 0} ${item.kit?.componentCount === 1 ? 'part' : 'parts'}` : item.product?.category?.name || 'Jewellery'}
                          {bd.weight ? <span className="text-obsidian-400 font-normal normal-case tracking-normal"> · {bd.weight} g</span> : null}
                        </p>
                      </div>
                      <button type="button" onClick={() => handleRemove(item, name)} disabled={busy}
                        aria-label={`Remove ${name} from bag`}
                        className="p-2 -m-1 text-obsidian-400 hover:text-ruby-400 hover:bg-ruby-500/10 rounded-lg transition-colors flex-shrink-0 disabled:opacity-40">
                        <Trash2 size={16} />
                      </button>
                    </div>

                    {item.configLabel && <p className="text-xs text-obsidian-300 mb-2 leading-relaxed">{item.configLabel}</p>}
                    {item.available === false && (
                      <p className="text-xs text-ruby-400 mb-2" role="alert">These options are no longer available. Please remove this item and choose again.</p>
                    )}
                    <p className="text-xs text-obsidian-400 mb-3 tabular-nums">{inr(bd.unitTotal)} each</p>

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center border border-white/10 rounded-full bg-white/[0.02]" role="group" aria-label={`Quantity of ${name}`}>
                        <button type="button" onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                          disabled={item.quantity <= 1 || busy} aria-label="Decrease quantity"
                          className="w-10 h-10 inline-flex items-center justify-center text-obsidian-300 hover:text-gold-500 transition-colors disabled:opacity-30">
                          <Minus size={13} />
                        </button>
                        <span className="text-sm text-obsidian-50 tabular-nums min-w-[28px] text-center font-semibold" aria-live="polite">{item.quantity}</span>
                        <button type="button" onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                          disabled={item.quantity >= MAX_QTY || busy || item.available === false} aria-label="Increase quantity"
                          className="w-10 h-10 inline-flex items-center justify-center text-obsidian-300 hover:text-gold-500 transition-colors disabled:opacity-30">
                          <Plus size={13} />
                        </button>
                      </div>
                      <p className="font-serif text-lg sm:text-xl text-gradient-gold tabular-nums">{inr(bd.lineTotal)}</p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                      <button type="button" onClick={() => toggleBreakdown(item.id)} aria-expanded={!!isExpanded}
                        className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] text-gold-500 hover:text-gold-400 transition-colors">
                        <Info size={11} /> {isExpanded ? 'Hide' : 'Price'} breakdown
                        {isExpanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                      </button>
                      {!isKit && item.product?.id && (
                        <button type="button" onClick={() => handleMoveToWishlist(item)} disabled={busy}
                          className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] text-obsidian-300 hover:text-gold-500 transition-colors disabled:opacity-40">
                          <Heart size={11} /> Move to wishlist
                        </button>
                      )}
                    </div>

                    {isExpanded && (
                      <div className="mt-3 p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2 text-sm animate-fade-up">
                        {lines.length > 0 ? (
                          lines.map((l, i) => <Row key={`${l.k}-${i}`} label={l.label} value={l.value} />)
                        ) : (
                          <>
                            <Row label="Metal" value={bd.metal} />
                            <Row label="Making charges" value={bd.making} />
                            <Row label="Stones" value={bd.stones} />
                          </>
                        )}
                        <Row label="Subtotal" value={bd.subtotal} bold />
                        <Row label="Coupon discount" value={-bd.discount} green />
                        <Row label="GST (3%)" value={bd.gst} />
                        {item.quantity > 1 && <p className="text-[11px] text-obsidian-400 pt-1">Above is per piece · × {item.quantity}</p>}
                        <div className="flex justify-between pt-2 mt-2 border-t border-gold-400/20 font-serif text-base">
                          <span className="text-obsidian-50">Item total</span>
                          <span className="text-gradient-gold font-semibold tabular-nums">{inr(bd.lineTotal)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <Link to="/products" className="inline-flex items-center gap-2 text-sm text-obsidian-400 hover:text-gold-500 transition-colors pt-4">
            <ArrowLeft size={14} /> Continue Shopping
          </Link>
        </div>

        {/* RIGHT — SUMMARY */}
        <div className="lg:col-span-1">
          <div className="glass-panel p-6 lg:sticky lg:top-24 relative">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />
            <h2 className="font-serif text-xl text-obsidian-50 mb-6 pb-6 border-b border-white/5">Order Summary</h2>

            <div className="space-y-3 text-sm">
              <Row label="Metal value" value={totals.metal} />
              <Row label="Making charges" value={totals.making} />
              <Row label="Stones" value={totals.stones} />
              <Row label="Other charges" value={totals.hallmarking} />
              <div className="flex justify-between pt-3 border-t border-white/5">
                <span className="text-obsidian-300 font-medium">Subtotal</span>
                <span className="text-obsidian-50 font-medium tabular-nums">{inr(totals.subtotal)}</span>
              </div>
              <Row label="Discount" value={-totals.discount} green />
              <Row label="GST (3%)" value={totals.gst} />
              <div className="flex justify-between">
                <span className="text-obsidian-400">Shipping</span>
                <span className={totals.shippingFee === 0 ? 'text-jade-400 font-medium' : 'text-obsidian-100 tabular-nums'}>
                  {totals.shippingFee === 0 ? 'Free' : inr(totals.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between pt-5 mt-5 border-t-2 border-gold-400/30">
                <span className="font-serif text-lg text-obsidian-50">Total</span>
                <div className="text-right">
                  <p className="font-serif text-2xl text-gradient-gold tabular-nums font-bold leading-none">{inr(totals.finalTotal)}</p>
                  <p className="text-[10px] text-obsidian-400 mt-1">incl. of all taxes</p>
                </div>
              </div>
            </div>

            <button type="button" onClick={() => navigate('/checkout')} disabled={!canCheckout}
              className="hidden lg:inline-flex btn-liquid-gold w-full justify-center mt-6 disabled:opacity-50">
              Proceed to Checkout <ArrowRight size={16} />
            </button>
            {unavailable > 0 && (
              <p className="text-xs text-ruby-400 mt-3 text-center" role="alert">Remove the item(s) marked unavailable to continue.</p>
            )}

            <div className="mt-6 pt-6 border-t border-white/5 grid grid-cols-3 gap-3">
              {[{ icon: Shield, label: 'Secure' }, { icon: Award, label: 'Certified' }, { icon: Truck, label: 'Insured' }].map((b) => (
                <div key={b.label} className="flex flex-col items-center gap-1.5">
                  <b.icon size={16} className="text-gold-400" strokeWidth={1.5} />
                  <span className="text-[9px] uppercase tracking-[0.15em] text-obsidian-400">{b.label}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-6 border-t border-white/5 flex items-center gap-2 text-xs text-obsidian-400">
              <Tag size={12} className="text-gold-500" />
              <span>Have a coupon? Apply it at checkout — it comes off the making charges.</span>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE STICKY CHECKOUT BAR */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-obsidian-900/95 backdrop-blur-md px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-4">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.18em] text-obsidian-400">Total · {itemCount} {itemCount === 1 ? 'item' : 'items'}</p>
            <p className="font-serif text-xl text-gradient-gold tabular-nums font-bold leading-tight">{inr(totals.finalTotal)}</p>
          </div>
          <button type="button" onClick={() => navigate('/checkout')} disabled={!canCheckout}
            className="btn-liquid-gold flex-1 justify-center !py-3 disabled:opacity-50">
            Checkout <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

// Small row helper — hides empty values; negative values show as a deduction
const Row = ({ label, value, bold, green }) => {
  const n = Number(value) || 0;
  if (!n) return null;
  return (
    <div className="flex justify-between gap-4">
      <span className={bold ? 'text-obsidian-300' : 'text-obsidian-400'}>{label}</span>
      <span className={`tabular-nums text-right ${green ? 'text-jade-400' : bold ? 'text-obsidian-50 font-medium' : 'text-obsidian-100'}`}>
        {n < 0 ? '− ' : ''}{inr(Math.abs(n))}
      </span>
    </div>
  );
};

export default CartPage;
