import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import {
  Search, Truck, Package, CheckCircle, MapPin, RefreshCw, Save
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
    note: ''
  });

  useEffect(() => { loadOrders(); }, [filter]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const params = { limit: 100 };
      if (filter === 'pending') params.status = 'CONFIRMED';
      else if (filter === 'packed') params.status = 'PACKED';
      else if (filter === 'shipped') params.status = 'SHIPPED';
      else if (filter === 'delivered') params.status = 'DELIVERED';

      const response = await adminService.getOrders(params);
      if (response.success) setOrders(response.data);
    } catch {
      toast.error('Failed to load orders');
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
      note: ''
    });
    setShowModal(true);
  };

  const handleShip = async () => {
    if (!form.trackingNumber) {
      return toast.error('Tracking number is required');
    }
    setSaving(true);
    try {
      const response = await adminService.updateOrderStatus(selectedOrder.id, {
        status: 'SHIPPED',
        trackingNumber: form.trackingNumber,
        trackingCompany: form.trackingCompany
      });
      if (response.success) {
        toast.success('Order marked as shipped');
        setShowModal(false);
        loadOrders();
      }
    } catch {
      toast.error('Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkDelivered = async (order) => {
    if (!window.confirm('Mark this order as delivered?')) return;
    try {
      const response = await adminService.updateOrderStatus(order.id, {
        status: 'DELIVERED'
      });
      if (response.success) {
        toast.success('Marked as delivered');
        loadOrders();
      }
    } catch {
      toast.error('Failed to update');
    }
  };

  const filtered = orders.filter((o) =>
    !search
    || o.orderNumber.toLowerCase().includes(search.toLowerCase())
    || o.user?.email?.toLowerCase().includes(search.toLowerCase())
  );

  const tabs = [
    { key: 'pending', label: 'To Ship', icon: Package },
    { key: 'packed', label: 'Packed', icon: Package },
    { key: 'shipped', label: 'In Transit', icon: Truck },
    { key: 'delivered', label: 'Delivered', icon: CheckCircle }
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
            Fulfillment
          </p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900">
            Shipping
          </h1>
          <p className="text-taupe-500 mt-2">
            Track and manage order shipments
          </p>
        </div>
        <button
          onClick={loadOrders}
          className="group inline-flex items-center gap-2 self-start md:self-auto px-5 py-3 border border-taupe-200 hover:bg-white transition-colors text-xs uppercase tracking-[0.15em] font-semibold"
        >
          <RefreshCw size={14} className="group-hover:rotate-180 transition-transform duration-500" />
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-[11px] uppercase tracking-[0.15em] font-semibold whitespace-nowrap transition-colors ${
              filter === tab.key
                ? 'bg-ink-900 text-ivory-100'
                : 'bg-white text-taupe-600 hover:text-ink-900'
            }`}
          >
            <tab.icon size={13} />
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
            placeholder="Search by order number or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-ivory-100 border border-taupe-200 text-sm
                       focus:outline-none focus:border-gold-500 transition-colors"
          />
        </div>
      </div>

      {/* Orders */}
      {loading ? (
        <div className="flex justify-center items-center py-20 bg-white">
          <Loader size="lg" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white p-16 text-center">
          <Truck size={48} className="text-taupe-300 mx-auto mb-6" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl text-ink-900 mb-3">No orders in this stage</h2>
          <p className="text-taupe-500">Orders will appear here as they move through fulfillment.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const shipping = typeof order.shippingAddress === 'string'
              ? JSON.parse(order.shippingAddress)
              : order.shippingAddress;

            return (
              <div key={order.id} className="bg-white p-6 hover:shadow-lux-sm transition-shadow">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
                  {/* Info */}
                  <div className="flex items-start gap-4 flex-1">
                    <div className="w-12 h-12 bg-ivory-200 flex items-center justify-center flex-shrink-0">
                      <Truck size={18} className="text-taupe-500" strokeWidth={1.5} />
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <code className="font-mono text-sm text-ink-900">
                          {order.orderNumber}
                        </code>
                        <span className={`text-[10px] uppercase tracking-[0.15em] font-semibold ${
                          order.status === 'DELIVERED' ? 'text-sage-600' :
                          order.status === 'SHIPPED' ? 'text-gold-600' :
                          'text-taupe-500'
                        }`}>
                          {order.status}
                        </span>
                      </div>
                      <p className="text-sm text-taupe-600">{order.user?.name}</p>
                      {shipping && (
                        <p className="text-xs text-taupe-500 flex items-center gap-1.5 mt-1.5">
                          <MapPin size={11} />
                          {shipping.city}, {shipping.state}
                        </p>
                      )}
                      {order.trackingNumber && (
                        <p className="text-[10px] font-mono text-taupe-500 mt-2">
                          Tracking: {order.trackingNumber}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3">
                    <button
                      onClick={() => openShipModal(order)}
                      className="btn btn-primary text-xs px-5 py-2.5"
                    >
                      {order.status === 'SHIPPED' ? 'Update Tracking' : 'Mark Shipped'}
                    </button>
                    {order.status === 'SHIPPED' && (
                      <button
                        onClick={() => handleMarkDelivered(order)}
                        className="btn btn-outline text-xs px-5 py-2.5"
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
            <div className="bg-ivory-100 p-5">
              <p className="text-sm font-medium text-ink-900">
                Order {selectedOrder.orderNumber}
              </p>
              <p className="text-xs text-taupe-500 mt-1">
                Customer: {selectedOrder.user?.name}
              </p>
            </div>

            <div>
              <label className="label-lux">Tracking Number *</label>
              <input
                type="text"
                value={form.trackingNumber}
                onChange={(e) => setForm({ ...form, trackingNumber: e.target.value })}
                placeholder="e.g., BLUEDART12345678"
                className="input-lux font-mono"
              />
            </div>

            <div>
              <label className="label-lux">Courier Company</label>
              <input
                type="text"
                value={form.trackingCompany}
                onChange={(e) => setForm({ ...form, trackingCompany: e.target.value })}
                placeholder="e.g., BlueDart, DTDC, Delhivery"
                className="input-lux"
              />
            </div>

            <div>
              <label className="label-lux">Estimated Delivery (days)</label>
              <input
                type="number"
                value={form.estimatedDays}
                onChange={(e) => setForm({ ...form, estimatedDays: e.target.value })}
                min="1"
                className="input-lux"
              />
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t border-taupe-200">
              <button onClick={() => setShowModal(false)} className="btn btn-outline">
                Cancel
              </button>
              <button
                onClick={handleShip}
                disabled={saving}
                className="btn btn-primary"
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