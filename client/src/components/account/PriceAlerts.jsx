// "My price alerts" on the account page.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { priceAlertService } from '../../services/priceAlertService';
import { inr } from '../../utils/format';

export default function PriceAlerts() {
  const [rows, setRows] = useState(null);

  const load = () => priceAlertService.mine().then((r) => setRows(r.data || [])).catch(() => setRows([]));
  useEffect(() => { load(); }, []);

  const remove = async (id) => {
    try { await priceAlertService.remove(id); toast.success('Alert removed'); load(); } catch { toast.error('Could not remove the alert'); }
  };

  if (!rows) return null;
  return (
    <section className="glass-panel p-6 sm:p-8" aria-labelledby="alerts-title">
      <div className="flex items-center gap-3 mb-5">
        <Bell size={18} className="text-gold-500" />
        <h2 id="alerts-title" className="font-serif text-2xl text-obsidian-50">Price alerts</h2>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-obsidian-400">No alerts yet. On any piece, choose “Tell me if the price drops”.</p>
      ) : (
        <ul className="divide-y divide-[var(--color-border)]">
          {rows.map((a) => (
            <li key={a.id} className="py-4 flex items-center gap-4">
              <div className="w-14 h-14 shrink-0 overflow-hidden bg-obsidian-800" style={{ borderRadius: 'var(--radius-control)' }}>
                {a.product?.image && <img src={a.product.image} alt="" loading="lazy" className="w-full h-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                {a.product ? <Link to={`/products/${a.product.slug}`} className="font-medium text-obsidian-50 hover:text-gold-500 line-clamp-1">{a.product.name}</Link> : <p className="text-obsidian-400">Piece no longer available</p>}
                <p className="text-sm text-obsidian-400 tabular-nums">
                  Target {inr(a.targetPrice)} · {a.notifiedAt ? <span className="text-jade-400">reached {inr(a.notifiedPrice)} — we emailed you</span> : a.currentPrice ? <>now {inr(a.currentPrice)}</> : 'watching'}
                </p>
              </div>
              <button type="button" onClick={() => remove(a.id)} aria-label={`Remove alert for ${a.product?.name || 'this piece'}`} className="w-11 h-11 inline-flex items-center justify-center text-obsidian-400 hover:text-ruby-400">
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
