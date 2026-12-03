import { useState, useEffect, useRef } from 'react';
import { adminService } from '../../services/adminService';
import ErrorState from '../../components/common/ErrorState';
import { formatDateTime } from '../../utils/format';
import {
  Activity, Package, ShoppingCart, Users, Tag, RefreshCw, Search, Layers, Gem,
  Settings, Boxes, RotateCcw, UserCog, MessageSquare, FolderOpen, ChevronLeft, ChevronRight,
} from 'lucide-react';

const TYPES = {
  order: { label: 'Orders', icon: ShoppingCart },
  refund: { label: 'Refunds', icon: RotateCcw },
  product: { label: 'Products', icon: Package },
  set: { label: 'Sets', icon: Layers },
  pricing: { label: 'Pricing', icon: Gem },
  coupon: { label: 'Coupons', icon: Tag },
  catalog: { label: 'Catalogue', icon: FolderOpen },
  inventory: { label: 'Stock', icon: Boxes },
  customer: { label: 'Customers', icon: Users },
  staff: { label: 'Staff', icon: UserCog },
  review: { label: 'Reviews', icon: MessageSquare },
  settings: { label: 'Settings', icon: Settings },
};
const TABS = [['all', 'All'], ...Object.entries(TYPES).map(([k, v]) => [k, v.label])];

// "5 min ago" for recent rows, full date after a day
const when = (d) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return formatDateTime(d);
};

const AdminActivity = () => {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const req = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = async () => {
    const id = ++req.current;
    setLoading(true);
    setError('');
    try {
      const r = await adminService.getActivityLog({ type, search: query || undefined, page, limit: 30 });
      if (id !== req.current) return;
      setRows(r.data || []);
      setMeta(r.meta || {});
    } catch (e) {
      if (id === req.current) setError(e.response?.data?.message || 'Could not load the activity log');
    } finally {
      if (id === req.current) setLoading(false);
    }
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [type, query, page]);

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1200px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-8">
        <div>
          <p className="eyebrow mb-3">System</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Activity <span className="text-gradient-gold italic font-normal">Log</span>
          </h1>
          <p className="text-obsidian-400 mt-2">Every change made in the admin panel — who, what and when.</p>
        </div>
        <button type="button" onClick={load} className="group btn-glass self-start md:self-auto">
          <RefreshCw size={14} className="group-hover:rotate-180 transition-transform duration-500" /> Refresh
        </button>
      </div>

      <div className="flex gap-2 mb-5 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Filter activity">
        {TABS.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={type === k} onClick={() => { setType(k); setPage(1); }}
            className={`px-4 py-2.5 text-[10px] uppercase tracking-[0.2em] font-semibold whitespace-nowrap rounded-full border transition-all ${type === k ? 'bg-gold-400/15 text-gold-600 border-gold-400/50' : 'text-obsidian-400 border-obsidian-700/40 hover:text-obsidian-100'}`}>
            {l}
          </button>
        ))}
      </div>

      <div className="glass-panel p-4 sm:p-5 mb-6">
        <label htmlFor="act-search" className="sr-only">Search activity</label>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-obsidian-500" size={16} aria-hidden="true" />
          <input id="act-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by order number, product, coupon or person" className="input-glass pl-11" />
        </div>
      </div>

      {error ? (
        <ErrorState title="Couldn't load the activity log" message={error} onRetry={load} />
      ) : loading && rows.length === 0 ? (
        <div className="glass-panel divide-y divide-white/5" aria-busy="true">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-16 animate-pulse bg-white/[0.02]" />)}</div>
      ) : rows.length === 0 ? (
        <div className="glass-panel p-12 text-center">
          <Activity size={32} className="text-gold-400 mx-auto mb-4" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl text-obsidian-50 mb-2">Nothing here yet</h2>
          <p className="text-obsidian-400">{query || type !== 'all' ? 'No activity matches this filter.' : 'Changes made in the admin panel will be listed here.'}</p>
        </div>
      ) : (
        <ol className={`glass-panel divide-y divide-white/5 overflow-hidden ${loading ? 'opacity-60' : ''}`}>
          {rows.map((a) => {
            const T = TYPES[a.type] || { label: a.type, icon: Activity };
            const Icon = T.icon;
            return (
              <li key={a.id} className="flex items-start gap-4 p-4 sm:p-5">
                <span className="w-10 h-10 rounded-xl bg-gold-400/10 border border-gold-400/30 flex items-center justify-center shrink-0">
                  <Icon size={16} className="text-gold-500" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-obsidian-50 break-words">{a.summary}</p>
                  <p className="text-xs text-obsidian-400 mt-1">
                    {a.userName || 'Admin'} · <span className="uppercase tracking-[0.12em] text-[10px]">{T.label}</span>
                  </p>
                </div>
                <time dateTime={a.createdAt} title={formatDateTime(a.createdAt)} className="text-xs text-obsidian-400 whitespace-nowrap tabular-nums">{when(a.createdAt)}</time>
              </li>
            );
          })}
        </ol>
      )}

      {(meta.totalPages || 1) > 1 && !error && (
        <nav className="flex items-center justify-between mt-6" aria-label="Pages">
          <p className="text-xs text-obsidian-400 tabular-nums">Page {page} of {meta.totalPages} · {meta.total} entries</p>
          <div className="flex gap-2">
            <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((x) => x - 1)} className="p-2.5 rounded-lg border border-white/10 hover:bg-white/5 text-obsidian-200 disabled:opacity-30"><ChevronLeft size={14} /></button>
            <button type="button" aria-label="Next page" disabled={page >= meta.totalPages} onClick={() => setPage((x) => x + 1)} className="p-2.5 rounded-lg border border-white/10 hover:bg-white/5 text-obsidian-200 disabled:opacity-30"><ChevronRight size={14} /></button>
          </div>
        </nav>
      )}
    </div>
  );
};

export default AdminActivity;
