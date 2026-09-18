import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import Breadcrumb from '../../components/common/Breadcrumb';
import {
  ArrowLeft, Package, User, MapPin, CreditCard, Check,
  Printer, Mail, Phone, Truck
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminOrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => { loadOrder(); }, [id]);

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

  const shipping = typeof order.shippingAddress === 'string'
    ? JSON.parse(order.shippingAddress)
    : order.shippingAddress;

  const statuses = ['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED'];

  const statusColor = {
    PENDING: 'text-gold-600',
    CONFIRMED: 'text-sage-600',
    PROCESSING: 'text-gold-600',
    PACKED: 'text-gold-600',
    SHIPPED: 'text-sage-600',
    DELIVERED: 'text-sage-600',
    CANCELLED: 'text-blush-500',
    REFUNDED: 'text-taupe-500'
  };

  const canCancel = ['PENDING', 'CONFIRMED'].includes(order.status);

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <Breadcrumb
        items={[
          { label: 'Admin', link: '/admin' },
          { label: 'Orders', link: '/admin/orders' },
          { label: order.orderNumber }
        ]}
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mt-6 mb-10">
        <div>
          <button
            onClick={() => navigate('/admin/orders')}
            className="group inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] font-semibold text-taupe-500 hover:text-ink-900 transition-colors mb-4"
          >
            <ArrowLeft size={12} className="group-hover:-translate-x-1 transition-transform" />
            Back to Orders
          </button>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
            Order Details
          </p>
          <h1 className="font-serif text-3xl lg:text-4xl font-bold text-ink-900 font-mono">
            {order.orderNumber}
          </h1>
          <p className="text-taupe-500 mt-3">
            Placed on {new Date(order.createdAt).toLocaleString('en-IN', {
              day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
            })}
          </p>
        </div>

        <div className="flex gap-3 self-start md:self-auto">
          <button onClick={() => window.print()} className="btn btn-outline text-xs px-5 py-3">
            <Printer size={14} />
            Print
          </button>
          {canCancel && (
            <button
              onClick={handleCancel}
              disabled={updating}
              className="px-5 py-3 text-xs uppercase tracking-[0.15em] font-semibold text-blush-500 hover:bg-blush-100/40 transition-colors"
            >
              Cancel Order
            </button>
          )}
        </div>
      </div>

      {/* Status bar */}
      <div className="bg-white p-6 mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="flex items-center gap-4">
            <span className={`text-[11px] uppercase tracking-[0.2em] font-semibold ${statusColor[order.status]}`}>
              Status: {order.status}
            </span>
            <span className="text-taupe-300">·</span>
            <span className={`text-[11px] uppercase tracking-[0.2em] font-semibold ${
              order.paymentStatus === 'PAID' ? 'text-sage-600' : 'text-gold-600'
            }`}>
              Payment: {order.paymentStatus}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {statuses.map((s) => (
              <button
                key={s}
                onClick={() => handleStatusChange(s)}
                disabled={updating || order.status === s}
                className={`px-4 py-2 text-[10px] uppercase tracking-[0.15em] font-semibold transition-colors ${
                  order.status === s
                    ? 'bg-ink-900 text-ivory-100'
                    : 'bg-ivory-100 text-taupe-600 hover:bg-taupe-100'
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
          <div className="bg-white">
            <div className="p-6 border-b border-taupe-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Package size={16} className="text-gold-500" strokeWidth={1.75} />
                <h2 className="font-serif text-xl text-ink-900">
                  Items ({order.orderItems?.length || 0})
                </h2>
              </div>
            </div>

            <div className="divide-y divide-taupe-100">
              {order.orderItems?.map((item) => (
                <div key={item.id} className="p-6 flex items-center gap-4">
                  <div className="w-14 h-14 bg-ivory-200 flex items-center justify-center flex-shrink-0">
                    <Package size={18} className="text-taupe-400" strokeWidth={1.5} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-ink-900">{item.productName}</p>
                    {item.variantSku && (
                      <p className="text-[10px] font-mono text-taupe-500 mt-1">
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

          {/* Timeline */}
          {order.statusHistory?.length > 0 && (
            <div className="bg-white">
              <div className="p-6 border-b border-taupe-100">
                <h2 className="font-serif text-xl text-ink-900">Order Timeline</h2>
              </div>
              <div className="p-6">
                <div className="relative pl-6">
                  <div className="absolute top-2 left-[7px] bottom-2 w-px bg-taupe-200" />
                  <div className="space-y-6">
                    {order.statusHistory.map((h, i) => (
                      <div key={h.id} className="relative">
                        <div className={`absolute -left-6 top-1 w-3.5 h-3.5 rounded-full border-2 ${
                          i === 0 ? 'border-gold-500 bg-gold-500' : 'border-taupe-300 bg-white'
                        }`} />
                        <p className="font-medium text-ink-900 text-sm">{h.status}</p>
                        {h.note && <p className="text-xs text-taupe-500 mt-0.5">{h.note}</p>}
                        <p className="text-[10px] uppercase tracking-[0.15em] text-taupe-400 mt-1.5">
                          {new Date(h.createdAt).toLocaleString('en-IN', {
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

        {/* Right — Sidebar */}
        <div className="space-y-6">
          {/* Customer */}
          <div className="bg-white p-6">
            <div className="flex items-center gap-3 mb-4">
              <User size={16} className="text-gold-500" strokeWidth={1.75} />
              <h3 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-taupe-500">
                Customer
              </h3>
            </div>
            <p className="font-medium text-ink-900">{order.user?.name}</p>
            <div className="mt-3 pt-3 border-t border-taupe-100 space-y-2">
              <p className="text-xs text-taupe-500 flex items-center gap-2">
                <Mail size={11} />
                {order.user?.email}
              </p>
              {shipping?.phone && (
                <p className="text-xs text-taupe-500 flex items-center gap-2">
                  <Phone size={11} />
                  {shipping.phone}
                </p>
              )}
            </div>
          </div>

          {/* Shipping */}
          <div className="bg-white p-6">
            <div className="flex items-center gap-3 mb-4">
              <MapPin size={16} className="text-gold-500" strokeWidth={1.75} />
              <h3 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-taupe-500">
                Shipping To
              </h3>
            </div>
            {shipping && (
              <div className="text-sm text-taupe-600 space-y-0.5 leading-relaxed">
                <p className="font-medium text-ink-900">{shipping.fullName}</p>
                <p>{shipping.addressLine1}</p>
                {shipping.addressLine2 && <p>{shipping.addressLine2}</p>}
                <p>{shipping.city}, {shipping.state} {shipping.postalCode}</p>
                <p>{shipping.country}</p>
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
                  {parseFloat(order.shippingFee) === 0 ? 'Free' : `₹${parseFloat(order.shippingFee).toLocaleString('en-IN')}`}
                </span>
              </div>
              <div className="flex justify-between pt-3 mt-3 border-t border-taupe-200 font-serif text-lg">
                <span className="text-ink-900">Total</span>
                <span className="text-gold-600">₹{parseFloat(order.total).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminOrderDetail;