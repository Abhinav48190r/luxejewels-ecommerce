import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { ADMIN_ORDER_STATUS, inr, formatDate } from '../../utils/format';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import {
  Search, Truck, Package, CheckCircle, MapPin, RefreshCw, Save,
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminShipping = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('pending');
  const [showModal, setShowModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [form, setForm] = useState({
    trackingNumber: '',
    trackingCompany: '',
    estimatedDays: 5,
    note: '',
  });

  const [query, setQuery] = useState('');
  // search runs on the server, a moment after typing stops
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, query]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const params = { limit: 100, search: query || undefined };
      // "To ship" = paid/confirmed orders still being made or prepared
      if (filter === 'pending') params.status = 'CONFIRMED,PROCESSING';
      else if (filter === 'packed') params.status = 'PACKED';
      else if (filter === 'shipped') params.status = 'SHIPPED';
      else if (filter === 'delivered') params.status = 'DELIVERED';

      const response = await adminService.getOrders(params);
      if (response.success) setOrders(response.data);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const openShipModal = (order) => {
    setSelectedOrder(order);
    setForm({
      trackingNumber: order.trackingNumber || '',
      trackingCompany: order.trackingCompany || '',
      estimatedDays: 5,
      note: '',
    });
    setShowModal(true);
  };

  const handleShip = async () => {
    if (!form.trackingNumber.trim()) {
      return toast.error('Tracking number is required');
    }
    setSaving(true);
    try {
      const response = await adminService.updateOrderStatus(selectedOrder.id, {
        status: 'SHIPPED',
        trackingNumber: form.trackingNumber.trim(),
        trackingCompany: form.trackingCompany.trim(),
        estimatedDays: Number(form.estimatedDays) || undefined,
      });
      if (response.success) {
        toast.success('Order marked as shipped');
        setShowModal(false);
        loadOrders();
      }
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkDelivered = async (order) => {
    if (!window.confirm('Mark this order as delivered?')) return;
    try {
      const response = await adminService.updateOrderStatus(order.id, {
        status: 'DELIVERED',
      });
      if (response.success) {
        toast.success('Marked as delivered');
        loadOrders();
      }
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to update');
    }
  };

  const filtered = orders;

  const tabs = [
    { key: 'pending', label: 'To Ship', icon: Package },
    { key: 'packed', label: 'Packed', icon: Package },
    { key: 'shipped', label: 'In Transit', icon: Truck },
    { key: 'delivered', label: 'Delivered', icon: CheckCircle },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="eyebrow mb-3">Fulfillment</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Ship<span className="text-gradient-gold italic font-normal">ping</span>
          </h1>
          <p className="text-obsidian-400 mt-2">Track and manage order shipments</p>
        </div>
        <button
          onClick={loadOrders}
          className="group btn-glass self-start md:self-auto"
        >
          <RefreshCw
            size={14}
            className="group-hover:rotate-180 transition-transform duration-500"
          />
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-[10px] uppercase tracking-[0.24em] font-semibold whitespace-nowrap rounded-full border transition-all duration-300 ${
              filter === tab.key
                ? 'bg-gold-400/10 text-gold-300 border-gold-400/40 shadow-gold-glow'
                : 'bg-white/[0.02] text-obsidian-400 border-white/8 hover:text-obsidian-100 hover:border-white/20'
            }`}
          >
            <tab.icon size={13} />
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
            placeholder="Search by order number or customer..."
              aria-label="Search by order number or customer"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-glass pl-11"
          />
        </div>
      </div>

      {/* Orders */}
      {loading ? (
        <div className="flex justify-center items-center py-20 glass-panel">
          <Loader size="lg" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <div className="relative mb-6 inline-block">
            <div className="absolute inset-0 rounded-full bg-gold-400/20 blur-2xl" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/15 to-gold-700/5 border border-gold-400/25 flex items-center justify-center shadow-gold-glow">
              <Truck size={32} className="text-gold-400" strokeWidth={1.5} />
            </div>
          </div>
          <h2 className="font-serif text-2xl text-obsidian-50 mb-3">
            No orders in this stage
          </h2>
          <p className="text-obsidian-400">
            Orders will appear here as they move through fulfillment.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const shipping =
              typeof order.shippingAddress === 'string'
                ? JSON.parse(order.shippingAddress)
                : order.shippingAddress;

            return (
              <div key={order.id} className="glass-card p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
                  {/* Info */}
                  <div className="flex items-start gap-4 flex-1">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center flex-shrink-0">
                      <Truck size={18} className="text-gold-400" strokeWidth={1.5} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-3 mb-1 flex-wrap">
                        <code className="font-mono text-sm text-obsidian-100">
                          {order.orderNumber}
                        </code>
                        <span
                          className={
                            order.status === 'DELIVERED'
                              ? 'badge-jade'
                              : order.status === 'SHIPPED'
                              ? 'badge-gold'
                              : 'badge-gold'
                          }
                        >
                          {ADMIN_ORDER_STATUS[order.status] || order.status}
                        </span>
                      </div>
                      <p className="text-sm text-obsidian-300">{order.user?.name}</p>
                      {shipping && (
                        <p className="text-xs text-obsidian-500 flex items-center gap-1.5 mt-1.5">
                          <MapPin size={11} />
                          {shipping.city}, {shipping.state}
                        </p>
                      )}
                      {order.trackingNumber && (
                        <p className="text-[10px] font-mono text-gold-400/80 mt-2">
                          Tracking: {order.trackingNumber}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 flex-wrap">
                    <button
                      onClick={() => openShipModal(order)}
                      className="btn-liquid-gold !text-xs !px-5 !py-2.5"
                    >
                      {order.status === 'SHIPPED' ? 'Update Tracking' : 'Mark Shipped'}
                    </button>
                    {order.status === 'SHIPPED' && (
                      <button
                        onClick={() => handleMarkDelivered(order)}
                        className="btn-glass !text-xs !px-5 !py-2.5"
                      >
                        <CheckCircle size={13} />
                        Delivered
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Ship modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Update Shipping"
        size="lg"
      >
        {selectedOrder && (
          <div className="space-y-6">
            <div className="glass-card p-5">
              <p className="text-sm font-medium text-obsidian-50">
                Order {selectedOrder.orderNumber}
              </p>
              <p className="text-xs text-obsidian-400 mt-1">
                Customer: {selectedOrder.user?.name}
              </p>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Tracking Number *
              </label>
              <input
                type="text"
                value={form.trackingNumber}
                onChange={(e) => setForm({ ...form, trackingNumber: e.target.value })}
                placeholder="e.g., BLUEDART12345678"
                className="input-glass font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Courier Company
              </label>
              <input
                type="text"
                value={form.trackingCompany}
                onChange={(e) =>
                  setForm({ ...form, trackingCompany: e.target.value })
                }
                placeholder="e.g., BlueDart, DTDC, Delhivery"
                className="input-glass"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Estimated Delivery (days)
              </label>
              <input
                type="number"
                value={form.estimatedDays}
                onChange={(e) => setForm({ ...form, estimatedDays: e.target.value })}
                min="1"
                className="input-glass tabular-nums"
              />
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t border-white/5">
              <button onClick={() => setShowModal(false)} className="btn-glass">
                Cancel
              </button>
              <button
                onClick={handleShip}
                disabled={saving}
                className="btn-liquid-gold"
              >
                <Save size={14} />
                {saving ? 'Saving...' : 'Mark as Shipped'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminShipping;