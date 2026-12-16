// Gift details of an order (customer + admin views). Renders nothing for normal orders.
import { Gift } from 'lucide-react';

export default function GiftNote({ order, admin = false, className = '' }) {
  if (!order?.isGift) return null;
  return (
    <div className={`glass-panel p-6 ${className}`}>
      <div className="flex items-center gap-3 mb-4">
        <Gift size={16} className="text-gold-400" strokeWidth={1.75} />
        <h3 className="text-xs uppercase tracking-[0.24em] font-semibold text-gold-500/80">
          {admin ? 'Gift order — pack accordingly' : 'Gift'}
        </h3>
      </div>
      <ul className="text-sm text-obsidian-300 space-y-1.5">
        <li>{order.giftWrap ? 'Gift wrapped' : 'No gift wrap'}</li>
        <li>{order.giftHidePrices ? 'Prices hidden on the slip in the box' : 'Prices shown on the slip'}</li>
      </ul>
      {order.giftMessage && (
        <blockquote className="mt-4 p-4 border-l-2 border-gold-400 bg-obsidian-800/40 text-obsidian-100 italic whitespace-pre-line break-words">
          “{order.giftMessage}”
        </blockquote>
      )}
    </div>
  );
}
