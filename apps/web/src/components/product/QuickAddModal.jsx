// Quick Add: the everyday choices (metal, colour, size, quantity) without leaving the listing.
// Anything bigger — stones, full details — lives on the product page ("More options").
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ArrowRight, ShoppingBag, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal';
import Loader from '../common/Loader';
import OptimizedImage from '../common/OptimizedImage';
import { productService } from '../../services/productService';
import { useCart } from '../../context/CartContext';
import { useLiveQuote, ProductOptionPicker, DeliveryLine } from './LivePricing';
import { deliveryFor, maxQty } from '../../utils/delivery';
import { inr } from '../../utils/format';

export default function QuickAddModal({ slug, isOpen, onClose }) {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState('');

  useEffect(() => {
    if (!isOpen || !slug) return undefined;
    let alive = true;
    setLoadError('');
    setQty(1);
    productService.getProductBySlug(slug)
      .then((r) => { if (alive) setProduct(r.data); })
      .catch((e) => { if (alive) setLoadError(e.response?.data?.message || 'Could not load this piece'); });
    return () => { alive = false; };
  }, [isOpen, slug]);

  const pricing = product?.pricing;
  const live = useLiveQuote({ productId: product?.id, initialQuote: pricing?.quote });
  const q = live.quote;
  const unavailable = !q || q.missing || q.error || q.offered === false;
  const delivery = unavailable ? null : deliveryFor(q.delivery, qty);
  const cantBuy = unavailable || delivery?.state === 'out';
  const stone = pricing?.options?.stones?.find((s) => s.key === (q?.selection || live.sel)?.opt);

  const add = async (thenCheckout) => {
    setBusy(thenCheckout ? 'buy' : 'add');
    const r = await addToCart(product.id, null, qty, null, q?.selection || live.sel, { openBag: !thenCheckout });
    setBusy('');
    if (!r.success) { toast.error(r.message); return; }
    onClose();
    if (thenCheckout) navigate('/checkout');
    else toast.success(`${product.name} added to your bag`);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={product?.name || 'Quick add'} size="lg">
      {loadError ? (
        <p className="text-sm text-ruby-400" role="alert">{loadError}</p>
      ) : !product ? (
        <div className="py-10 flex justify-center"><Loader size="lg" /></div>
      ) : !pricing ? (
        <div className="space-y-4">
          <p className="text-sm text-obsidian-300">This piece is made to order — choose its options on the product page.</p>
          <Link to={`/products/${product.slug}`} onClick={onClose} className="btn-liquid-gold">See options <ArrowRight size={16} /></Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-[200px_1fr] gap-6">
          <div className="hidden sm:block aspect-[4/5] bg-obsidian-800 overflow-hidden" style={{ borderRadius: 'var(--radius-lg)' }}>
            <OptimizedImage src={product.images?.[0]?.url} alt={product.images?.[0]?.altText || product.name} width={400} sizes="200px" className="w-full h-full object-cover" />
          </div>

          <div className="space-y-6 min-w-0">
            <div aria-live="polite">
              <p className={`text-3xl font-bold tabular-nums text-obsidian-50 transition-opacity ${live.loading ? 'opacity-50' : ''}`}>
                {unavailable ? '—' : inr(q.total * qty)}
              </p>
              <p className="text-xs text-obsidian-400 mt-1">
                {unavailable ? 'This combination is not available — try another option.' : `Incl. ${q.gstPct}% GST${qty > 1 ? ` · ${inr(q.total)} each` : ''} · today's metal rate`}
              </p>
            </div>

            <ProductOptionPicker
              options={pricing.options}
              sel={live.sel}
              resolved={q?.selection}
              onChange={live.setSel}
              soldOut={pricing.soldOut}
              include={['metal', 'colour', 'size']}
            />

            {stone && pricing.options.stones.length > 1 && (
              <p className="text-xs text-obsidian-400">
                Stone: <span className="text-obsidian-100">{stone.label}</span> · change it on the full product page
              </p>
            )}

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-obsidian-400 mb-2">Quantity</p>
              <div className="inline-flex items-center border border-obsidian-600" style={{ borderRadius: 'var(--radius-control)' }} role="group" aria-label="Quantity">
                <button type="button" aria-label="One less" disabled={qty <= 1} onClick={() => setQty((n) => n - 1)} className="w-11 h-11 inline-flex items-center justify-center disabled:opacity-30"><Minus size={14} /></button>
                <span className="w-10 text-center font-semibold tabular-nums text-obsidian-50" aria-live="polite">{qty}</span>
                <button type="button" aria-label="One more" disabled={qty >= maxQty(q?.delivery)} onClick={() => setQty((n) => n + 1)} className="w-11 h-11 inline-flex items-center justify-center disabled:opacity-30"><Plus size={14} /></button>
              </div>
            </div>

            <DeliveryLine delivery={delivery} />

            {live.error && <p className="text-xs text-ruby-400" role="alert">{live.error}</p>}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button type="button" className="btn-glass" disabled={cantBuy || live.loading || !!busy} onClick={() => add(false)}>
                <ShoppingBag size={16} /> {busy === 'add' ? 'Adding…' : 'Add to bag'}
              </button>
              <button type="button" className="btn-liquid-gold" disabled={cantBuy || live.loading || !!busy} onClick={() => add(true)}>
                <Zap size={16} /> {busy === 'buy' ? 'One moment…' : 'Buy now'}
              </button>
            </div>

            <Link to={`/products/${product.slug}`} onClick={onClose} className="inline-flex items-center gap-1.5 text-sm font-medium text-obsidian-200 hover:text-obsidian-50 underline underline-offset-4">
              More options &amp; full details <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      )}
    </Modal>
  );
}
