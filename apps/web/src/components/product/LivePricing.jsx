// Live, server-priced choices for products and sets made with the new pricing engine.
// The browser only sends choices; every number shown comes from POST /pricing/quote.
import { useEffect, useRef, useState } from 'react';
import { Sparkles, Truck, Hammer, CircleSlash } from 'lucide-react';
import pricingEngineService from '../../services/pricingEngineService';
import { inr } from '../../utils/format';


export function useLiveQuote({ productId, kitId, initialQuote }) {
  // `seeded` is the selection that came with the page quote; while it is still the
  // current selection there is nothing to re-price (no extra request on open)
  const seeded = useRef(initialQuote?.selection || {});
  const [sel, setSel] = useState(seeded.current);
  const [quote, setQuote] = useState(initialQuote || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const req = useRef(0);

  // the page loads the product (and its first quote) after this hook is created
  useEffect(() => {
    if (!initialQuote) return;
    seeded.current = initialQuote.selection || {};
    setQuote(initialQuote);
    setSel(seeded.current);
  }, [initialQuote]);

  useEffect(() => {
    if (!productId && !kitId) return undefined;
    if (sel === seeded.current) {
      // the price for this selection came with the page — and if the page loaded twice
      // (e.g. after signing in), cancel any re-quote that was waiting so "loading" can't stick
      req.current++;
      setLoading(false);
      return undefined;
    }
    const my = ++req.current;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const r = await pricingEngineService.quote({ productId, kitId, selection: sel });
        if (my === req.current) { setQuote(r.data); setError(''); }
      } catch (e) {
        if (my === req.current) setError(e.response?.data?.message || 'Could not update the price');
      } finally {
        if (my === req.current) setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [productId, kitId, sel]);

  return { sel, setSel, quote, loading, error };
}

const Pill = ({ on, onClick, soldOut, children }) => (
  <button type="button" onClick={onClick} aria-pressed={on} title={soldOut ? 'Sold out' : undefined}
    className={`min-h-[44px] px-5 rounded-xl border text-sm font-medium transition-all ${on ? 'border-gold-400 bg-gold-400/15 text-gold-600 shadow-gold-glow' : 'border-obsidian-700/40 text-obsidian-200 hover:border-gold-400/60 hover:bg-gold-400/5'} ${soldOut ? 'line-through opacity-60' : ''}`}>
    {children}{soldOut && <span className="sr-only"> (sold out)</span>}
  </button>
);
const Label = ({ children, right }) => (
  <div className="flex items-center justify-between mb-3">
    <h3 className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-500">{children}</h3>
    {right}
  </div>
);

// include: which groups to show — the Quick Add popup shows only metal, colour and size
export function ProductOptionPicker({ options, sel, resolved, onChange, onSizeGuide, include = ['metal', 'colour', 'size', 'stone'], soldOut = [] }) {
  const cur = resolved || sel || {};
  const show = (k) => include.includes(k);
  const metal = options.metals.find((m) => m.value === cur.v) || options.metals[0];
  return (
    <div className="space-y-6">
      {show('metal') && options.metals.length > 1 && (
        <div><Label>Metal</Label><div className="flex flex-wrap gap-2">
          {options.metals.map((m) => <Pill key={m.value} on={m.value === metal?.value} onClick={() => onChange({ ...cur, v: m.value, col: '' })}>{m.purity} {m.metal}</Pill>)}
        </div></div>
      )}
      {show('colour') && metal && metal.colours.length > 0 && (
        <div><Label>Colour{metal.colours.length === 1 ? `: ${metal.colours[0].name}` : ''}</Label>{metal.colours.length > 1 && <div className="flex flex-wrap gap-2">
          {metal.colours.map((c) => <Pill key={c.name} on={c.name === cur.col} onClick={() => onChange({ ...cur, col: c.name })}><span className="inline-block w-3.5 h-3.5 rounded-full mr-2 align-middle border border-black/20" style={{ background: c.hex }} />{c.name}</Pill>)}
        </div>}</div>
      )}
      {show('size') && options.sizes.length > 0 && (
        <div>
          <Label right={onSizeGuide ? <button type="button" onClick={onSizeGuide} className="text-xs uppercase tracking-[0.2em] text-gold-500 hover:text-gold-400 font-semibold underline-offset-4 hover:underline">Size guide</button> : null}>{options.sizeLabel}</Label>
          <div className="flex flex-wrap gap-2">
            {options.sizes.map((s) => <Pill key={s} soldOut={soldOut.includes(`${cur.v}|${cur.col}|${s}`)} on={String(s) === String(cur.sz)} onClick={() => onChange({ ...cur, sz: s })}>{s}</Pill>)}
          </div>
        </div>
      )}
      {show('stone') && options.stones.length > 0 && (
        <div><Label>Stone</Label><div className="flex flex-wrap gap-2">
          {options.stones.map((s) => <Pill key={s.key} on={s.key === cur.opt} onClick={() => onChange({ ...cur, opt: s.key })}>{s.label}</Pill>)}
        </div></div>
      )}
    </div>
  );
}

const DELIVERY_ICON = { ready: Truck, 'made-to-order': Hammer, out: CircleSlash };
export function DeliveryLine({ delivery, className = '' }) {
  if (!delivery) return null;
  const Icon = DELIVERY_ICON[delivery.state];
  return (
    <p className={`flex items-start gap-2 text-sm ${className}`} data-testid="delivery">
      <Icon size={16} className={`mt-0.5 shrink-0 ${delivery.state === 'out' ? 'text-ruby-500' : 'text-gold-500'}`} aria-hidden="true" />
      <span><b className="text-obsidian-50">{delivery.title}</b>{delivery.detail && <span className="text-obsidian-300"> · {delivery.detail}</span>}</span>
    </p>
  );
}

export function LivePriceCard({ quote, loading, error, quantity = 1, from, delivery }) {
  if (!quote) return null;
  const unavailable = quote.missing || quote.error || quote.offered === false;
  return (
    <div className="glass-card p-6" aria-live="polite" aria-busy={loading || undefined}>
      {unavailable ? (
        <p className="text-sm text-ruby-400">{quote.offered === false ? 'This combination is not available. Please choose another option.' : 'Price on request for this combination.'}</p>
      ) : (
        <>
          <div className="flex items-baseline gap-4 flex-wrap">
            {/* while a new option is priced, the old figure shimmers instead of jumping */}
            <span className={`font-serif text-4xl md:text-5xl font-bold text-gradient-gold tabular-nums transition-opacity ${loading ? 'animate-pulse opacity-50' : ''}`} data-testid="live-price">{inr(quote.total)}</span>
            {from && from < quote.total && <span className="text-xs text-obsidian-500">from {inr(from)}</span>}
          </div>
          <p className="text-xs text-obsidian-500 mt-2">Inclusive of {quote.gstPct}% GST</p>
          <DeliveryLine delivery={delivery} className="mt-4" />
          <div className="mt-6 pt-4 border-t border-obsidian-700/30 space-y-2 text-xs text-obsidian-400">
            {(quote.customer || []).map((l) => (
              <div key={l.label} className="flex justify-between"><span>{l.label === 'Other' ? 'Hallmarking & certificate' : l.label === 'Metal' ? `Metal${quote.weight ? ` (${quote.weight} g)` : ''}` : l.label}</span><span className="text-obsidian-100 tabular-nums">{inr(l.value)}</span></div>
            ))}
            <div className="flex justify-between"><span>GST ({quote.gstPct}%)</span><span className="text-obsidian-100 tabular-nums">{inr(quote.gst)}</span></div>
            {!!quote.rounding && <div className="flex justify-between"><span>Rounding</span><span className="text-obsidian-100 tabular-nums">{quote.rounding < 0 ? '− ' : ''}{inr(Math.abs(quote.rounding))}</span></div>}
            {quantity > 1 && (
              <div className="flex justify-between pt-3 mt-3 border-t border-obsidian-700/30 font-serif text-base font-semibold">
                <span className="text-obsidian-50">Total ({quantity} pieces)</span><span className="text-gradient-gold tabular-nums">{inr(quote.total * quantity)}</span>
              </div>
            )}
          </div>
          <div className="mt-4 pt-4 border-t border-obsidian-700/30 text-xs text-obsidian-500 flex items-center gap-2">
            <Sparkles size={10} className="text-gold-500" />
            Price follows today's {quote.ratePerGram ? `rate (${inr(quote.ratePerGram)}/g for this purity)` : 'metal rate'}
          </div>
        </>
      )}
      {error && <p className="text-xs text-ruby-400 mt-3">{error}</p>}
    </div>
  );
}
