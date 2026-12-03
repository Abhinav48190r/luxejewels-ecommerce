import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { orderService } from '../../services/orderService';
import { uploadService } from '../../services/uploadService';
import Breadcrumb from '../../components/common/Breadcrumb';
import ErrorState from '../../components/common/ErrorState';
import AccountNav from '../../components/account/AccountNav';
import { inr, ORDER_STATUS, statusBadgeClass } from '../../utils/format';
import { Package, ArrowRight, Layers, CreditCard } from 'lucide-react';

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'COMPLETED', label: 'Delivered' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

const thumbOf = (it) => it.product?.images?.[0]?.url || it.kit?.images?.[0]?.url || null;

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await orderService.getMyOrders({ page: 1, limit: 50 });
      if (response.success) setOrders(response.data || []);
      else setError(response.message || 'We could not load your orders.');
    } catch (err) {
      setError(err.response?.data?.message || 'We could not load your orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadOrders(); }, []);

  const filteredOrders = orders.filter((o) => {
    if (filter === 'ACTIVE') return ['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED'].includes(o.status);
    if (filter === 'COMPLETED') return o.status === 'DELIVERED';
    if (filter === 'CANCELLED') return ['CANCELLED', 'REFUNDED'].includes(o.status);
    return true;
  });

  return (
    <div className="min-h-screen relative">
      <div className="glow-orb w-[500px] h-[500px] bg-gold-500/8 -top-40 -left-40" aria-hidden="true" />

      <div className="container-lux py-8 lg:py-12 relative">
        <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'My Account', link: '/account' }, { label: 'Orders' }]} />

        <div className="mt-6 mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="eyebrow mb-3">Order History</p>
            <h1 className="font-serif text-4xl md:text-6xl font-bold text-obsidian-50">
              Your <span className="text-gradient-gold italic font-normal">Orders</span>
            </h1>
          </div>
          <Link to="/products" className="group inline-flex items-center gap-3 text-[10px] uppercase tracking-[0.24em] font-semibold text-obsidian-100 hover:text-gold-500 transition-colors">
            Continue Shopping <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <AccountNav className="mb-8" />

        {loading ? (
          <div className="space-y-4" aria-busy="true" aria-label="Loading orders">
            {[0, 1, 2].map((i) => <div key={i} className="glass-card h-40 animate-pulse" />)}
          </div>
        ) : error ? (
          <ErrorState title="Couldn't load your orders" message={error} onRetry={loadOrders} />
        ) : orders.length === 0 ? (
          <div className="glass-panel p-10 sm:p-16 text-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center mx-auto mb-6 shadow-gold-glow">
              <Package size={36} className="text-gold-400" strokeWidth={1.5} />
            </div>
            <h2 className="font-serif text-2xl text-obsidian-50 mb-3">No orders yet</h2>
            <p className="text-obsidian-400 mb-8">Your order history will appear here.</p>
            <Link to="/products" className="btn-liquid-gold inline-flex">Start Shopping</Link>
          </div>
        ) : (
          <>
            <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar pb-2" role="tablist" aria-label="Filter orders">
              {FILTERS.map((f) => (
                <button key={f.key} type="button" role="tab" aria-selected={filter === f.key} onClick={() => setFilter(f.key)}
                  className={`px-5 py-2.5 text-[10px] uppercase tracking-[0.2em] font-semibold whitespace-nowrap rounded-full border transition-all duration-300 ${filter === f.key ? 'bg-gold-400/15 text-gold-600 border-gold-400/50 shadow-gold-glow' : 'bg-obsidian-700/10 text-obsidian-400 border-obsidian-700/40 hover:text-obsidian-100 hover:border-obsidian-600/60'}`}>
                  {f.label}
                </button>
              ))}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="glass-panel p-12 text-center"><p className="text-obsidian-400">No orders in this category.</p></div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => {
                  const st = ORDER_STATUS[order.status] || { label: order.status, tone: 'muted' };
                  const items = order.orderItems || [];
                  const awaitingPayment = order.status === 'PENDING' && order.paymentStatus !== 'PAID' && order.paymentMethod !== 'COD';
                  const refundPending = order.status === 'CANCELLED' && order.paymentStatus === 'PAID';
                  return (
                    <div key={order.id} className="glass-card overflow-hidden relative">
                      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 sm:px-6 py-4 border-b border-obsidian-700/30 text-sm">
                        <div>
                          <p className="font-mono text-sm text-obsidian-100">{order.orderNumber}</p>
                          <p className="text-xs text-obsidian-400 mt-0.5">
                            {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                            {' · '}{items.length} {items.length === 1 ? 'item' : 'items'}
                          </p>
                        </div>
                        <span className={`inline-flex items-center px-3 py-1 rounded-full border text-[10px] uppercase tracking-[0.15em] font-semibold ${statusBadgeClass(awaitingPayment ? 'amber' : st.tone)}`}>
                          {refundPending ? 'Cancelled · refund pending' : st.label}
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6">
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="flex -space-x-3 flex-shrink-0">
                            {items.slice(0, 3).map((it) => {
                              const src = thumbOf(it);
                              return (
                                <div key={it.id} className="w-14 h-14 rounded-xl overflow-hidden border-2 border-obsidian-900 bg-obsidian-800 flex items-center justify-center">
                                  {src ? <img src={uploadService.getOptimizedUrl(src, 160)} alt="" loading="lazy" className="w-full h-full object-cover" />
                                    : it.kitId ? <Layers size={18} className="text-gold-400/60" /> : <Package size={18} className="text-gold-400/60" />}
                                </div>
                              );
                            })}
                            {items.length > 3 && (
                              <div className="w-14 h-14 rounded-xl border-2 border-obsidian-900 bg-obsidian-800 flex items-center justify-center text-xs text-obsidian-300 font-semibold">+{items.length - 3}</div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm text-obsidian-100 font-medium truncate">{items[0]?.productName}</p>
                            {items.length > 1 && <p className="text-xs text-obsidian-400">+ {items.length - 1} more</p>}
                            <p className="font-serif text-lg text-gradient-gold tabular-nums mt-1">{inr(order.total)}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 sm:flex-shrink-0">
                          {awaitingPayment && (
                            <Link to={`/account/orders/${order.id}`} className="btn-liquid-gold !py-2.5 !px-4 !text-xs relative z-10">
                              <CreditCard size={13} /> Pay now
                            </Link>
                          )}
                          <Link to={`/account/orders/${order.id}`}
                            className="group inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] font-semibold text-gold-500 hover:text-gold-400 transition-colors after:absolute after:inset-0 after:content-['']">
                            View details <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default OrdersPage;
