import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import {
  Search, Eye, Package, ChevronLeft, ChevronRight,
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
        limit: 15,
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

  const getStatusBadge = (status) => {
    const map = {
      PENDING: 'badge-gold',
      CONFIRMED: 'badge-jade',
      PROCESSING: 'badge-gold',
      PACKED: 'badge-gold',
      SHIPPED: 'badge-jade',
      DELIVERED: 'badge-jade',
      CANCELLED: 'badge-ruby',
      REFUNDED: 'badge-gold',
    };
    return map[status] || 'badge-gold';
  };

  const filteredOrders = orders.filter(
    (o) =>
      !search ||
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      o.user?.email?.toLowerCase().includes(search.toLowerCase())
  );

  const statusTabs = [
    { key: '', label: 'All Orders' },
    { key: 'PENDING', label: 'Pending' },
    { key: 'CONFIRMED', label: 'Confirmed' },
    { key: 'SHIPPED', label: 'Shipped' },
    { key: 'DELIVERED', label: 'Delivered' },
    { key: 'CANCELLED', label: 'Cancelled' },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="mb-10">
        <p className="eyebrow mb-3">Sales</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
          Ord<span className="text-gradient-gold italic font-normal">ers</span>
        </h1>
        <p className="text-obsidian-400 mt-2 tabular-nums">
          {meta.total || 0} {meta.total === 1 ? 'order' : 'orders'} total
        </p>
      </div>

      {/* Status tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar pb-1">
        {statusTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setStatusFilter(tab.key);
              setPage(1);
            }}
            className={`px-5 py-2.5 text-[10px] uppercase tracking-[0.24em] font-semibold whitespace-nowrap rounded-full border transition-all duration-300 ${
              statusFilter === tab.key
                ? 'bg-gold-400/10 text-gold-300 border-gold-400/40 shadow-gold-glow'
                : 'bg-white/[0.02] text-obsidian-400 border-white/8 hover:text-obsidian-100 hover:border-white/20'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="glass-panel p-5 mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-obsidian-500" size={16} />
          <input
            type="text"
            placeholder="Search by order number or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-glass pl-11"
          />
        </div>
      </div>

      {/* Orders table */}
      {loading ? (
        <div className="flex justify-center items-center py-20 glass-panel">
          <Loader size="lg" />
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <div className="relative mb-6 inline-block">
            <div className="absolute inset-0 rounded-full bg-gold-400/20 blur-2xl" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/15 to-gold-700/5 border border-gold-400/25 flex items-center justify-center shadow-gold-glow">
              <Package size={32} className="text-gold-400" strokeWidth={1.5} />
            </div>
          </div>
          <h2 className="font-serif text-2xl text-obsidian-50 mb-3">No orders found</h2>
          <p className="text-obsidian-400">Orders will appear here as customers shop.</p>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Order</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Customer</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Total</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Status</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Payment</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Date</th>
                  <th className="text-right px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-mono text-xs text-obsidian-100">{order.orderNumber}</p>
                      <p className="text-[10px] text-obsidian-500 mt-1 tabular-nums">
                        {order.orderItems?.length || 0} items
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-obsidian-100">{order.user?.name}</p>
                      <p className="text-xs text-obsidian-500">{order.user?.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-serif text-base text-gradient-gold tabular-nums">
                        ₹{parseFloat(order.total).toLocaleString('en-IN')}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <span className={getStatusBadge(order.status)}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={
                          order.paymentStatus === 'PAID' ? 'badge-jade' : 'badge-gold'
                        }
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-obsidian-400 tabular-nums">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => handleView(order)}
                        className="p-2 rounded-lg text-obsidian-400 hover:text-gold-300 hover:bg-gold-400/10 transition-colors"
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
            <div className="flex items-center justify-between px-5 py-4 border-t border-white/5">
              <p className="text-xs text-obsidian-400 tabular-nums">
                Page {page} of {meta.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-lg border border-white/10 hover:bg-white/5 text-obsidian-200 transition-colors disabled:opacity-30"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  disabled={page === meta.totalPages}
                  className="p-2 rounded-lg border border-white/10 hover:bg-white/5 text-obsidian-200 transition-colors disabled:opacity-30"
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
            <div className="glass-card p-5">
              <p className="text-[10px] uppercase tracking-[0.24em] text-gold-400/80 mb-3">
                Customer
              </p>
              <p className="font-medium text-obsidian-50">{selectedOrder.user?.name}</p>
              <p className="text-sm text-obsidian-400 mt-0.5">{selectedOrder.user?.email}</p>
            </div>

            {/* Items */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-gold-400/80 mb-3">
                Items ({selectedOrder.orderItems?.length || 0})
              </p>
              <div className="space-y-2">
                {selectedOrder.orderItems?.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between items-center p-3 rounded-xl bg-white/[0.02] border border-white/5"
                  >
                    <div>
                      <p className="text-sm font-medium text-obsidian-100">{item.productName}</p>
                      <p className="text-xs text-obsidian-500 mt-0.5 tabular-nums">
                        Qty {item.quantity}
                      </p>
                    </div>
                    <p className="font-serif text-gradient-gold tabular-nums">
                      ₹{(parseFloat(item.price) * item.quantity).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="glass-card p-5 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-obsidian-400">Subtotal</span>
                <span className="text-obsidian-100 tabular-nums">
                  ₹{parseFloat(selectedOrder.subtotal).toFixed(2)}
                </span>
              </div>
              {parseFloat(selectedOrder.makingCharges || 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-obsidian-400">Making Charges</span>
                  <span className="text-obsidian-100 tabular-nums">
                    ₹{parseFloat(selectedOrder.makingCharges).toFixed(2)}
                  </span>
                </div>
              )}
              {parseFloat(selectedOrder.discount) > 0 && (
                <div className="flex justify-between text-jade-400">
                  <span>Discount</span>
                  <span className="tabular-nums">
                    −₹{parseFloat(selectedOrder.discount).toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-obsidian-400">Tax</span>
                <span className="text-obsidian-100 tabular-nums">
                  ₹{parseFloat(selectedOrder.tax).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-obsidian-400">Shipping</span>
                <span className="text-obsidian-100 tabular-nums">
                  ₹{parseFloat(selectedOrder.shippingFee).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between pt-3 mt-3 border-t border-white/5 font-serif text-lg">
                <span className="text-obsidian-50">Total</span>
                <span className="text-gradient-gold font-bold tabular-nums">
                  ₹{parseFloat(selectedOrder.total).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-3 pt-4 border-t border-white/5">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                  Update Status
                </label>
                <select
                  value={selectedOrder.status}
                  onChange={(e) => handleUpdateStatus(selectedOrder.id, e.target.value)}
                  className="input-glass cursor-pointer"
                >
                  {['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED'].map((s) => (
                    <option key={s} className="bg-obsidian-800">{s}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => handleCancel(selectedOrder.id)}
                  className="px-5 py-3 text-[10px] uppercase tracking-[0.2em] font-semibold text-ruby-400 hover:bg-ruby-500/10 rounded-full border border-ruby-400/30 hover:border-ruby-400/60 transition-all"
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