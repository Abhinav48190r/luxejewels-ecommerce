import { useState, useEffect } from 'react';
import GiftNote from '../../components/checkout/GiftNote';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { orderService } from '../../services/orderService';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import Breadcrumb from '../../components/common/Breadcrumb';
import {
  ArrowLeft, Package, MapPin, CreditCard, Check, Truck,
  Printer, XCircle, Clock, ChevronDown, ChevronUp, Layers, Sparkles, Info,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { payForOrder } from '../../utils/razorpay';
import { INVOICE_AT } from '@luxe/shared/orderRules';
import { inr, ORDER_STATUS, PAYMENT_STATUS, refundOwed } from '../../utils/format';
import { uploadService } from '../../services/uploadService';

const OrderDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [expandedItems, setExpandedItems] = useState({});
  const [paying, setPaying] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    loadOrder();
  }, [id]);

  const loadOrder = async () => {
    try {
      setLoading(true);
      const response = await orderService.getOrderById(id);
      if (response.success) setOrder(response.data);
      else setError(response.message || 'Order not found');
    } catch (err) {
      setError('Failed to load order');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Cancel this order?')) return;
    setCancelling(true);
    try {
      const response = await orderService.cancelOrder(id);
      if (response.success) {
        toast.success('Order cancelled');
        loadOrder();
      } else {
        toast.error(response.message || 'Failed to cancel');
      }
    } catch (error) {
      toast.error('Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  const handlePayNow = async () => {
    setPaying(true);
    const shippingAddr = typeof order.shippingAddress === 'string' ? JSON.parse(order.shippingAddress) : order.shippingAddress;
    const r = await payForOrder({ orderId: order.id, user, address: shippingAddr });
    setPaying(false);
    if (r.status === 'paid') {
      toast.success('Payment successful!');
      navigate(`/order-success/${order.id}`);
    } else if (r.status === 'failed') {
      toast.error(r.message || 'Payment failed');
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
      <div className="container-lux py-20">
        <ErrorState title="Order not found" message={error} onRetry={loadOrder} />
      </div>
    );
  }

  const shipping =
    typeof order.shippingAddress === 'string'
      ? JSON.parse(order.shippingAddress)
      : order.shippingAddress;

  const steps = [
    { key: 'PENDING', label: 'Placed', icon: Clock },
    { key: 'CONFIRMED', label: 'Confirmed', icon: Check },
    { key: 'PROCESSING', label: 'Processing', icon: Package },
    { key: 'SHIPPED', label: 'Shipped', icon: Truck },
    { key: 'DELIVERED', label: 'Delivered', icon: Check },
  ];

  const stepIndex =
    {
      PENDING: 0,
      CONFIRMED: 1,
      PROCESSING: 2,
      PACKED: 2,
      SHIPPED: 3,
      DELIVERED: 4,
    }[order.status] ?? 0;

  const currentStep = stepIndex;
  const isCancelled = ['CANCELLED', 'REFUNDED'].includes(order.status);
  const canCancel = ['PENDING', 'CONFIRMED'].includes(order.status);

  const awaitingPayment = order.status === 'PENDING' && order.paymentStatus !== 'PAID' && order.paymentMethod !== 'COD';

  return (
    <div className="min-h-screen relative">
      <div
        className="glow-orb w-[500px] h-[500px] bg-gold-500/8 -top-40 -left-40"
        aria-hidden="true"
      />

      <div className="container-lux py-8 lg:py-12 relative">
        <Breadcrumb
          items={[
            { label: 'Home', link: '/' },
            { label: 'Orders', link: '/account/orders' },
            { label: order.orderNumber },
          ]}
        />

        {/* Header */}
        <div className="mt-6 mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <button
              onClick={() => navigate('/account/orders')}
              className="group inline-flex items-center gap-2 min-h-[44px] text-xs uppercase tracking-[0.24em] font-semibold text-obsidian-400 hover:text-gold-500 transition-colors mb-4"
            >
              <ArrowLeft
                size={12}
                className="group-hover:-translate-x-1 transition-transform"
              />
              Back to Orders
            </button>
            <p className="eyebrow mb-3">Order Details</p>
            <h1 className="font-serif text-3xl md:text-4xl lg:text-5xl font-bold text-obsidian-50 font-mono">
              {order.orderNumber}
            </h1>
            <p className="text-obsidian-400 mt-3">
              Placed on{' '}
              {new Date(order.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>

          <div className="flex gap-3 self-start md:self-auto">
            <Link to={`/invoice/${order.id}`} className="btn-glass !py-3 !px-5 !text-xs">
              <Printer size={14} />
              {INVOICE_AT.includes(order.status) ? 'Invoice' : 'Order summary'}
            </Link>
            {canCancel && (
              <button
                onClick={handleCancel}
                disabled={cancelling}
                className="px-5 py-3 text-xs uppercase tracking-[0.2em] font-semibold text-ruby-400 hover:bg-ruby-500/10 rounded-full border border-ruby-400/30 hover:border-ruby-400/60 transition-all disabled:opacity-50"
              >
                {cancelling ? 'Cancelling...' : 'Cancel Order'}
              </button>
            )}
          </div>
        </div>

        {awaitingPayment && (
          <div className="glass-card p-6 mb-8 border-l-2 !border-l-amber-400 flex flex-col sm:flex-row sm:items-center gap-4" role="status">
            <CreditCard size={22} className="text-amber-500 flex-shrink-0" strokeWidth={1.75} />
            <div className="flex-1">
              <p className="font-serif text-lg text-obsidian-50 mb-1">Payment not completed</p>
              <p className="text-sm text-obsidian-300">Your order is saved. Complete the payment of {inr(order.total)} and we'll start crafting it right away.</p>
            </div>
            <button type="button" onClick={handlePayNow} disabled={paying} className="btn-liquid-gold justify-center !py-3 disabled:opacity-60">
              {paying ? 'Opening payment…' : `Pay ${inr(order.total)}`}
            </button>
          </div>
        )}

        {/* Timeline */}
        {!isCancelled && (
          <div className="glass-panel p-8 lg:p-10 mb-8 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-px hidden" />

            <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
              <h2 className="font-serif text-xl text-obsidian-50">
                Order{' '}
                <span className="text-gradient-gold">
                  Progress
                </span>
              </h2>
              {order.trackingNumber && (
                <p className="text-xs text-obsidian-400">
                  Tracking:{' '}
                  <span className="font-mono text-obsidian-100">
                    {order.trackingNumber}
                  </span>
                </p>
              )}
            </div>

            <div className="relative">
              <div className="absolute top-6 left-6 right-6 h-px bg-obsidian-700/40 hidden md:block">
                <div
                  className="h-full bg-gold-500 transition-all duration-700 shadow-gold-glow"
                  style={{
                    width: `${(currentStep / (steps.length - 1)) * 100}%`,
                  }}
                />
              </div>

              <div className="relative flex justify-between flex-wrap gap-y-6">
                {steps.map((step, i) => {
                  const isDone = i <= currentStep;
                  const isCurrent = i === currentStep;
                  const Icon = step.icon;
                  return (
                    <div
                      key={step.key}
                      className="flex flex-col items-center min-w-[60px]"
                    >
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center relative z-10 transition-all duration-500 ${
                          isDone
                            ? 'bg-obsidian-50 text-obsidian-950 shadow-gold-glow'
                            : 'bg-obsidian-700/30 border-2 border-obsidian-700/50 text-obsidian-500'
                        } ${isCurrent ? 'ring-4 ring-gold-400/20 scale-110' : ''}`}
                      >
                        <Icon size={18} strokeWidth={1.75} />
                      </div>
                      <p
                        className={`mt-3 text-xs uppercase tracking-[0.2em] font-semibold text-center ${
                          isDone ? 'text-gold-500' : 'text-obsidian-500'
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {order.estimatedDelivery && order.status !== 'DELIVERED' && (
              <div className="mt-8 pt-8 border-t border-obsidian-700/30 flex items-center gap-3">
                <Truck size={16} className="text-gold-400" />
                <p className="text-sm text-obsidian-300">
                  <span className="text-obsidian-100 font-medium">
                    Estimated delivery:
                  </span>{' '}
                  {new Date(order.estimatedDelivery).toLocaleDateString('en-IN', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
            )}
          </div>
        )}

        {isCancelled && (
          <div className="glass-card p-6 mb-8 border-l-2 !border-l-ruby-400 flex items-start gap-4">
            <XCircle
              size={22}
              className="text-ruby-400 flex-shrink-0 mt-0.5"
              strokeWidth={1.75}
            />
            <div>
              <p className="font-serif text-lg text-obsidian-50 mb-1">
                {ORDER_STATUS[order.status]?.label || order.status}
              </p>
              <p className="text-sm text-obsidian-300">
                {order.paymentStatus === 'REFUNDED'
                  ? 'A refund has been processed to your original payment method. It usually reaches your account in 5–7 working days.'
                  : order.paymentStatus === 'PARTIALLY_REFUNDED'
                    ? 'Part of your payment has been refunded to your original payment method; the rest is on its way.'
                    : refundOwed(order)
                      ? 'This order has been cancelled. Your refund is being reviewed and will be sent to your original payment method shortly.'
                      : 'This order has been cancelled.'}
              </p>
            </div>
          </div>
        )}

        {/* Main content */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left: Items + History */}
          <div className="lg:col-span-2 space-y-6">
            {/* Items with breakdown */}
            <div className="glass-panel overflow-hidden">
              <div className="p-6 border-b border-obsidian-700/30">
                <h2 className="font-serif text-xl text-obsidian-50">
                  Items{' '}
                  <span className="text-gradient-gold">
                    ({order.orderItems?.length || 0})
                  </span>
                </h2>
              </div>

              <div className="divide-y divide-obsidian-700/30">
                {order.orderItems?.map((item) => {
                  const bd = item.priceBreakdown || {};
                  const isKit = item.itemType === 'KIT_PARENT';
                  const snapshot = item.kitSnapshot || {};
                  const componentBreakdowns = snapshot.componentBreakdowns || [];
                  const expanded = expandedItems[item.id];

                  return (
                    <div key={item.id}>
                      <div className="p-6 flex items-center gap-4">
                        <div className="w-16 h-16 rounded-xl bg-obsidian-700/20 border border-obsidian-700/40 flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {(isKit ? item.kit?.images?.[0]?.url : item.product?.images?.[0]?.url) ? (
                            <img src={uploadService.getOptimizedUrl(isKit ? item.kit.images[0].url : item.product.images[0].url, 160)} alt="" loading="lazy" className="w-full h-full object-cover" />
                          ) : isKit ? (
                            <Layers
                              size={22}
                              className="text-gold-400"
                              strokeWidth={1.5}
                            />
                          ) : (
                            <Package
                              size={22}
                              className="text-gold-400/70"
                              strokeWidth={1.5}
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-obsidian-100">
                            {item.productName}
                          </p>
                          {item.variantSku && (
                            <p className="text-xs font-mono uppercase text-obsidian-500 mt-1">
                              SKU: {item.variantSku}
                            </p>
                          )}
                          {(item.kitSnapshot?.configLabel || item.priceBreakdown?.snapshot?.configLabel) && (
                            <p className="text-xs text-obsidian-300 mt-1 leading-relaxed">
                              {item.kitSnapshot?.configLabel || item.priceBreakdown?.snapshot?.configLabel}
                            </p>
                          )}
                          <p className="text-xs text-obsidian-500 mt-1.5 tabular-nums">
                            Qty {item.quantity} × {inr(item.price)}
                          </p>
                          {isKit && snapshot.componentCount && (
                            <p className="text-xs text-gold-500 mt-1 flex items-center gap-1">
                              <Sparkles size={10} /> {snapshot.componentCount} pieces
                            </p>
                          )}
                        </div>
                        <p className="font-serif text-lg text-gradient-gold whitespace-nowrap tabular-nums">
                          {inr(item.total)}
                        </p>
                      </div>

                      {/* Breakdown toggle */}
                      {(bd.metal != null || componentBreakdowns.length > 0) && (
                        <div className="px-6 pb-4">
                          <button
                            onClick={() => toggleItem(item.id)}
                            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.15em] text-gold-500 hover:text-gold-400 transition-colors"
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
                              {bd.metal > 0 && (
                                <Row label="Metal" value={bd.metal} />
                              )}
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
                                <Row
                                  label="Other charges"
                                  value={bd.hallmarking}
                                />
                              )}
                              <div className="flex justify-between pt-2 mt-2 border-t border-white/10 font-medium">
                                <span className="text-obsidian-300">
                                  Subtotal
                                </span>
                                <span className="text-obsidian-50 tabular-nums">
                                  {inr(bd.subtotal)}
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
                                  {inr(bd.lineTotal || bd.unitTotal)}
                                </span>
                              </div>

                              {/* Kit components */}
                              {isKit && componentBreakdowns.length > 0 && (
                                <div className="pt-3 mt-3 border-t border-white/10">
                                  <p className="text-xs uppercase tracking-[0.15em] text-gold-500/80 mb-2 flex items-center gap-1.5">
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
                                          <p className="text-xs text-obsidian-500">
                                            {c.role}
                                            {c.componentSize &&
                                              ` · ${c.componentSize}`}
                                          </p>
                                        </div>
                                        <span className="text-obsidian-200 tabular-nums whitespace-nowrap">
                                          {inr(c.lineTotal || c.subtotal)}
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

            {/* Order timeline */}
            {order.statusHistory?.length > 0 && (
              <div className="glass-panel overflow-hidden">
                <div className="p-6 border-b border-obsidian-700/30">
                  <h2 className="font-serif text-xl text-obsidian-50">
                    Order{' '}
                    <span className="text-gradient-gold">
                      Timeline
                    </span>
                  </h2>
                </div>
                <div className="p-6">
                  <div className="relative pl-6">
                    <div className="absolute top-2 left-[7px] bottom-2 w-px bg-gold-500/40" />
                    <div className="space-y-6">
                      {order.statusHistory.map((history, i) => (
                        <div key={history.id} className="relative">
                          <div
                            className={`absolute -left-6 top-1 w-3.5 h-3.5 rounded-full border-2 ${
                              i === 0
                                ? 'border-gold-400 bg-gold-400 shadow-gold-glow'
                                : 'border-obsidian-600 bg-obsidian-900'
                            }`}
                          />
                          <p className="font-medium text-obsidian-50 text-sm">
                            {history.status}
                          </p>
                          {history.note && (
                            <p className="text-xs text-obsidian-400 mt-0.5">
                              {history.note}
                            </p>
                          )}
                          <p className="text-xs uppercase tracking-[0.2em] text-obsidian-500 mt-1.5">
                            {new Date(history.createdAt).toLocaleString(
                              'en-IN',
                              {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              },
                            )}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Summary */}
          <div className="space-y-6">
            <GiftNote order={order} />

            {/* Shipping */}
            <div className="glass-panel p-6">
              <div className="flex items-center gap-3 mb-4">
                <MapPin size={16} className="text-gold-400" strokeWidth={1.75} />
                <h3 className="text-xs uppercase tracking-[0.24em] font-semibold text-gold-500/80">
                  Shipping Address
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
                  {shipping.phone && (
                    <p className="text-xs text-obsidian-500 pt-2 mt-2 border-t border-obsidian-700/30">
                      {shipping.phone}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Payment Summary */}
            <div className="glass-panel p-6">
              <div className="flex items-center gap-3 mb-4">
                <CreditCard
                  size={16}
                  className="text-gold-400"
                  strokeWidth={1.75}
                />
                <h3 className="text-xs uppercase tracking-[0.24em] font-semibold text-gold-500/80">
                  Payment Summary
                </h3>
              </div>

              <div className="space-y-2.5 text-sm">
                {parseFloat(order.metalValue || 0) > 0 && (
                  <Row label="Metal & wastage" value={order.metalValue} />
                )}
                {parseFloat(order.makingCharges || 0) > 0 && (
                  <Row label="Making charges" value={order.makingCharges} />
                )}
                {parseFloat(order.stoneValue || 0) > 0 && (
                  <Row label="Stones" value={order.stoneValue} />
                )}
                {parseFloat(order.hallmarkCharges || 0) > 0 && (
                  <Row label="Other charges" value={order.hallmarkCharges} />
                )}

                <div className="flex justify-between pt-3 border-t border-obsidian-700/30 font-medium">
                  <span className="text-obsidian-300">Subtotal</span>
                  <span className="text-obsidian-50 tabular-nums">
                    {inr(order.subtotal)}
                  </span>
                </div>

                {parseFloat(order.discount || 0) > 0 && (
                  <Row label="Discount" value={-order.discount} green />
                )}
                <Row label="GST" value={order.tax} />

                <div className="flex justify-between">
                  <span className="text-obsidian-400">Shipping</span>
                  <span
                    className={
                      parseFloat(order.shippingFee) === 0
                        ? 'text-jade-500'
                        : 'text-obsidian-100'
                    }
                  >
                    {parseFloat(order.shippingFee) === 0
                      ? 'Free'
                      : inr(order.shippingFee)}
                  </span>
                </div>

                <div className="flex justify-between pt-3 mt-3 border-t border-obsidian-700/30 font-serif text-lg">
                  <span className="text-obsidian-50">Total</span>
                  <span className="text-gradient-gold font-bold tabular-nums">
                    {inr(order.total)}
                  </span>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-obsidian-700/30 space-y-3 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-obsidian-400">Payment Method</span>
                  <span className="text-obsidian-100 font-medium">
                    {order.paymentMethod === 'COD' ? 'Cash on delivery' : order.paymentMethod === 'RAZORPAY' ? 'Online (Razorpay)' : order.paymentMethod || '—'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-obsidian-400">Payment Status</span>
                  <span
                    className={
                      order.paymentStatus === 'PAID'
                        ? 'badge-jade'
                        : 'badge-gold'
                    }
                  >
                    {PAYMENT_STATUS[order.paymentStatus] || order.paymentStatus}
                  </span>
                </div>
              </div>
            </div>

            <Link to="/products" className="w-full btn-glass justify-center">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

// Small row helper
const Row = ({ label, value, green }) => {
  const n = Number(value) || 0;
  const isNeg = n < 0;
  return (
    <div className="flex justify-between">
      <span className="text-obsidian-400">{label}</span>
      <span
        className={`tabular-nums ${green ? 'text-jade-500' : 'text-obsidian-100'}`}
      >
        {isNeg ? '− ' : ''}{inr(Math.abs(n))}
      </span>
    </div>
  );
};

export default OrderDetailPage;