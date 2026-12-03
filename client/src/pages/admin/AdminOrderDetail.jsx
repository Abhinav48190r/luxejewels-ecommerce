import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { paymentService } from '../../services/paymentService';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import Breadcrumb from '../../components/common/Breadcrumb';
import {
  ArrowLeft, Package, User, MapPin, CreditCard,
  Printer, Mail, Phone, ChevronDown, ChevronUp,
  Layers, Sparkles, Info,
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminOrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [expandedItems, setExpandedItems] = useState({});

  useEffect(() => {
    loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadOrder = async () => {
    try {
      setLoading(true);
      const response = await adminService.getOrderById(id);
      if (response.success) setOrder(response.data);
      else setError(response.message || 'Order not found');
    } catch {
      setError('Failed to load order');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (status) => {
    if (!window.confirm(`Change status to ${status}?`)) return;
    setUpdating(true);
    try {
      const response = await adminService.updateOrderStatus(id, { status });
      if (response.success) {
        toast.success('Status updated');
        loadOrder();
      }
    } catch {
      toast.error('Failed to update');
    } finally {
      setUpdating(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Cancel this order? Stock will be restored.')) return;
    setUpdating(true);
    try {
      const response = await adminService.cancelOrder(id);
      if (response.success) {
        toast.success('Order cancelled');
        loadOrder();
      }
    } catch {
      toast.error('Failed to cancel');
    } finally {
      setUpdating(false);
    }
  };

  // Paid orders that were cancelled wait here until an admin approves the real refund
  const handleRefund = async () => {
    if (!window.confirm(`Send a refund of ₹${Math.round(Number(order.total)).toLocaleString('en-IN')} to the customer's original payment method? This can't be undone.`)) return;
    setUpdating(true);
    try {
      const response = await paymentService.refundPayment(id);
      if (response.success) {
        toast.success('Refund sent');
        loadOrder();
      }
    } catch (e) {
      toast.error(e.response?.data?.message || 'Refund failed');
    } finally {
      setUpdating(false);
    }
  };

  const toggleItem = (itemId) =>
    setExpandedItems((prev) => ({ ...prev, [itemId]: !prev[itemId] }));

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="p-6 lg:p-10">
        <ErrorState title="Order not found" message={error} onRetry={loadOrder} />
      </div>
    );
  }

  const shipping =
    typeof order.shippingAddress === 'string'
      ? JSON.parse(order.shippingAddress)
      : order.shippingAddress;

  const statuses = [
    'PENDING',
    'CONFIRMED',
    'PROCESSING',
    'PACKED',
    'SHIPPED',
    'DELIVERED',
  ];

  const statusBadge = {
    PENDING: 'badge-gold',
    CONFIRMED: 'badge-jade',
    PROCESSING: 'badge-gold',
    PACKED: 'badge-gold',
    SHIPPED: 'badge-jade',
    DELIVERED: 'badge-jade',
    CANCELLED: 'badge-ruby',
    REFUNDED: 'badge-gold',
  };

  const canCancel = ['PENDING', 'CONFIRMED'].includes(order.status);

  const fmt = (n) =>
    parseFloat(n || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const fmtInt = (n) => Math.round(parseFloat(n) || 0).toLocaleString('en-IN');

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <Breadcrumb
        items={[
          { label: 'Admin', link: '/admin' },
          { label: 'Orders', link: '/admin/orders' },
          { label: order.orderNumber },
        ]}
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mt-6 mb-10">
        <div>
          <button
            onClick={() => navigate('/admin/orders')}
            className="group inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] font-semibold text-obsidian-400 hover:text-gold-300 transition-colors mb-4"
          >
            <ArrowLeft
              size={12}
              className="group-hover:-translate-x-1 transition-transform"
            />
            Back to Orders
          </button>
          <p className="eyebrow mb-3">Order Details</p>
          <h1 className="font-serif text-3xl lg:text-4xl font-bold text-obsidian-50 font-mono">
            {order.orderNumber}
          </h1>
          <p className="text-obsidian-400 mt-3">
            Placed on{' '}
            {new Date(order.createdAt).toLocaleString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>

        <div className="flex gap-3 self-start md:self-auto">
          <button
            onClick={() => window.print()}
            className="btn-glass !py-3 !px-5 !text-xs"
          >
            <Printer size={14} />
            Print
          </button>
          {canCancel && (
            <button
              onClick={handleCancel}
              disabled={updating}
              className="px-5 py-3 text-[10px] uppercase tracking-[0.2em] font-semibold text-ruby-400 hover:bg-ruby-500/10 rounded-full border border-ruby-400/30 hover:border-ruby-400/60 transition-all disabled:opacity-50"
            >
              Cancel Order
            </button>
          )}
          {order.status === 'CANCELLED' && order.paymentStatus === 'PAID' && (
            <button
              onClick={handleRefund}
              disabled={updating}
              className="btn-liquid-gold !py-3 !px-5 !text-xs disabled:opacity-50"
            >
              Approve refund
            </button>
          )}
        </div>
      </div>

      {order.status === 'CANCELLED' && order.paymentStatus === 'PAID' && (
        <div className="glass-panel p-4 mb-6 border border-amber-500/30 text-sm text-amber-300" role="status">
          This order was cancelled after payment. The customer is waiting for a refund — press <b>Approve refund</b> to send it through Razorpay.
        </div>
      )}

      {/* Status bar */}
      <div className="glass-panel p-6 mb-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="flex items-center gap-4 flex-wrap">
            <span className={statusBadge[order.status]}>
              Status: {order.status}
            </span>
            <span className="text-obsidian-600 hidden md:inline">·</span>
            <span
              className={
                order.paymentStatus === 'PAID' ? 'badge-jade' : 'badge-gold'
              }
            >
              Payment: {order.paymentStatus}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {statuses.map((s) => (
              <button
                key={s}
                onClick={() => handleStatusChange(s)}
                disabled={updating || order.status === s}
                className={`px-4 py-2 text-[10px] uppercase tracking-[0.2em] font-semibold rounded-full border transition-all duration-300 ${
                  order.status === s
                    ? 'bg-gold-400/10 text-gold-300 border-gold-400/40 shadow-gold-glow'
                    : 'bg-white/[0.02] text-obsidian-400 border-white/8 hover:text-obsidian-100 hover:border-white/20'
                } disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left — Items + Timeline */}
        <div className="lg:col-span-2 space-y-6">
          {/* Items */}
          <div className="glass-panel overflow-hidden">
            <div className="p-6 border-b border-white/5 flex items-center gap-3">
              <Package size={16} className="text-gold-400" strokeWidth={1.75} />
              <h2 className="font-serif text-xl text-obsidian-50">
                Items{' '}
                <span className="text-gradient-gold italic font-normal">
                  ({order.orderItems?.length || 0})
                </span>
              </h2>
            </div>

            <div className="divide-y divide-white/5">
              {order.orderItems?.map((item) => {
                const bd = item.priceBreakdown || {};
                const isKit = item.itemType === 'KIT_PARENT';
                const snapshot = item.kitSnapshot || {};
                const componentBreakdowns = snapshot.componentBreakdowns || [];
                const expanded = expandedItems[item.id];

                return (
                  <div key={item.id}>
                    <div className="p-6 flex items-center gap-4">
                      <div className="w-14 h-14 rounded-xl bg-white/5 border border-white/8 flex items-center justify-center flex-shrink-0">
                        {isKit ? (
                          <Layers
                            size={18}
                            className="text-gold-400"
                            strokeWidth={1.5}
                          />
                        ) : (
                          <Package
                            size={18}
                            className="text-gold-400/60"
                            strokeWidth={1.5}
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-obsidian-100">
                          {item.productName}
                        </p>
                        {item.variantSku && (
                          <p className="text-[10px] font-mono text-obsidian-500 mt-1">
                            SKU: {item.variantSku}
                          </p>
                        )}
                        {(item.kitSnapshot?.configLabel || item.priceBreakdown?.snapshot?.configLabel) && (
                          <p className="text-xs text-gold-300/90 mt-1 leading-relaxed">
                            {item.kitSnapshot?.configLabel || item.priceBreakdown?.snapshot?.configLabel}
                          </p>
                        )}
                        {(item.kitSnapshot?.components || []).filter((c) => c.included).length > 0 && (
                          <ul className="text-[11px] text-obsidian-400 mt-1 space-y-0.5">
                            {item.kitSnapshot.components.filter((c) => c.included).map((c) => (
                              <li key={c.id}>• {c.name}{c.count > 1 ? ` × ${c.count}` : ''}{(c.units || []).some((u) => u.size) ? ` — size ${(c.units || []).map((u) => u.size || '—').join(', ')}` : ''}{c.weight ? ` · ${c.weight} g` : ''}</li>
                            ))}
                          </ul>
                        )}
                        <p className="text-xs text-obsidian-500 mt-1.5 tabular-nums">
                          Qty {item.quantity} × ₹{fmtInt(item.price)}
                        </p>
                        {isKit && snapshot.componentCount > 0 && (
                          <p className="text-[10px] text-gold-500 mt-1 flex items-center gap-1">
                            <Sparkles size={10} /> {snapshot.componentCount} pieces
                          </p>
                        )}
                      </div>
                      <p className="font-serif text-lg text-gradient-gold whitespace-nowrap tabular-nums">
                        ₹{fmtInt(item.total)}
                      </p>
                    </div>

                    {/* Breakdown toggle */}
                    {(bd.metal != null || componentBreakdowns.length > 0) && (
                      <div className="px-6 pb-4">
                        <button
                          onClick={() => toggleItem(item.id)}
                          className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] text-gold-500 hover:text-gold-400 transition-colors"
                        >
                          <Info size={11} />
                          {expanded ? 'Hide' : 'Show'} breakdown
                          {expanded ? (
                            <ChevronUp size={11} />
                          ) : (
                            <ChevronDown size={11} />
                          )}
                        </button>

                        {expanded && (
                          <div className="mt-3 p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2 text-sm">
                            {bd.metal > 0 && <Row label="Metal" value={bd.metal} />}
                            {bd.wastage > 0 && (
                              <Row label="Wastage" value={bd.wastage} />
                            )}
                            {bd.making > 0 && (
                              <Row label="Making charges" value={bd.making} />
                            )}
                            {bd.stones > 0 && (
                              <Row label="Stones" value={bd.stones} />
                            )}
                            {bd.hallmarking > 0 && (
                              <Row label="Hallmarking" value={bd.hallmarking} />
                            )}
                            <div className="flex justify-between pt-2 mt-2 border-t border-white/10 font-medium">
                              <span className="text-obsidian-300">Subtotal</span>
                              <span className="text-obsidian-50 tabular-nums">
                                ₹{fmt(bd.subtotal)}
                              </span>
                            </div>
                            {bd.discount > 0 && (
                              <Row
                                label="Discount"
                                value={-bd.discount}
                                green
                              />
                            )}
                            {bd.gst > 0 && (
                              <Row label="GST (3%)" value={bd.gst} />
                            )}
                            <div className="flex justify-between pt-2 mt-2 border-t border-gold-400/20 font-serif text-base">
                              <span className="text-obsidian-50">
                                Item total
                              </span>
                              <span className="text-gradient-gold font-semibold tabular-nums">
                                ₹{fmt(bd.lineTotal || bd.unitTotal)}
                              </span>
                            </div>

                            {/* Kit components */}
                            {isKit && componentBreakdowns.length > 0 && (
                              <div className="pt-3 mt-3 border-t border-white/10">
                                <p className="text-[10px] uppercase tracking-[0.15em] text-gold-500/80 mb-2 flex items-center gap-1.5">
                                  <Sparkles size={10} /> Components
                                </p>
                                <div className="space-y-1.5">
                                  {componentBreakdowns.map((c, i) => (
                                    <div
                                      key={c.id || i}
                                      className="flex items-center gap-2 text-xs p-2 rounded bg-white/[0.02]"
                                    >
                                      <div className="flex-1 min-w-0">
                                        <p className="text-obsidian-100 truncate">
                                          {c.name}
                                        </p>
                                        <p className="text-[10px] text-obsidian-500">
                                          {c.role}
                                          {c.componentSize &&
                                            ` · ${c.componentSize}`}
                                        </p>
                                      </div>
                                      <span className="text-obsidian-200 tabular-nums whitespace-nowrap">
                                        ₹{fmtInt(c.lineTotal || c.subtotal)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Timeline */}
          {order.statusHistory?.length > 0 && (
            <div className="glass-panel overflow-hidden">
              <div className="p-6 border-b border-white/5">
                <h2 className="font-serif text-xl text-obsidian-50">
                  Order{' '}
                  <span className="text-gradient-gold italic font-normal">
                    Timeline
                  </span>
                </h2>
              </div>
              <div className="p-6">
                <div className="relative pl-6">
                  <div className="absolute top-2 left-[7px] bottom-2 w-px bg-gradient-to-b from-gold-400/50 to-transparent" />
                  <div className="space-y-6">
                    {order.statusHistory.map((h, i) => (
                      <div key={h.id} className="relative">
                        <div
                          className={`absolute -left-6 top-1 w-3.5 h-3.5 rounded-full border-2 ${
                            i === 0
                              ? 'border-gold-400 bg-gold-400 shadow-gold-glow'
                              : 'border-white/20 bg-obsidian-900'
                          }`}
                        />
                        <p className="font-medium text-obsidian-50 text-sm">
                          {h.status}
                        </p>
                        {h.note && (
                          <p className="text-xs text-obsidian-400 mt-0.5">
                            {h.note}
                          </p>
                        )}
                        <p className="text-[10px] uppercase tracking-[0.2em] text-obsidian-500 mt-1.5">
                          {new Date(h.createdAt).toLocaleString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right — Sidebar */}
        <div className="space-y-6">
          {/* Customer */}
          <div className="glass-panel p-6">
            <div className="flex items-center gap-3 mb-4">
              <User size={16} className="text-gold-400" strokeWidth={1.75} />
              <h3 className="text-[10px] uppercase tracking-[0.24em] font-semibold text-gold-400/80">
                Customer
              </h3>
            </div>
            <p className="font-medium text-obsidian-50">{order.user?.name}</p>
            <div className="mt-3 pt-3 border-t border-white/5 space-y-2">
              <p className="text-xs text-obsidian-400 flex items-center gap-2">
                <Mail size={11} />
                {order.user?.email}
              </p>
              {shipping?.phone && (
                <p className="text-xs text-obsidian-400 flex items-center gap-2">
                  <Phone size={11} />
                  {shipping.phone}
                </p>
              )}
            </div>
          </div>

          {/* Shipping */}
          <div className="glass-panel p-6">
            <div className="flex items-center gap-3 mb-4">
              <MapPin size={16} className="text-gold-400" strokeWidth={1.75} />
              <h3 className="text-[10px] uppercase tracking-[0.24em] font-semibold text-gold-400/80">
                Shipping To
              </h3>
            </div>
            {shipping && (
              <div className="text-sm text-obsidian-300 space-y-0.5 leading-relaxed">
                <p className="font-medium text-obsidian-50">
                  {shipping.fullName}
                </p>
                <p>{shipping.addressLine1}</p>
                {shipping.addressLine2 && <p>{shipping.addressLine2}</p>}
                <p>
                  {shipping.city}, {shipping.state} {shipping.postalCode}
                </p>
                <p>{shipping.country}</p>
              </div>
            )}
          </div>

          {/* Payment Summary — full breakdown */}
          <div className="glass-panel p-6">
            <div className="flex items-center gap-3 mb-4">
              <CreditCard
                size={16}
                className="text-gold-400"
                strokeWidth={1.75}
              />
              <h3 className="text-[10px] uppercase tracking-[0.24em] font-semibold text-gold-400/80">
                Payment Summary
              </h3>
            </div>
            <div className="space-y-2.5 text-sm">
              {parseFloat(order.metalValue || 0) > 0 && (
                <Row label="Metal value" value={order.metalValue} />
              )}
              {parseFloat(order.makingCharges || 0) > 0 && (
                <Row label="Making charges" value={order.makingCharges} />
              )}
              {parseFloat(order.stoneValue || 0) > 0 && (
                <Row label="Stones" value={order.stoneValue} />
              )}
              {parseFloat(order.hallmarkCharges || 0) > 0 && (
                <Row label="Hallmarking" value={order.hallmarkCharges} />
              )}

              <div className="flex justify-between pt-3 border-t border-white/5 font-medium">
                <span className="text-obsidian-300">Subtotal</span>
                <span className="text-obsidian-50 tabular-nums">
                  ₹{fmt(order.subtotal)}
                </span>
              </div>

              {parseFloat(order.discount || 0) > 0 && (
                <Row label="Discount" value={-order.discount} green />
              )}
              <Row label="GST (3%)" value={order.tax} />

              <div className="flex justify-between">
                <span className="text-obsidian-400">Shipping</span>
                <span
                  className={
                    parseFloat(order.shippingFee) === 0
                      ? 'text-jade-400'
                      : 'text-obsidian-100'
                  }
                >
                  {parseFloat(order.shippingFee) === 0
                    ? 'Free'
                    : `₹${fmt(order.shippingFee)}`}
                </span>
              </div>

              <div className="flex justify-between pt-3 mt-3 border-t border-white/5 font-serif text-lg">
                <span className="text-obsidian-50">Total</span>
                <span className="text-gradient-gold font-bold tabular-nums">
                  ₹{fmt(order.total)}
                </span>
              </div>

              {order.couponCode && (
                <div className="flex justify-between pt-3 border-t border-white/5">
                  <span className="text-obsidian-400">Coupon</span>
                  <span className="text-jade-400 font-mono text-xs">
                    {order.couponCode}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Small row helper
const Row = ({ label, value, green }) => {
  const isNeg = value < 0;
  return (
    <div className="flex justify-between">
      <span className="text-obsidian-400">{label}</span>
      <span
        className={`tabular-nums ${
          green ? 'text-jade-400' : 'text-obsidian-100'
        }`}
      >
        {isNeg ? '− ' : ''}₹
        {Math.abs(value).toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
      </span>
    </div>
  );
};

export default AdminOrderDetail;