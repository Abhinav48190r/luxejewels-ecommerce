// Slide-in bag shown right after "Add to bag": see what's in it and go straight to checkout.
import { useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { X, Layers, Package, Trash2, ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import OptimizedImage from '../common/OptimizedImage';
import { inr } from '../../utils/format';

export default function MiniBag() {
  const { cart, bagOpen, closeBag, removeCartItem, loading, adding } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const closeRef = useRef(null);
  const items = cart.items || [];
  const totals = cart.totals || {};

  // close when the page changes; Esc closes; focus the close button when it opens
  useEffect(() => { closeBag(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [location.pathname]);
  useEffect(() => {
    if (!bagOpen) return undefined;
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') closeBag(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [bagOpen, closeBag]);

  if (!bagOpen) return null;
  const freeLeft = Math.max(0, (totals.freeShippingAbove ?? 0) - (totals.subtotal || 0));
  const blocked = (cart.unavailableCount || 0) > 0;

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Your bag">
      <button type="button" className="absolute inset-0 bg-obsidian-950/60 cursor-default" aria-label="Close bag" tabIndex={-1} onClick={closeBag} />
      <aside className="absolute right-0 top-0 h-full w-full max-w-md bg-obsidian-950 border-l border-obsidian-700 flex flex-col animate-fade-in">
        <header className="flex items-center justify-between px-5 py-4 border-b border-obsidian-700">
          <h2 className="text-lg font-bold text-obsidian-50">Your bag <span className="text-obsidian-400 font-medium tabular-nums">({cart.itemCount || 0})</span></h2>
          <button ref={closeRef} type="button" onClick={closeBag} aria-label="Close bag" className="w-11 h-11 -mr-2 inline-flex items-center justify-center text-obsidian-300 hover:text-obsidian-50"><X size={20} /></button>
        </header>

        {adding && (
          <p className="px-5 py-3 text-sm text-obsidian-200 border-b border-obsidian-700 flex items-center gap-2" role="status">
            <span className="w-4 h-4 rounded-full border-2 border-obsidian-600 border-t-obsidian-50 animate-spin" aria-hidden="true" />
            Adding to your bag…
          </p>
        )}

        {freeLeft > 0 && items.length > 0 && (
          <p className="px-5 py-3 text-xs text-obsidian-300 border-b border-obsidian-700">Add <b className="text-obsidian-50 tabular-nums">{inr(freeLeft)}</b> more for free shipping</p>
        )}

        <ul className={`flex-1 overflow-y-auto divide-y divide-obsidian-700 ${loading ? 'opacity-60' : ''}`}>
          {items.length === 0 && !adding && (
            <li className="p-8 text-center">
              <p className="text-sm text-obsidian-400 mb-5">Your bag is empty.</p>
              <Link to="/products" onClick={closeBag} className="btn-liquid-gold">Explore jewellery <ArrowRight size={16} /></Link>
            </li>
          )}
          {items.map((it) => {
            const isKit = it.type === 'KIT';
            const name = isKit ? it.kit?.name : it.product?.name;
            const image = isKit ? it.kit?.image : it.product?.image;
            const href = isKit ? `/kits/${it.kit?.slug}` : `/products/${it.product?.slug}`;
            return (
              <li key={it.id} className="flex gap-4 p-5">
                <Link to={href} className="w-20 h-24 shrink-0 bg-obsidian-800 overflow-hidden rounded-lg" tabIndex={-1} aria-hidden="true">
                  {image ? <OptimizedImage src={image} alt="" width={160} sizes="80px" className="w-full h-full object-cover" />
                    : <span className="w-full h-full flex items-center justify-center">{isKit ? <Layers size={20} className="text-obsidian-500" /> : <Package size={20} className="text-obsidian-500" />}</span>}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={href} className="text-sm font-semibold text-obsidian-50 hover:underline underline-offset-4 line-clamp-2">{name}</Link>
                  {it.configLabel && <p className="text-xs text-obsidian-400 mt-1 line-clamp-2">{it.configLabel}</p>}
                  {it.available === false && <p className="text-xs text-ruby-600 mt-1" role="alert">No longer available — please remove</p>}
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-obsidian-400 tabular-nums">Qty {it.quantity}</span>
                    <span className="text-sm font-bold text-obsidian-50 tabular-nums">{inr(it.priceBreakdown?.lineTotal ?? it.total)}</span>
                  </div>
                </div>
                <button type="button" onClick={() => removeCartItem(it.id)} aria-label={`Remove ${name} from bag`} className="self-start w-11 h-11 -mt-2 -mr-2 inline-flex items-center justify-center text-obsidian-400 hover:text-ruby-600"><Trash2 size={15} /></button>
              </li>
            );
          })}
        </ul>

        {items.length > 0 && (
          <footer className="border-t border-obsidian-700 p-5 space-y-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-obsidian-300">Total <span className="text-xs text-obsidian-400">incl. GST & shipping</span></span>
              <span className="text-xl font-bold text-obsidian-50 tabular-nums">{inr(totals.finalTotal)}</span>
            </div>
            <button type="button" disabled={blocked} onClick={() => { closeBag(); navigate('/checkout'); }} className="btn-liquid-gold w-full">
              Checkout <ArrowRight size={16} />
            </button>
            <Link to="/cart" onClick={closeBag} className="btn-glass w-full">View bag</Link>
            {blocked && <p className="text-xs text-ruby-600 text-center" role="alert">Remove the unavailable item to continue.</p>}
          </footer>
        )}
      </aside>
    </div>
  );
}
