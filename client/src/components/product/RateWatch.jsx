// Product page panel: 30-day metal rate chart (plain SVG) + "tell me when it drops to ₹X".
import { useEffect, useId, useMemo, useState } from 'react';
import { TrendingDown, TrendingUp, Minus, Bell, Loader2, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { pricingEngineService } from '../../services/pricingEngineService';
import { priceAlertService } from '../../services/priceAlertService';
import { useAuth } from '../../context/AuthContext';
import { inr } from '../../utils/format';

const W = 320, H = 88, PAD = 4;

function Sparkline({ points, label }) {
  const path = useMemo(() => {
    if (!points?.length) return '';
    const rates = points.map((p) => p.rate);
    const lo = Math.min(...rates), hi = Math.max(...rates);
    const span = hi - lo || hi * 0.01 || 1; // flat line sits in the middle
    const x = (i) => PAD + (i * (W - PAD * 2)) / Math.max(1, points.length - 1);
    const y = (r) => (hi === lo ? H / 2 : PAD + (H - PAD * 2) * (1 - (r - lo) / span));
    return points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.rate).toFixed(1)}`).join(' ');
  }, [points]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-24" role="img" aria-label={label} preserveAspectRatio="none">
      <path d={`${path} L${W - PAD},${H} L${PAD},${H} Z`} fill="var(--color-accent)" opacity="0.08" />
      <path d={path} fill="none" stroke="var(--color-accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

export default function RateWatch({ product, quote, metalId = 'gold' }) {
  const { user } = useAuth();
  const [hist, setHist] = useState(null);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [error, setError] = useState('');
  const ids = useId();

  useEffect(() => {
    let alive = true;
    pricingEngineService.history(metalId, 30).then((r) => { if (alive) setHist(r.data); }).catch(() => {});
    return () => { alive = false; };
  }, [metalId]);

  const price = Math.round(Number(quote?.total) || 0);
  useEffect(() => { if (price) setTarget(String(Math.floor((price * 0.95) / 100) * 100)); }, [price]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const t = Number(target);
    if (!(t > 0) || t >= price) { setError(`Enter an amount below ${inr(price)}`); return; }
    if (!user && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setError('Enter your email so we can tell you'); return; }
    setBusy(true);
    try {
      const r = await priceAlertService.create({ productId: product.id, targetPrice: t, selection: quote?.selection, email: user ? undefined : email.trim() });
      setDone(r.data);
      toast.success('Price alert set');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not set the alert');
    } finally {
      setBusy(false);
    }
  };

  const chg = hist?.changePct || 0;
  const Trend = chg > 0 ? TrendingUp : chg < 0 ? TrendingDown : Minus;

  return (
    <section className="border border-[var(--color-border)] p-5 space-y-4" style={{ borderRadius: 'var(--radius-lg)' }} aria-labelledby={`${ids}-t`}>
      {hist && (
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 id={`${ids}-t`} className="text-sm font-semibold text-obsidian-50">{hist.metal} rate · last 30 days</h3>
              <p className="text-xs text-obsidian-400">{hist.purity}, per {hist.unit} · today {inr(hist.current)}</p>
            </div>
            <span className={`inline-flex items-center gap-1 text-sm font-semibold tabular-nums ${chg > 0 ? 'text-ruby-400' : chg < 0 ? 'text-jade-400' : 'text-obsidian-300'}`}>
              <Trend size={15} aria-hidden="true" /> {chg > 0 ? '+' : ''}{chg.toFixed(2)}%
            </span>
          </div>
          <Sparkline points={hist.points} label={`${hist.metal} rate over 30 days, ${chg > 0 ? 'up' : chg < 0 ? 'down' : 'unchanged'} ${Math.abs(chg).toFixed(2)} percent`} />
          <div className="flex justify-between text-xs text-obsidian-400 tabular-nums">
            <span>{hist.points[0]?.date.slice(5).split('-').reverse().join('/')}</span>
            <span>{hist.changes ? `${hist.changes} rate change${hist.changes === 1 ? '' : 's'}` : 'No change this month'}</span>
            <span>Today</span>
          </div>
        </div>
      )}

      {done ? (
        <p className="flex items-start gap-2 text-sm text-jade-400" role="status">
          <Check size={16} className="shrink-0 mt-0.5" /> We&apos;ll email {user?.email || email} when this piece is {inr(done.targetPrice)} or less.
        </p>
      ) : !open ? (
        <button type="button" onClick={() => setOpen(true)} disabled={!price} className="btn-glass w-full !py-2.5">
          <Bell size={15} /> Tell me if the price drops
        </button>
      ) : (
        <form onSubmit={submit} className="space-y-3" noValidate>
          <div>
            <label htmlFor={`${ids}-p`} className="block text-sm font-medium text-obsidian-100 mb-1.5">Email me when it costs ₹… or less</label>
            <input id={`${ids}-p`} inputMode="numeric" className="input-glass tabular-nums" value={target} onChange={(e) => setTarget(e.target.value.replace(/[^\d]/g, ''))} />
            <p className="text-xs text-obsidian-400 mt-1">Today: {inr(price)} for the options you picked.</p>
          </div>
          {!user && (
            <div>
              <label htmlFor={`${ids}-e`} className="block text-sm font-medium text-obsidian-100 mb-1.5">Your email</label>
              <input id={`${ids}-e`} type="email" autoComplete="email" className="input-glass" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
          )}
          {error && <p className="text-sm text-ruby-400" role="alert">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="btn-liquid-gold flex-1 !py-2.5">{busy ? <Loader2 size={15} className="animate-spin" /> : <Bell size={15} />} Set alert</button>
            <button type="button" onClick={() => { setOpen(false); setError(''); }} className="btn-glass !py-2.5">Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
}
