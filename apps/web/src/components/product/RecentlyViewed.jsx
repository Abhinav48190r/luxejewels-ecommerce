// Horizontal strip of pieces this visitor looked at recently (stored in the browser).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import OptimizedImage from '../common/OptimizedImage';
import { getRecent, clearRecent, RECENT_EVENT } from '../../utils/recentlyViewed';
import { inr } from '../../utils/format';

/** @param {{ exclude?: { type: string, slug: string }, title?: string, className?: string }} props */
export default function RecentlyViewed({ exclude, title = 'Recently viewed', className = '' }) {
  const [items, setItems] = useState(() => getRecent({ exclude }));

  useEffect(() => {
    const refresh = () => setItems(getRecent({ exclude }));
    refresh();
    window.addEventListener(RECENT_EVENT, refresh);
    window.addEventListener('storage', refresh); // other tabs
    return () => {
      window.removeEventListener(RECENT_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [exclude?.type, exclude?.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!items.length) return null;

  return (
    <section className={className} aria-labelledby="recent-title">
      <div className="flex items-end justify-between gap-4 mb-6">
        <div>
          <p className="eyebrow mb-2">Pick up where you left off</p>
          <h2 id="recent-title" className="font-serif text-2xl md:text-3xl font-bold text-obsidian-50">{title}</h2>
        </div>
        <button type="button" onClick={clearRecent} className="min-h-[44px] px-2 text-sm text-obsidian-400 hover:text-gold-500 underline underline-offset-4">
          Clear
        </button>
      </div>
      <ul className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 -mx-1 px-1">
        {items.map((it) => (
          <li key={`${it.type}-${it.slug}`} className="snap-start shrink-0 w-40 sm:w-48">
            <Link
              to={it.type === 'set' ? `/kits/${it.slug}` : `/products/${it.slug}`}
              className="group block focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <div className="aspect-square overflow-hidden bg-obsidian-800 border border-[var(--color-border)]" style={{ borderRadius: 'var(--radius-lg)' }}>
                {it.image ? (
                  <OptimizedImage src={it.image} alt={it.name} width={320} sizes="200px" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ) : null}
              </div>
              {it.label && <p className="mt-3 text-xs uppercase tracking-[0.08em] text-obsidian-400 truncate">{it.label}</p>}
              <p className="mt-1 text-sm font-medium text-obsidian-50 line-clamp-2 group-hover:text-gold-500 transition-colors">{it.name}</p>
              {it.price ? <p className="mt-1 text-sm tabular-nums text-obsidian-300">From {inr(Math.round(it.price))}</p> : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
