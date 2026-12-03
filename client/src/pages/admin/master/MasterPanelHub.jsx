import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Breadcrumb from '../../../components/common/Breadcrumb';
import { masterService } from '../../../services/masterService';
import {
  Gem, Coins, Palette, Hammer, Sparkles, Diamond, Hexagon,
  Ruler, Scale, Gift, RotateCcw, Users, ArrowRight,
} from 'lucide-react';
import { MASTER_CONFIGS, STORE_LIST_ORDER } from '../../../config/masterConfigs';

const ICON_MAP = {
  Gem, Coins, Palette, Hammer, Sparkles, Diamond, Hexagon,
  Ruler, Scale, Gift, RotateCcw, Users,
};

const MasterPanelHub = () => {
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const r = await masterService.getStats();
      if (r.success) setStats(r.data || {});
    } catch (e) {
      console.error('[MasterPanelHub] stats error:', e);
    } finally {
      setLoading(false);
    }
  };

  // Total items across all masters
  const totalItems = STORE_LIST_ORDER.map((k) => stats[k] || {}).reduce(
    (sum, s) => sum + (s.count || 0),
    0,
  );

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      <Breadcrumb
        items={[
          { label: 'Admin', link: '/admin' },
          { label: 'Master Panel' },
        ]}
      />

      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mt-6 mb-10">
        <div>
          <p className="eyebrow mb-3">Configuration</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Store{' '}
            <span className="text-gradient-gold italic font-normal">lists</span>
          </h1>
          <p className="text-obsidian-400 mt-2 max-w-2xl">
            Supporting lists for the catalogue — styles, occasions, certificates,
            karigars and similar. Metals, purities, stones, making charges and sizes
            (everything that sets a price) live in the{' '}
            <Link to="/admin/pricing" className="text-gold-500 underline">Pricing Master</Link>.
          </p>
        </div>

        {/* Quick summary */}
        <div className="glass-card px-6 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center">
            <LayoutGridIcon />
          </div>
          <div>
            <p className="font-serif text-3xl font-bold text-obsidian-50 tabular-nums leading-none">
              {totalItems}
            </p>
            <p className="text-[10px] uppercase tracking-[0.24em] text-gold-400/80 mt-1">
              Total Items
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {STORE_LIST_ORDER.map((key) => {
          const cfg = MASTER_CONFIGS[key];
          const Icon = ICON_MAP[cfg.icon] || Gem;
          const count = stats[key]?.count || 0;

          return (
            <Link
              key={key}
              to={`/admin/master/${key}`}
              className="group glass-card p-6 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/30 to-transparent" />

              <div className="flex items-start justify-between mb-5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Icon size={20} className="text-gold-400" strokeWidth={1.5} />
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="text-[10px] uppercase tracking-[0.2em] font-semibold text-gold-400 bg-gold-400/10 border border-gold-400/30 px-2.5 py-1 rounded-full tabular-nums">
                    {count} {count === 1 ? 'item' : 'items'}
                  </span>
                  <ArrowRight
                    size={16}
                    className="text-obsidian-500 group-hover:text-gold-400 group-hover:translate-x-1 transition-all duration-300"
                  />
                </div>
              </div>

              <h3 className="font-serif text-lg text-obsidian-50 mb-1">
                {cfg.title}
              </h3>
              <p className="text-xs text-obsidian-400 leading-relaxed">
                {cfg.description}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

// Inline icon component
const LayoutGridIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="text-gold-400"
  >
    <rect x="3" y="3" width="7" height="7" />
    <rect x="14" y="3" width="7" height="7" />
    <rect x="14" y="14" width="7" height="7" />
    <rect x="3" y="14" width="7" height="7" />
  </svg>
);

export default MasterPanelHub;