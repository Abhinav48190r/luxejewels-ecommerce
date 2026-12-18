// "Add ₹X more for free shipping" with a progress bar. Judged on the goods value after any coupon,
// the same as the server.
import { Truck } from 'lucide-react';
import { inr } from '../../utils/format';

interface Totals { subtotal?: number; discount?: number; freeShippingAbove?: number | null }

export const freeShippingLeft = (t: Totals) => {
  const threshold = Number(t.freeShippingAbove) || 0;
  const goods = Math.max(0, (Number(t.subtotal) || 0) - (Number(t.discount) || 0));
  return { threshold, left: threshold > 0 ? Math.max(0, threshold - goods) : 0, goods };
};

export default function FreeShippingProgress({ totals, compact = false }: { totals: Totals; compact?: boolean }) {
  const { threshold, left, goods } = freeShippingLeft(totals);
  if (!threshold) return null;
  const pct = Math.min(100, Math.round((goods / threshold) * 100));
  return (
    <div className={compact ? 'px-5 py-3 border-b border-obsidian-700' : 'glass-panel p-4 mb-6 border border-gold-400/20'} data-testid="free-shipping">
      <div className="flex items-center gap-3 mb-2">
        <Truck size={compact ? 15 : 18} className="text-gold-400 flex-shrink-0" aria-hidden="true" />
        <p className={compact ? 'text-xs text-obsidian-300' : 'text-sm text-obsidian-100'}>
          {left > 0
            ? <>Add <b className="text-gold-500 font-semibold tabular-nums">{inr(left)}</b> more for free shipping</>
            : <>You get <b className="text-gold-500 font-semibold">free shipping</b></>}
        </p>
      </div>
      <div className="h-1.5 rounded-full bg-obsidian-700/50 overflow-hidden" role="progressbar" aria-label="Towards free shipping" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div className="h-full bg-gold-400 transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
