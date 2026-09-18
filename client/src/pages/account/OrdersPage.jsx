import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { orderService } from '../../services/orderService';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import Breadcrumb from '../../components/common/Breadcrumb';
import { Package, ArrowRight, Eye } from 'lucide-react';
import toast from 'react-hot-toast';

const OrdersPage = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    loadOrders();
  }, [isAuthenticated, navigate]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const response = await orderService.getMyOrders({ page: 1, limit: 50 });
      if (response.success) setOrders(response.data);
    } catch (error) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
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

  const filteredOrders = orders.filter((o) => {
    if (filter === 'ALL') return true;
    if (filter === 'ACTIVE') {
      return ['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED'].includes(o.status);
    }
    if (filter === 'COMPLETED') return o.status === 'DELIVERED';
    if (filter === 'CANCELLED') return ['CANCELLED', 'REFUNDED'].includes(o.status);
    return true;
  });

  const filters = [
    { key: 'ALL', label: 'All' },
    { key: 'ACTIVE', label: 'Active' },
    { key: 'COMPLETED', label: 'Delivered' },
    { key: 'CANCELLED', label: 'Cancelled' }
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  return (
    <div className="bg-ivory-100 min-h-screen">
      <div className="container-lux py-8 lg:py-12">
        <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'My Orders' }]} />

        <div className="mt-6 mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
              Order History
            </p>
            <h1 className="font-serif text-4xl md:text-5xl font-bold text-ink-900">
              Your Orders
            </h1>
          </div>
          <Link
            to="/products"
            className="group inline-flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] font-semibold text-ink-900 hover:text-gold-500 transition-colors"
          >
            Continue Shopping
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* Filters */}
        {orders.length > 0 && (
          <div className="flex gap-1 mb-8 overflow-x-auto no-scrollbar pb-2">
            {filters.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-5 py-2.5 text-[11px] uppercase tracking-[0.15em] font-semibold whitespace-nowrap transition-colors ${
                  filter === f.key
                    ? 'bg-ink-900 text-ivory-100'
                    : 'bg-white text-taupe-600 hover:text-ink-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {/* Orders */}
        {orders.length === 0 ? (
          <div className="bg-white p-16 text-center">
            <Package size={48} className="text-taupe-300 mx-auto mb-6" strokeWidth={1.5} />
            <h2 className="font-serif text-2xl text-ink-900 mb-3">No orders yet</h2>
            <p className="text-taupe-500 mb-8">Your order history will appear here.</p>
            <Link to="/products" className="btn btn-primary inline-flex">
              Start Shopping
            </Link>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white p-16 text-center">
            <p className="text-taupe-500">No orders in this category.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div key={order.id} className="bg-white hover:shadow-lux-sm transition-shadow">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 border-b border-taupe-100">
                  <div className="flex items-center gap-5">
                    <div className="w-12 h-12 bg-ivory-200 flex items-center justify-center flex-shrink-0">
                      <Package size={20} className="text-taupe-500" strokeWidth={1.5} />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500 mb-0.5">
                        Order
                      </p>
                      <p className="font-mono text-sm text-ink-900">{order.orderNumber}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500 mb-0.5">
                        Date
                      </p>
                      <p className="text-ink-800">
                        {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500 mb-0.5">
                        Total
                      </p>
                      <p className="font-serif text-lg text-ink-900">
                        ₹{parseFloat(order.total).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500 mb-0.5">
                        Status
                      </p>
                      <p className={`font-medium ${getStatusColor(order.status)}`}>
                        {order.status}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Body */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6">
                  <div className="flex-1">
                    {order.orderItems?.[0] && (
                      <p className="text-sm text-taupe-600">
                        <span className="text-ink-900 font-medium">{order.orderItems[0].productName}</span>
                        {order.orderItems.length > 1 && (
                          <span className="text-taupe-500"> + {order.orderItems.length - 1} more</span>
                        )}
                      </p>
                    )}
                  </div>

                  <Link
                    to={`/account/orders/${order.id}`}
                    className="group inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.15em] font-semibold text-gold-600 hover:text-gold-700 transition-colors"
                  >
                    <Eye size={12} />
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrdersPage;