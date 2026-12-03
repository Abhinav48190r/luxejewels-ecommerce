import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Check, Package, ArrowRight, Printer, Home, Truck, ChevronDown, ChevronUp,
  Sparkles, Layers, Info,
} from 'lucide-react';
import Loader from '../../components/common/Loader';
import OptimizedImage from '../../components/common/OptimizedImage';
import { uploadService } from '../../services/uploadService';
import { orderService } from '../../services/orderService';
import { inr, ORDER_STATUS, PAYMENT_STATUS, statusBadgeClass } from '../../utils/format';

const OrderSuccessPage = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedItems, setExpandedItems] = useState({});

  useEffect(() => {
    loadOrder();
  }, [orderId]);

  const loadOrder = async () => {
    try {
      const data = await orderService.getOrderById(orderId);
      if (data.success) setOrder(data.data);
      else setError(data.message || 'Order not found');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load order');
    } finally {
      setLoading(false);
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
      <div className="container-lux py-20 text-center">
        <Package size={48} className="text-obsidian-500 mx-auto mb-4" />
        <h1 className="font-serif text-3xl text-obsidian-50 mb-3">Order Not Found</h1>
        <p className="text-obsidian-400 mb-8">{error}</p>
        <Link to="/products" className="btn-liquid-gold inline-flex">
          Continue Shopping
        </Link>
      </div>
    );
  }

  const shipping = typeof order.shippingAddress === 'string'
    ? JSON.parse(order.shippingAddress)
    : order.shippingAddress;

  const st = ORDER_STATUS[order.status] || { label: order.status, tone: 'muted' };
  const isCod = order.paymentMethod === 'COD';
  const unpaidOnline = !isCod && order.paymentStatus !== 'PAID';

  return (
    <div className="min-h-screen py-16 lg:py-24 relative">
      <div className="glow-orb w-[700px] h-[700px] bg-gold-500/12 top-1/4 left-1/2 -translate-x-1/2" aria-hidden="true" />

      <div className="container-lux relative max-w-4xl">
        {/* Celebration Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-gold-300 to-gold-600 mb-8 shadow-gold-glow-strong relative">
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-gold-300 to-gold-600 blur-2xl opacity-60" />
            <Check size={40} className="text-[#0A0A0A] relative" strokeWidth={1.5} />
          </div>

          <p className="eyebrow mb-4">{unpaidOnline ? 'Order saved' : 'Order Confirmed'}</p>
          <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl font-bold text-obsidian-50 leading-[1.05] mb-6">
            Thank <span className="text-gradient-gold italic font-normal">You</span>
          </h1>
          <p className="text-obsidian-300 max-w-md mx-auto leading-relaxed">
            {unpaidOnline
              ? 'Your order is saved but the payment is not complete yet. You can finish it from My Orders.'
              : isCod
                ? "Your order has been received. You'll pay when it arrives — we'll let you know once it ships."
                : "Payment received — thank you. We're preparing your pieces with the utmost care and will let you know once they ship."}
          </p>
        </div>

        {/* Order Banner */}
        <div className="glass-panel p-8 md:p-10 mb-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

          <div className="grid sm:grid-cols-3 gap-6">
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-gold-500 mb-2">
                Order Number
              </p>
              <p className="font-mono text-lg text-obsidian-50">{order.orderNumber}</p>
            </div>
            <div className="sm:text-center sm:border-x border-obsidian-700/30 sm:px-6">
              <p className="text-[10px] uppercase tracking-[0.28em] text-gold-500 mb-2">
                Total
              </p>
              <p className="font-serif text-2xl text-gradient-gold tabular-nums">
                {inr(order.total)}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-[10px] uppercase tracking-[0.28em] text-gold-500 mb-2">
                Status
              </p>
              <span className={`inline-flex items-center px-3 py-1 rounded-full border text-[10px] uppercase tracking-[0.15em] font-semibold ${statusBadgeClass(unpaidOnline ? 'amber' : st.tone)}`}>{st.label}</span>
              <p className="text-xs text-obsidian-400 mt-2">{isCod ? 'Cash on delivery' : PAYMENT_STATUS[order.paymentStatus] || order.paymentStatus}</p>
            </div>
          </div>
        </div>

        {/* What Happens Next */}
        <div className="glass-panel p-8 md:p-10 mb-8">
          <h2 className="font-serif text-2xl text-obsidian-50 mb-8">
            What <span className="text-gradient-gold italic font-normal">Happens Next</span>
          </h2>

          <div className="grid sm:grid-cols-3 gap-8">
            {[
              { icon: Package, title: 'Preparing', desc: "We're carefully packing your order" },
              { icon: Truck, title: 'Shipping', desc: order.estimatedDelivery ? `Expected by ${new Date(order.estimatedDelivery).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}` : 'We will share the delivery date when it ships' },
              { icon: Home, title: 'Delivery', desc: 'At your doorstep, signature required' },
            ].map((step, i) => (
              <div key={i} className="text-center">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center mb-4 shadow-gold-glow">
                  <step.icon size={24} className="text-gold-400" strokeWidth={1.5} />
                </div>
                <p className="font-medium text-obsidian-50 mb-1">{step.title}</p>
                <p className="text-xs text-obsidian-400 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Items + Breakdown */}
        <div className="glass-panel p-8 mb-8">
          <h2 className="font-serif text-2xl text-obsidian-50 mb-6">
            Your <span className="text-gradient-gold italic font-normal">Order</span>
          </h2>

          <div className="space-y-4">
            {order.orderItems?.map((item) => {
              const bd = item.priceBreakdown || {};
              const isKit = item.itemType === 'KIT_PARENT';
              const snapshot = item.kitSnapshot || {};
              const expanded = expandedItems[item.id];
              const componentBreakdowns = snapshot.componentBreakdowns || [];

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-obsidian-700/30 bg-obsidian-700/10 overflow-hidden"
                >
                  <div className="p-4 flex items-center gap-4">
                    <div className="w-14 h-14 rounded-lg bg-obsidian-700/30 border border-obsidian-700/40 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {(isKit ? item.kit?.images?.[0]?.url : item.product?.images?.[0]?.url) ? (
                        <img src={uploadService.getOptimizedUrl(isKit ? item.kit.images[0].url : item.product.images[0].url, 160)} alt="" loading="lazy" className="w-full h-full object-cover" />
                      ) : isKit ? (
                        <Layers size={20} className="text-gold-400" strokeWidth={1.5} />
                      ) : (
                        <Package size={20} className="text-gold-400/70" strokeWidth={1.5} />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-obsidian-100 truncate">
                        {item.productName}
                      </p>
                      {(snapshot.configLabel || bd.snapshot?.configLabel) && (
                        <p className="text-xs text-obsidian-300 mt-0.5 line-clamp-2">{snapshot.configLabel || bd.snapshot?.configLabel}</p>
                      )}
                      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1 text-xs text-obsidian-500">
                        <span className="tabular-nums">
                          Qty {item.quantity} × {inr(item.price)}
                        </span>
                        {isKit && snapshot.componentCount && (
                          <span className="flex items-center gap-1 text-gold-500">
                            <Sparkles size={10} /> {snapshot.componentCount} pieces
                          </span>
                        )}
                        {item.variantSku && (
                          <span className="font-mono text-obsidian-600">
                            SKU: {item.variantSku}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="font-serif text-lg text-gradient-gold tabular-nums whitespace-nowrap">
                      {inr(item.total)}
                    </p>
                  </div>

                  {/* Breakdown toggle */}
                  {(bd.metal != null || componentBreakdowns.length > 0) && (
                    <div className="border-t border-obsidian-700/30">
                      <button
                        onClick={() => toggleItem(item.id)}
                        className="w-full px-4 py-2.5 text-[10px] uppercase tracking-[0.2em] font-semibold text-gold-500 hover:text-gold-400 hover:bg-gold-400/5 transition-colors flex items-center justify-center gap-2"
                      >
                        <Info size={11} />
                        {expanded ? 'Hide' : 'Show'} breakdown
                        {expanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                      </button>

                      {expanded && (
                        <div className="px-4 pb-4 space-y-3">
                          {/* Item-level summary */}
                          <div className="p-3 rounded-lg bg-white/[0.02] border border-white/5 space-y-1.5 text-xs">
                            {bd.metal > 0 && (
                              <Row label="Metal value" value={bd.metal} />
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
                              <Row label="Other charges" value={bd.hallmarking} />
                            )}
                            <div className="flex justify-between pt-2 mt-2 border-t border-white/10 font-medium">
                              <span className="text-obsidian-300">Subtotal</span>
                              <span className="text-obsidian-50 tabular-nums">
                                {inr(bd.subtotal)}
                              </span>
                            </div>
                            {bd.discount > 0 && (
                              <Row
                                label={`Discount${bd.discountPercent ? ` (${bd.discountPercent}%)` : ''}`}
                                value={-bd.discount}
                                green
                              />
                            )}
                            {bd.gst > 0 && <Row label="GST (3%)" value={bd.gst} />}
                            <div className="flex justify-between pt-2 mt-2 border-t border-gold-400/20 font-serif text-sm">
                              <span className="text-obsidian-50">Unit price</span>
                              <span className="text-gradient-gold font-semibold tabular-nums">
                                {inr(bd.unitTotal)}
                              </span>
                            </div>
                          </div>

                          {/* Kit component breakdown */}
                          {isKit && componentBreakdowns.length > 0 && (
                            <div className="pt-2">
                              <p className="text-[10px] uppercase tracking-[0.2em] text-gold-500/70 mb-2 flex items-center gap-1.5">
                                <Sparkles size={10} /> Component Breakdown
                              </p>
                              <div className="space-y-1.5">
                                {componentBreakdowns.map((c, i) => (
                                  <div
                                    key={c.id || i}
                                    className="flex items-center gap-2 p-2 rounded-lg bg-white/[0.02] border border-white/5 text-xs"
                                  >
                                    <div className="flex-1 min-w-0">
                                      <p className="text-obsidian-100 truncate">
                                        {c.name}
                                      </p>
                                      <p className="text-[10px] text-obsidian-500">
                                        {c.role}
                                        {c.componentSize && ` · ${c.componentSize}`}
                                        {c.fingerSlot && ` · ${c.fingerSlot}`}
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

          {/* Order totals */}
          <div className="mt-8 pt-6 border-t border-obsidian-700/30 space-y-2 text-sm">
            {order.metalValue > 0 && (
              <Row label="Metal value" value={order.metalValue} />
            )}
            {order.makingCharges > 0 && (
              <Row label="Making charges" value={order.makingCharges} />
            )}
            {order.stoneValue > 0 && (
              <Row label="Stones" value={order.stoneValue} />
            )}
            {order.hallmarkCharges > 0 && (
              <Row label="Other charges" value={order.hallmarkCharges} />
            )}

            <div className="flex justify-between pt-3 border-t border-obsidian-700/30 font-medium">
              <span className="text-obsidian-300">Subtotal</span>
              <span className="text-obsidian-50 tabular-nums">
                {inr(order.subtotal)}
              </span>
            </div>

            {parseFloat(order.discount) > 0 && (
              <Row label="Discount" value={-order.discount} green />
            )}
            <Row label="GST (3%)" value={order.tax} />
            <div className="flex justify-between">
              <span className="text-obsidian-400">Shipping</span>
              <span className={parseFloat(order.shippingFee) === 0 ? 'text-jade-500' : 'text-obsidian-100'}>
                {parseFloat(order.shippingFee) === 0
                  ? 'Complimentary'
                  : inr(order.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between pt-3 mt-3 border-t-2 border-gold-400/30 font-serif text-xl">
              <span className="text-obsidian-50">Total</span>
              <span className="text-gradient-gold font-bold tabular-nums">
                {inr(order.total)}
              </span>
            </div>
          </div>
        </div>

        {/* Shipping + Payment */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="glass-panel p-6">
            <h2 className="text-[10px] uppercase tracking-[0.28em] font-semibold text-gold-500 mb-4">
              Shipping To
            </h2>
            {shipping && (
              <div className="text-sm space-y-1 text-obsidian-300">
                <p className="font-medium text-obsidian-50">{shipping.fullName}</p>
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

          <div className="glass-panel p-6">
            <h2 className="text-[10px] uppercase tracking-[0.28em] font-semibold text-gold-500 mb-4">
              Payment
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-obsidian-400">Method</span>
                <span className="text-obsidian-100 font-medium">
                  {order.paymentMethod}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-obsidian-400">Status</span>
                <span className={order.paymentStatus === 'PAID' ? 'badge-jade' : 'badge-gold'}>
                  {order.paymentStatus}
                </span>
              </div>
              {order.couponCode && (
                <div className="flex justify-between">
                  <span className="text-obsidian-400">Coupon</span>
                  <span className="text-jade-500 font-mono">
                    {order.couponCode}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="print:hidden flex flex-col sm:flex-row gap-4 justify-center pt-4">
          <button
            onClick={() => window.print()}
            className="btn-glass justify-center gap-2"
          >
            <Printer size={16} />
            Print Receipt
          </button>
          <Link to="/account/orders" className="btn-glass justify-center gap-2">
            <Package size={16} />
            View Orders
          </Link>
          <Link
            to="/products"
            className="btn-liquid-gold justify-center gap-2 group"
          >
            Continue Shopping
            <ArrowRight
              size={16}
              className="group-hover:translate-x-1 transition-transform"
            />
          </Link>
        </div>

        <p className="print:hidden mt-10 text-center text-xs text-obsidian-500">
          You can follow this order any time from My Account → Orders.
        </p>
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

export default OrderSuccessPage;