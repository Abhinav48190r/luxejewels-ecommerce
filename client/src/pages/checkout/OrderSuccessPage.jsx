import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Check, Package, ArrowRight, Printer, Home, Truck } from 'lucide-react';
import Loader from '../../components/common/Loader';
import toast from 'react-hot-toast';

const OrderSuccessPage = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadOrder();
  }, [orderId]);

  const loadOrder = async () => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/${orderId}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      const data = await response.json();
      if (data.success) setOrder(data.data);
      else setError(data.message || 'Order not found');
    } catch (err) {
      setError('Failed to load order');
    } finally {
      setLoading(false);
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
      <div className="container-lux py-20 text-center">
        <Package size={48} className="text-taupe-300 mx-auto mb-4" />
        <h1 className="font-serif text-3xl text-ink-900 mb-3">Order Not Found</h1>
        <p className="text-taupe-500 mb-8">{error}</p>
        <Link to="/products" className="btn btn-primary inline-flex">
          Continue Shopping
        </Link>
      </div>
    );
  }

  const shipping = typeof order.shippingAddress === 'string'
    ? JSON.parse(order.shippingAddress)
    : order.shippingAddress;

  return (
    <div className="bg-ivory-100 min-h-screen py-16 lg:py-24">
      <div className="container-lux">
        <div className="max-w-3xl mx-auto">
          {/* ==========================================
              CELEBRATION HEADER
          ========================================== */}
          <div className="text-center mb-12 animate-fade-up">
            {/* Elegant success mark */}
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gold-500 mb-8">
              <Check size={36} className="text-white" strokeWidth={1.5} />
            </div>

            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-4">
              Order Confirmed
            </p>
            <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold text-ink-900 leading-tight mb-4">
              Thank You
            </h1>
            <p className="text-taupe-500 max-w-md mx-auto leading-relaxed">
              Your order has been received. We're preparing your pieces
              with the utmost care and will notify you once they ship.
            </p>
          </div>

          {/* ==========================================
              ORDER BANNER
          ========================================== */}
          <div className="bg-ink-900 text-ivory-100 p-8 md:p-10 mb-8 animate-fade-up">
            <div className="grid sm:grid-cols-3 gap-6">
              <div>
                <p className="text-[10px] uppercase tracking-[0.24em] text-gold-400 mb-2">
                  Order Number
                </p>
                <p className="font-serif text-2xl">{order.orderNumber}</p>
              </div>
              <div className="sm:text-center">
                <p className="text-[10px] uppercase tracking-[0.24em] text-gold-400 mb-2">
                  Total
                </p>
                <p className="font-serif text-2xl">
                  ₹{parseFloat(order.total).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-[10px] uppercase tracking-[0.24em] text-gold-400 mb-2">
                  Status
                </p>
                <p className="font-serif text-2xl text-gold-300">
                  {order.status}
                </p>
              </div>
            </div>
          </div>

          {/* ==========================================
              PROGRESS TIMELINE
          ========================================== */}
          <div className="bg-white p-8 md:p-10 mb-8 animate-fade-up">
            <h2 className="font-serif text-2xl text-ink-900 mb-8">What Happens Next</h2>

            <div className="grid sm:grid-cols-3 gap-8">
              {[
                { icon: Package, title: 'Preparing', desc: 'We\'re carefully packing your order' },
                { icon: Truck, title: 'Shipping', desc: 'Estimated delivery in 3-5 days' },
                { icon: Home, title: 'Delivery', desc: 'At your doorstep, signature required' }
              ].map((step, i) => (
                <div key={i} className="text-center">
                  <div className="w-14 h-14 mx-auto bg-gold-100 flex items-center justify-center mb-4">
                    <step.icon size={22} className="text-gold-600" strokeWidth={1.5} />
                  </div>
                  <p className="font-medium text-ink-900 mb-1">{step.title}</p>
                  <p className="text-xs text-taupe-500 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ==========================================
              ORDER DETAILS
          ========================================== */}
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            {/* Items */}
            <div className="bg-white p-8">
              <h2 className="text-[11px] uppercase tracking-[0.24em] font-semibold text-taupe-500 mb-6">
                Items ({order.orderItems?.length || 0})
              </h2>
              <div className="space-y-4">
                {order.orderItems?.map((item) => (
                  <div key={item.id} className="flex justify-between gap-4 text-sm">
                    <div className="flex-1">
                      <p className="font-medium text-ink-900">{item.productName}</p>
                      <p className="text-xs text-taupe-500 mt-1">
                        Qty {item.quantity} · ₹{parseFloat(item.price).toLocaleString('en-IN')} each
                      </p>
                    </div>
                    <p className="font-medium text-ink-900 whitespace-nowrap">
                      ₹{(parseFloat(item.price) * item.quantity).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-6 border-t border-taupe-200 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-taupe-500">Subtotal</span>
                  <span className="text-ink-900">₹{parseFloat(order.subtotal).toLocaleString('en-IN')}</span>
                </div>
                {parseFloat(order.discount) > 0 && (
                  <div className="flex justify-between text-sage-600">
                    <span>Discount</span>
                    <span>−₹{parseFloat(order.discount).toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-taupe-500">Tax</span>
                  <span className="text-ink-900">₹{parseFloat(order.tax).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-taupe-500">Shipping</span>
                  <span className={parseFloat(order.shippingFee) === 0 ? 'text-sage-600' : 'text-ink-900'}>
                    {parseFloat(order.shippingFee) === 0 ? 'Complimentary' : `₹${parseFloat(order.shippingFee).toLocaleString('en-IN')}`}
                  </span>
                </div>
                <div className="flex justify-between pt-3 border-t border-taupe-200 font-serif text-lg">
                  <span className="text-ink-900">Total</span>
                  <span className="text-gold-600">
                    ₹{parseFloat(order.total).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            {/* Shipping */}
            <div className="bg-white p-8">
              <h2 className="text-[11px] uppercase tracking-[0.24em] font-semibold text-taupe-500 mb-6">
                Shipping To
              </h2>
              {shipping && (
                <div className="text-sm space-y-1.5">
                  <p className="font-medium text-ink-900">{shipping.fullName}</p>
                  <p className="text-taupe-600">{shipping.addressLine1}</p>
                  {shipping.addressLine2 && (
                    <p className="text-taupe-600">{shipping.addressLine2}</p>
                  )}
                  <p className="text-taupe-600">
                    {shipping.city}, {shipping.state} {shipping.postalCode}
                  </p>
                  <p className="text-taupe-600">{shipping.country}</p>
                  {shipping.phone && (
                    <p className="text-taupe-500 pt-3 mt-3 border-t border-taupe-200 text-xs">
                      {shipping.phone}
                    </p>
                  )}
                </div>
              )}

              <div className="mt-6 pt-6 border-t border-taupe-200 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-taupe-500">Payment Method</span>
                  <span className="text-ink-900 font-medium">{order.paymentMethod}</span>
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
          </div>

          {/* ==========================================
              ACTIONS
          ========================================== */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <button
              onClick={() => window.print()}
              className="btn btn-outline justify-center gap-2"
            >
              <Printer size={16} />
              Print Receipt
            </button>
            <Link
              to="/account/orders"
              className="btn btn-outline justify-center gap-2"
            >
              <Package size={16} />
              View Orders
            </Link>
            <Link
              to="/products"
              className="btn btn-primary justify-center gap-2 group"
            >
              Continue Shopping
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* Email note */}
          <p className="mt-10 text-center text-xs text-taupe-400">
            A confirmation email has been sent to your registered email address.
          </p>
        </div>
      </div>
    </div>
  );
};

export default OrderSuccessPage;