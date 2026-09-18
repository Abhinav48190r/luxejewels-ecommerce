import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import {
  Search, Eye, Package, ChevronLeft, ChevronRight,
  Clock, CheckCircle, Truck, XCircle, Filter
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [meta, setMeta] = useState({});
  const [page, setPage] = useState(1);

  useEffect(() => {
    loadOrders();
  }, [statusFilter, page]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const response = await adminService.getOrders({
        status: statusFilter || undefined,
        page,
        limit: 15
      });
      if (response.success) {
        setOrders(response.data);
        setMeta(response.meta || {});
      }
    } catch (error) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const handleView = (order) => {
    setSelectedOrder(order);
    setShowModal(true);
  };

  const handleUpdateStatus = async (orderId, status) => {
    try {
      const response = await adminService.updateOrderStatus(orderId, { status });
      if (response.success) {
        toast.success('Status updated');
        setShowModal(false);
        loadOrders();
      }
    } catch (error) {
      toast.error('Failed to update');
    }
  };

  const handleCancel = async (orderId) => {
    if (!window.confirm('Cancel this order?')) return;
    try {
      const response = await adminService.cancelOrder(orderId);
      if (response.success) {
        toast.success('Order cancelled');
        setShowModal(false);
        loadOrders();
      }
    } catch (error) {
      toast.error('Failed to cancel');
    }
  };

  const getStatusStyle = (status) => {
    const map = {
      PENDING: 'text-gold-600',
      CONFIRMED: 'text-sage-600',
      PROCESSING: 'text-gold-600',
      PACKED: 'text-gold-600',
      SHIPPED: 'text-sage-600',
      DELIVERED: 'text-sage-600',
      CANCELLED: 'text-blush-500',
      REFUNDED: 'text-taupe-500'
    };
    return map[status] || 'text-taupe-500';
  };

  const filteredOrders = orders.filter((o) =>
    !search
    || o.orderNumber.toLowerCase().includes(search.toLowerCase())
    || o.user?.email?.toLowerCase().includes(search.toLowerCase())
  );

  const statusTabs = [
    { key: '', label: 'All Orders' },
    { key: 'PENDING', label: 'Pending' },
    { key: 'CONFIRMED', label: 'Confirmed' },
    { key: 'SHIPPED', label: 'Shipped' },
    { key: 'DELIVERED', label: 'Delivered' },
    { key: 'CANCELLED', label: 'Cancelled' }
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="mb-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
          Sales
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900">
          Orders
        </h1>
        <p className="text-taupe-500 mt-2">
          {meta.total || 0} {meta.total === 1 ? 'order' : 'orders'} total
        </p>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 mb-6 overflow-x-auto no-scrollbar pb-1">
        {statusTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => { setStatusFilter(tab.key); setPage(1); }}
            className={`px-5 py-2.5 text-[11px] uppercase tracking-[0.15em] font-semibold whitespace-nowrap transition-colors ${
              statusFilter === tab.key
                ? 'bg-ink-900 text-ivory-100'
                : 'bg-white text-taupe-600 hover:text-ink-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="bg-white p-5 mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-taupe-400" size={16} />
          <input
            type="text"
            placeholder="Search by order number or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-ivory-100 border border-taupe-200 text-sm
                       focus:outline-none focus:border-gold-500 transition-colors"
          />
        </div>
      </div>

      {/* Orders table */}
      {loading ? (
        <div className="flex justify-center items-center py-20 bg-white">
          <Loader size="lg" />
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white p-16 text-center">
          <Package size={48} className="text-taupe-300 mx-auto mb-6" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl text-ink-900 mb-3">No orders found</h2>
          <p className="text-taupe-500">Orders will appear here as customers shop.</p>
        </div>
      ) : (
        <div className="bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead>
                <tr className="border-b border-taupe-100">
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Order</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Customer</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Total</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Status</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Payment</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Date</th>
                  <th className="text-right px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-taupe-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-ivory-100/50 transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-mono text-xs text-ink-900">{order.orderNumber}</p>
                      <p className="text-[10px] text-taupe-500 mt-1">
                        {order.orderItems?.length || 0} items
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-ink-900">{order.user?.name}</p>
                      <p className="text-xs text-taupe-500">{order.user?.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-serif text-base text-ink-900">
                        ₹{parseFloat(order.total).toLocaleString('en-IN')}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`text-[10px] uppercase tracking-[0.15em] font-semibold ${getStatusStyle(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`text-[10px] uppercase tracking-[0.15em] font-semibold ${
                        order.paymentStatus === 'PAID' ? 'text-sage-600' : 'text-gold-600'
                      }`}>
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-taupe-500">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => handleView(order)}
                        className="p-2 text-taupe-500 hover:text-gold-600 hover:bg-gold-50 transition-colors"
                        title="View"
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-4 border-t border-taupe-100">
              <p className="text-xs text-taupe-500">
                Page {page} of {meta.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 border border-taupe-200 hover:bg-ivory-100 disabled:opacity-30"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  disabled={page === meta.totalPages}
                  className="p-2 border border-taupe-200 hover:bg-ivory-100 disabled:opacity-30"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Order detail modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={selectedOrder ? `Order ${selectedOrder.orderNumber}` : 'Order'}
        size="lg"
      >
        {selectedOrder && (
          <div className="space-y-6">
            {/* Customer */}
            <div className="bg-ivory-100 p-5">
              <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500 mb-3">Customer</p>
              <p className="font-medium text-ink-900">{selectedOrder.user?.name}</p>
              <p className="text-sm text-taupe-500">{selectedOrder.user?.email}</p>
            </div>

            {/* Items */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500 mb-3">
                Items ({selectedOrder.orderItems?.length || 0})
              </p>
              <div className="space-y-3">
                {selectedOrder.orderItems?.map((item) => (
                  <div key={item.id} className="flex justify-between items-center p-3 bg-ivory-100">
                    <div>
                      <p className="text-sm font-medium text-ink-900">{item.productName}</p>
                      <p className="text-xs text-taupe-500 mt-0.5">Qty {item.quantity}</p>
                    </div>
                    <p className="font-serif text-ink-900">
                      ₹{(parseFloat(item.price) * item.quantity).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="bg-ivory-100 p-5 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-taupe-500">Subtotal</span>
                <span>₹{parseFloat(selectedOrder.subtotal).toFixed(2)}</span>
              </div>
              {parseFloat(selectedOrder.makingCharges || 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-taupe-500">Making Charges</span>
                  <span>₹{parseFloat(selectedOrder.makingCharges).toFixed(2)}</span>
                </div>
              )}
              {parseFloat(selectedOrder.discount) > 0 && (
                <div className="flex justify-between text-sage-600">
                  <span>Discount</span>
                  <span>−₹{parseFloat(selectedOrder.discount).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-taupe-500">Tax</span>
                <span>₹{parseFloat(selectedOrder.tax).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-taupe-500">Shipping</span>
                <span>₹{parseFloat(selectedOrder.shippingFee).toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-2 mt-2 border-t border-taupe-200 font-serif text-lg">
                <span className="text-ink-900">Total</span>
                <span className="text-gold-600">₹{parseFloat(selectedOrder.total).toFixed(2)}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-3 pt-4 border-t border-taupe-200">
              <div className="flex-1 min-w-[200px]">
                <label className="label-lux">Update Status</label>
                <select
                  value={selectedOrder.status}
                  onChange={(e) => handleUpdateStatus(selectedOrder.id, e.target.value)}
                  className="input-lux bg-white"
                >
                  {['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED'].map(s => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => handleCancel(selectedOrder.id)}
                  className="px-5 py-3 text-xs uppercase tracking-[0.15em] font-semibold text-blush-500 hover:bg-blush-100/40 transition-colors"
                >
                  Cancel Order
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminOrders;