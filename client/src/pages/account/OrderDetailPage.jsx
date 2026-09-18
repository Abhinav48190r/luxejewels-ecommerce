import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { orderService } from '../../services/orderService';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import Breadcrumb from '../../components/common/Breadcrumb';
import {
  ArrowLeft, Package, MapPin, CreditCard, Check, Truck,
  Printer, XCircle, Clock
} from 'lucide-react';
import toast from 'react-hot-toast';

const OrderDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelling, setCancelling] = useState(false);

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

  const shipping = typeof order.shippingAddress === 'string'
    ? JSON.parse(order.shippingAddress)
    : order.shippingAddress;

  const steps = [
    { key: 'PENDING', label: 'Placed', icon: Clock },
    { key: 'CONFIRMED', label: 'Confirmed', icon: Check },
    { key: 'PROCESSING', label: 'Processing', icon: Package },
    { key: 'SHIPPED', label: 'Shipped', icon: Truck },
    { key: 'DELIVERED', label: 'Delivered', icon: Check }
  ];

  const stepIndex = {
    PENDING: 0, CONFIRMED: 1, PROCESSING: 2, PACKED: 2,
    SHIPPED: 3, DELIVERED: 4
  }[order.status] ?? 0;

  const currentStep = stepIndex;
  const isCancelled = ['CANCELLED', 'REFUNDED'].includes(order.status);
  const canCancel = ['PENDING', 'CONFIRMED'].includes(order.status);

  return (
    <div className="bg-ivory-100 min-h-screen">
      <div className="container-lux py-8 lg:py-12">
        <Breadcrumb
          items={[
            { label: 'Home', link: '/' },
            { label: 'Orders', link: '/account/orders' },
            { label: order.orderNumber }
          ]}
        />

        {/* Header */}
        <div className="mt-6 mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <button
              onClick={() => navigate('/account/orders')}
              className="group inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] font-semibold text-taupe-500 hover:text-ink-900 transition-colors mb-4"
            >
              <ArrowLeft size={12} className="group-hover:-translate-x-1 transition-transform" />
              Back to Orders
            </button>
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
              Order Details
            </p>
            <h1 className="font-serif text-3xl md:text-4xl lg:text-5xl font-bold text-ink-900 font-mono">
              {order.orderNumber}
            </h1>
            <p className="text-taupe-500 mt-3">
              Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric', month: 'long', year: 'numeric'
              })}
            </p>
          </div>

          <div className="flex gap-3 self-start md:self-auto">
            <button
              onClick={() => window.print()}
              className="btn btn-outline text-xs px-5 py-3"
            >
              <Printer size={14} />
              Print
            </button>
            {canCancel && (
              <button
                onClick={handleCancel}
                disabled={cancelling}
                className="px-5 py-3 text-xs uppercase tracking-[0.15em] font-semibold text-blush-500 hover:bg-blush-100/40 transition-colors"
              >
                {cancelling ? 'Cancelling...' : 'Cancel Order'}
              </button>
            )}
          </div>
        </div>

        {/* ==========================================
            TIMELINE
        ========================================== */}
        {!isCancelled && (
          <div className="bg-white p-8 lg:p-10 mb-8">
            <div className="flex items-center justify-between mb-8">
              <h2 className="font-serif text-xl text-ink-900">Order Progress</h2>
              {order.trackingNumber && (
                <p className="text-xs text-taupe-500">
                  Tracking: <span className="font-mono text-ink-800">{order.trackingNumber}</span>
                </p>
              )}
            </div>

            <div className="relative">
              {/* Progress bar */}
              <div className="absolute top-6 left-6 right-6 h-px bg-taupe-200">
                <div
                  className="h-full bg-gold-500 transition-all duration-700"
                  style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
                />
              </div>

              <div className="relative flex justify-between">
                {steps.map((step, i) => {
                  const isDone = i <= currentStep;
                  const isCurrent = i === currentStep;
                  const Icon = step.icon;
                  return (
                    <div key={step.key} className="flex flex-col items-center">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center relative z-10 transition-all ${
                        isDone
                          ? 'bg-gold-500 text-white'
                          : 'bg-white border-2 border-taupe-200 text-taupe-300'
                      } ${isCurrent ? 'ring-4 ring-gold-100' : ''}`}>
                        <Icon size={18} strokeWidth={1.75} />
                      </div>
                      <p className={`mt-3 text-[10px] uppercase tracking-[0.15em] font-semibold text-center ${
                        isDone ? 'text-ink-900' : 'text-taupe-400'
                      }`}>
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {order.estimatedDelivery && order.status !== 'DELIVERED' && (
              <div className="mt-8 pt-8 border-t border-taupe-100 flex items-center gap-3">
                <Truck size={16} className="text-gold-500" />
                <p className="text-sm text-taupe-600">
                  <span className="text-ink-900 font-medium">Estimated delivery:</span>{' '}
                  {new Date(order.estimatedDelivery).toLocaleDateString('en-IN', {
                    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
                  })}
                </p>
              </div>
            )}

            {order.status === 'DELIVERED' && order.deliveredAt && (
              <div className="mt-8 pt-8 border-t border-taupe-100 flex items-center gap-3">
                <Check size={16} className="text-sage-500" />
                <p className="text-sm text-taupe-600">
                  <span className="text-ink-900 font-medium">Delivered on</span>{' '}
                  {new Date(order.deliveredAt).toLocaleDateString('en-IN', {
                    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
                  })}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Cancelled banner */}
        {isCancelled && (
          <div className="bg-blush-100/60 border-l-2 border-blush-400 p-6 mb-8 flex items-start gap-4">
            <XCircle size={22} className="text-blush-500 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
            <div>
              <p className="font-serif text-lg text-ink-900 mb-1">
                Order {order.status.toLowerCase()}
              </p>
              <p className="text-sm text-taupe-600">
                {order.paymentStatus === 'REFUNDED'
                  ? 'A refund has been processed to your original payment method.'
                  : 'This order has been cancelled.'}
              </p>
            </div>
          </div>
        )}

        {/* ==========================================
            MAIN CONTENT
        ========================================== */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* LEFT: Items + Timeline history */}
          <div className="lg:col-span-2 space-y-6">
            {/* Items */}
            <div className="bg-white">
              <div className="p-6 border-b border-taupe-100">
                <h2 className="font-serif text-xl text-ink-900">
                  Items ({order.orderItems?.length || 0})
                </h2>
              </div>
              <div className="divide-y divide-taupe-100">
                {order.orderItems?.map((item) => (
                  <div key={item.id} className="p-6 flex items-center gap-4">
                    <div className="w-16 h-16 bg-ivory-200 flex items-center justify-center flex-shrink-0">
                      <Package size={22} className="text-taupe-400" strokeWidth={1.5} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-ink-900">{item.productName}</p>
                      {item.variantSku && (
                        <p className="text-[10px] font-mono uppercase text-taupe-500 mt-1">
                          SKU: {item.variantSku}
                        </p>
                      )}
                      <p className="text-xs text-taupe-500 mt-1.5">
                        Qty {item.quantity} × ₹{parseFloat(item.price).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <p className="font-serif text-lg text-ink-900 whitespace-nowrap">
                      ₹{parseFloat(item.total).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Order history */}
            {order.statusHistory?.length > 0 && (
              <div className="bg-white">
                <div className="p-6 border-b border-taupe-100">
                  <h2 className="font-serif text-xl text-ink-900">Order Timeline</h2>
                </div>
                <div className="p-6">
                  <div className="relative pl-6">
                    <div className="absolute top-2 left-[7px] bottom-2 w-px bg-taupe-200" />
                    <div className="space-y-6">
                      {order.statusHistory.map((history, i) => (
                        <div key={history.id} className="relative">
                          <div className={`absolute -left-6 top-1 w-3.5 h-3.5 rounded-full border-2 ${
                            i === 0 ? 'border-gold-500 bg-gold-500' : 'border-taupe-300 bg-white'
                          }`} />
                          <p className="font-medium text-ink-900 text-sm">{history.status}</p>
                          {history.note && (
                            <p className="text-xs text-taupe-500 mt-0.5">{history.note}</p>
                          )}
                          <p className="text-[10px] uppercase tracking-[0.15em] text-taupe-400 mt-1.5">
                            {new Date(history.createdAt).toLocaleString('en-IN', {
                              day: 'numeric', month: 'short', year: 'numeric',
                              hour: '2-digit', minute: '2-digit'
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

          {/* RIGHT: Summary */}
          <div className="space-y-6">
            {/* Shipping */}
            <div className="bg-white p-6">
              <div className="flex items-center gap-3 mb-4">
                <MapPin size={16} className="text-gold-500" strokeWidth={1.75} />
                <h3 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-taupe-500">
                  Shipping Address
                </h3>
              </div>
              {shipping && (
                <div className="text-sm text-taupe-600 space-y-0.5 leading-relaxed">
                  <p className="font-medium text-ink-900">{shipping.fullName}</p>
                  <p>{shipping.addressLine1}</p>
                  {shipping.addressLine2 && <p>{shipping.addressLine2}</p>}
                  <p>{shipping.city}, {shipping.state} {shipping.postalCode}</p>
                  <p>{shipping.country}</p>
                  {shipping.phone && (
                    <p className="text-xs text-taupe-500 pt-2 mt-2 border-t border-taupe-100">
                      {shipping.phone}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Payment Summary */}
            <div className="bg-white p-6">
              <div className="flex items-center gap-3 mb-4">
                <CreditCard size={16} className="text-gold-500" strokeWidth={1.75} />
                <h3 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-taupe-500">
                  Payment Summary
                </h3>
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-taupe-500">Subtotal</span>
                  <span className="text-ink-900">₹{parseFloat(order.subtotal).toLocaleString('en-IN')}</span>
                </div>
                {parseFloat(order.makingCharges || 0) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-taupe-500">Making Charges</span>
                    <span className="text-ink-900">₹{parseFloat(order.makingCharges).toLocaleString('en-IN')}</span>
                  </div>
                )}
                {parseFloat(order.discount || 0) > 0 && (
                  <div className="flex justify-between text-sage-600">
                    <span>Discount</span>
                    <span>−₹{parseFloat(order.discount).toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-taupe-500">GST</span>
                  <span className="text-ink-900">₹{parseFloat(order.tax).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-taupe-500">Shipping</span>
                  <span className={parseFloat(order.shippingFee) === 0 ? 'text-sage-600' : 'text-ink-900'}>
                    {parseFloat(order.shippingFee) === 0
                      ? 'Complimentary'
                      : `₹${parseFloat(order.shippingFee).toLocaleString('en-IN')}`}
                  </span>
                </div>

                <div className="flex justify-between pt-3 mt-3 border-t border-taupe-200 font-serif text-lg">
                  <span className="text-ink-900">Total</span>
                  <span className="text-gold-600">₹{parseFloat(order.total).toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-taupe-100 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-taupe-500">Payment Method</span>
                  <span className="text-ink-900 font-medium">{order.paymentMethod || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-taupe-500">Payment Status</span>
                  <span className={`font-medium ${
                    order.paymentStatus === 'PAID' ? 'text-sage-600' : 'text-gold-600'
                  }`}>
                    {order.paymentStatus}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-3">
              <Link
                to="/products"
                className="w-full btn btn-outline justify-center"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailPage;