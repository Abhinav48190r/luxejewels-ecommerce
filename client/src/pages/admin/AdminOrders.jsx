import { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import ErrorState from '../../components/common/ErrorState';
import { inr, formatDate, PAYMENT_STATUS, PAYMENT_METHOD, adminOrderBadge, statusBadgeClass } from '../../utils/format';
import { Search, Package, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';

// tab → API filters (status may be a comma list)
const TABS = [
  { key: '', label: 'All orders', q: {} },
  { key: 'pay', label: 'Awaiting payment', q: { status: 'PENDING', paymentStatus: 'PENDING,FAILED', paymentMethod: 'RAZORPAY' } },
  { key: 'cod', label: 'New COD', q: { status: 'PENDING', paymentMethod: 'COD' } },
  { key: 'todo', label: 'To fulfil', q: { status: 'CONFIRMED,PROCESSING,PACKED' } },
  { key: 'shipped', label: 'Shipped', q: { status: 'SHIPPED' } },
  { key: 'delivered', label: 'Delivered', q: { status: 'DELIVERED' } },
  { key: 'refund', label: 'Refund pending', q: { status: 'CANCELLED', paymentStatus: 'PAID' } },
  { key: 'cancelled', label: 'Cancelled', q: { status: 'CANCELLED,REFUNDED' } },
];
const LIMIT = 15;

const Badge = ({ tone, children }) => (
  <span className={`inline-flex items-center px-2.5 py-1 rounded-full border text-xs uppercase tracking-[0.12em] font-semibold whitespace-nowrap ${statusBadgeClass(tone)}`}>{children}</span>
);

const AdminOrders = () => {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || '';
  const page = Math.max(1, parseInt(params.get('page')) || 1);
  const q = params.get('q') || '';

  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchText, setSearchText] = useState(q);
  const reqId = useRef(0);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, String(v)) : next.delete(k)));
    setParams(next, { replace: true });
  };

  // debounce typing into the URL (which triggers the search on the server)
  useEffect(() => {
    if (searchText === q) return undefined;
    const t = setTimeout(() => update({ q: searchText.trim(), page: '' }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  const load = async () => {
    const id = ++reqId.current;
    setLoading(true);
    setError('');
    try {
      const filters = (TABS.find((t) => t.key === tab) || TABS[0]).q;
      const res = await adminService.getOrders({ ...filters, search: q || undefined, page, limit: LIMIT });
      if (id !== reqId.current) return; // a newer request is on its way
      if (res.success) { setOrders(res.data || []); setMeta(res.meta || {}); }
      else setError(res.message || 'Could not load orders');
    } catch (e) {
      if (id === reqId.current) setError(e.response?.data?.message || 'Could not load orders');
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [tab, page, q]);

  const totalPages = meta.totalPages || 1;

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1600px] mx-auto">
      <div className="mb-8">
        <p className="eyebrow mb-3">Sales</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
          Orders
        </h1>
        <p className="text-obsidian-400 mt-2 tabular-nums">
          {meta.total ?? 0} {meta.total === 1 ? 'order' : 'orders'}{tab || q ? ' match' : ' in total'}
        </p>
      </div>

      <div className="flex gap-2 mb-5 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Filter orders">
        {TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key}
            onClick={() => update({ tab: t.key, page: '' })}
            className={`px-4 py-2.5 text-xs uppercase tracking-[0.2em] font-semibold whitespace-nowrap rounded-full border transition-all duration-300 ${tab === t.key ? 'bg-gold-400/15 text-gold-600 border-gold-400/50' : 'text-obsidian-400 border-obsidian-700/40 hover:text-obsidian-100 hover:border-obsidian-600/60'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="glass-panel p-4 sm:p-5 mb-6">
        <label htmlFor="order-search" className="sr-only">Search orders</label>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-obsidian-500" size={16} aria-hidden="true" />
          <input id="order-search" type="search" value={searchText} onChange={(e) => setSearchText(e.target.value)}
            placeholder="Order number, customer name, email, phone or tracking number"
            className="input-glass pl-11" />
        </div>
      </div>

      {error ? (
        <ErrorState title="Couldn't load orders" message={error} onRetry={load} />
      ) : loading && orders.length === 0 ? (
        <div className="glass-panel divide-y divide-white/5" aria-busy="true">
          {[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-16 animate-pulse bg-white/[0.02]" />)}
        </div>
      ) : orders.length === 0 ? (
        <div className="glass-panel p-12 sm:p-16 text-center">
          <Package size={32} className="text-gold-400 mx-auto mb-4" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl text-obsidian-50 mb-2">No orders found</h2>
          <p className="text-obsidian-400">{q ? `Nothing matches “${q}”.` : 'Orders will appear here as customers shop.'}</p>
        </div>
      ) : (
        <div className={`glass-panel overflow-hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {/* desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5 text-left text-xs font-semibold uppercase tracking-[0.2em] text-gold-500">
                  <th scope="col" className="px-5 py-4">Order</th>
                  <th scope="col" className="px-5 py-4">Customer</th>
                  <th scope="col" className="px-5 py-4">Total</th>
                  <th scope="col" className="px-5 py-4">Status</th>
                  <th scope="col" className="px-5 py-4">Payment</th>
                  <th scope="col" className="px-5 py-4">Date</th>
                  <th scope="col" className="px-5 py-4"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {orders.map((o) => {
                  const b = adminOrderBadge(o);
                  return (
                    <tr key={o.id} className="relative hover:bg-white/[0.03] transition-colors">
                      <td className="px-5 py-4">
                        <Link to={`/admin/orders/${o.id}`} className="font-mono text-xs text-obsidian-50 hover:text-gold-500 after:absolute after:inset-0 after:content-['']">{o.orderNumber}</Link>
                        {o.isGift && <span className="ml-2 inline-block px-1.5 py-0.5 text-xs font-semibold rounded bg-gold-400/15 text-gold-500">Gift</span>}
                        <p className="text-xs text-obsidian-400 mt-1 tabular-nums">{o.orderItems?.length || 0} {o.orderItems?.length === 1 ? 'item' : 'items'}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-obsidian-100">{o.user?.name || '—'}</p>
                        <p className="text-xs text-obsidian-400">{o.user?.email}</p>
                      </td>
                      <td className="px-5 py-4 font-serif text-base text-gradient-gold tabular-nums whitespace-nowrap">{inr(o.total)}</td>
                      <td className="px-5 py-4"><Badge tone={b.tone}>{b.label}</Badge></td>
                      <td className="px-5 py-4">
                        <p className={`text-xs font-medium ${o.paymentStatus === 'PAID' ? 'text-jade-400' : 'text-obsidian-200'}`}>{PAYMENT_STATUS[o.paymentStatus] || o.paymentStatus}</p>
                        <p className="text-xs text-obsidian-400">{PAYMENT_METHOD[o.paymentMethod] || o.paymentMethod || '—'}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-obsidian-400 tabular-nums whitespace-nowrap">{formatDate(o.createdAt)}</td>
                      <td className="px-5 py-4 text-right"><ArrowRight size={14} className="inline text-obsidian-500" aria-hidden="true" /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* mobile cards */}
          <ul className="md:hidden divide-y divide-white/5">
            {orders.map((o) => {
              const b = adminOrderBadge(o);
              return (
                <li key={o.id}>
                  <Link to={`/admin/orders/${o.id}`} className="block p-4 hover:bg-white/[0.03]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-xs text-obsidian-50">{o.orderNumber}{o.isGift && <span className="ml-2 px-1.5 py-0.5 text-xs font-sans font-semibold rounded bg-gold-400/15 text-gold-500">Gift</span>}</p>
                        <p className="text-sm text-obsidian-200 truncate mt-0.5">{o.user?.name || o.user?.email}</p>
                      </div>
                      <Badge tone={b.tone}>{b.label}</Badge>
                    </div>
                    <div className="flex items-center justify-between mt-2 text-xs">
                      <span className="text-obsidian-400">{formatDate(o.createdAt)} · {PAYMENT_STATUS[o.paymentStatus] || o.paymentStatus}</span>
                      <span className="font-serif text-base text-gradient-gold tabular-nums">{inr(o.total)}</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          {totalPages > 1 && (
            <nav className="flex items-center justify-between px-5 py-4 border-t border-white/5" aria-label="Pages">
              <p className="text-xs text-obsidian-400 tabular-nums">Page {page} of {totalPages}</p>
              <div className="flex items-center gap-2">
                <button type="button" aria-label="Previous page" onClick={() => update({ page: page - 1 > 1 ? page - 1 : '' })} disabled={page <= 1}
                  className="p-2.5 rounded-lg border border-white/10 hover:bg-white/5 text-obsidian-200 disabled:opacity-30"><ChevronLeft size={14} /></button>
                <button type="button" aria-label="Next page" onClick={() => update({ page: page + 1 })} disabled={page >= totalPages}
                  className="p-2.5 rounded-lg border border-white/10 hover:bg-white/5 text-obsidian-200 disabled:opacity-30"><ChevronRight size={14} /></button>
              </div>
            </nav>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminOrders;
