import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import {
  DollarSign, ShoppingCart, Users, Package, ArrowUpRight,
  ArrowDownRight, TrendingUp, AlertTriangle, Clock, CheckCircle,
  Truck, ArrowRight, IndianRupee
} from 'lucide-react';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRange, setTimeRange] = useState('30d');

  useEffect(() => { loadDashboard(); }, [timeRange]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const response = await adminService.getDashboard();
      if (response.success) setData(response.data);
    } catch (err) {
      setError('Failed to load dashboard');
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

  const stats = [
    {
      label: 'Revenue',
      value: `₹${(data?.totalRevenue || 0).toLocaleString('en-IN')}`,
      change: data?.revenueChange || 0,
      icon: IndianRupee
    },
    {
      label: 'Orders',
      value: (data?.totalOrders || 0).toString(),
      change: data?.ordersChange || 0,
      icon: ShoppingCart
    },
    {
      label: 'Customers',
      value: (data?.totalCustomers || 0).toString(),
      change: data?.customersChange || 0,
      icon: Users
    },
    {
      label: 'Products',
      value: (data?.totalProducts || 0).toString(),
      change: 0,
      icon: Package
    }
  ];

  const orderStats = [
    { label: 'Pending', value: data?.pendingOrders || 0, icon: Clock },
    { label: 'Confirmed', value: data?.confirmedOrders || 0, icon: CheckCircle },
    { label: 'Shipped', value: data?.shippedOrders || 0, icon: Truck },
    { label: 'Delivered', value: data?.deliveredOrders || 0, icon: CheckCircle }
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
            Overview
          </p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900">
            Dashboard
          </h1>
          <p className="text-taupe-500 mt-2">
            Welcome back. Here's what's happening with your store today.
          </p>
        </div>

        <select
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          className="self-start md:self-auto appearance-none bg-white border border-taupe-200 
                     px-5 py-2.5 text-sm focus:outline-none focus:border-gold-500 cursor-pointer"
        >
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
          <option value="1y">Last year</option>
        </select>
      </div>

      {/* ==========================================
          STATS CARDS — FIXED TYPOGRAPHY
      ========================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white p-6 hover:shadow-lux-sm transition-shadow">
            <div className="flex items-start justify-between mb-5">
              <div className="w-11 h-11 bg-ivory-200 flex items-center justify-center">
                <stat.icon size={18} className="text-ink-700" strokeWidth={1.5} />
              </div>
              {stat.change !== 0 && (
                <div className={`flex items-center gap-1 text-xs font-semibold ${
                  stat.change > 0 ? 'text-sage-600' : 'text-blush-500'
                }`}>
                  {stat.change > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                  {Math.abs(stat.change)}%
                </div>
              )}
            </div>

            {/* Number — sans-serif, tabular, tight */}
            <p className="font-sans text-[28px] leading-none font-semibold text-ink-900 tracking-tight tabular-nums mb-2">
              {stat.value}
            </p>

            <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* ==========================================
          ORDER STATUS
      ========================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {orderStats.map((s) => (
          <div key={s.label} className="bg-white p-5 flex items-center gap-4">
            <div className="w-10 h-10 bg-ivory-200 flex items-center justify-center flex-shrink-0">
              <s.icon size={16} className="text-gold-600" strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-sans text-2xl leading-none font-semibold text-ink-900 tabular-nums">
                {s.value}
              </p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500 mt-1">
                {s.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* ==========================================
          QUICK ACTIONS
      ========================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {[
          { to: '/admin/products', label: 'Products', desc: 'Manage catalog', icon: Package },
          { to: '/admin/orders', label: 'Orders', desc: 'Process & ship', icon: ShoppingCart },
          { to: '/admin/customers', label: 'Customers', desc: 'View accounts', icon: Users },
          { to: '/admin/analytics', label: 'Analytics', desc: 'View insights', icon: TrendingUp }
        ].map((action) => (
          <Link
            key={action.label}
            to={action.to}
            className="group bg-white p-6 hover:shadow-lux transition-all border border-transparent hover:border-gold-200"
          >
            <action.icon size={22} className="text-gold-500 mb-4 group-hover:scale-110 transition-transform" strokeWidth={1.5} />
            <h3 className="font-serif text-lg text-ink-900 mb-1">{action.label}</h3>
            <p className="text-xs text-taupe-500">{action.desc}</p>
          </Link>
        ))}
      </div>

      {/* ==========================================
          RECENT ORDERS + LOW STOCK
      ========================================== */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white">
          <div className="flex items-center justify-between p-6 border-b border-taupe-100">
            <div>
              <h2 className="font-serif text-xl text-ink-900">Recent Orders</h2>
              <p className="text-xs text-taupe-500 mt-1">Latest transactions</p>
            </div>
            <Link
              to="/admin/orders"
              className="group inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.15em] font-semibold text-gold-600 hover:text-gold-700 transition-colors"
            >
              View All
              <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {data?.recentOrders?.length > 0 ? (
            <div className="divide-y divide-taupe-100">
              {data.recentOrders.slice(0, 5).map((order) => (
                <div key={order.id} className="flex items-center justify-between p-6 hover:bg-ivory-100/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-ivory-200 flex items-center justify-center flex-shrink-0">
                      <ShoppingCart size={16} className="text-taupe-500" strokeWidth={1.5} />
                    </div>
                    <div>
                      <p className="font-mono text-xs text-ink-900 font-semibold">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-taupe-500 mt-0.5">{order.user?.name || 'Customer'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-sans text-lg font-semibold text-ink-900 tabular-nums">
                      ₹{parseFloat(order.total).toLocaleString('en-IN')}
                    </p>
                    <p className={`text-[10px] uppercase tracking-[0.15em] font-semibold mt-0.5 ${
                      order.status === 'DELIVERED' ? 'text-sage-600' :
                      order.status === 'CANCELLED' ? 'text-blush-500' :
                      'text-gold-600'
                    }`}>
                      {order.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="p-10 text-center text-taupe-500 text-sm">No recent orders</p>
          )}
        </div>

        <div className="bg-white">
          <div className="flex items-center justify-between p-6 border-b border-taupe-100">
            <div>
              <h2 className="font-serif text-xl text-ink-900">Low Stock</h2>
              <p className="text-xs text-taupe-500 mt-1">Items needing restock</p>
            </div>
            <Link
              to="/admin/inventory"
              className="group inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.15em] font-semibold text-gold-600 hover:text-gold-700 transition-colors"
            >
              Manage
              <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {data?.lowStockProducts?.length > 0 ? (
            <div className="divide-y divide-taupe-100">
              {data.lowStockProducts.slice(0, 5).map((product) => (
                <div key={product.id} className="p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-ink-900 truncate">{product.name}</p>
                      <p className="text-[10px] font-mono text-taupe-500 mt-0.5">
                        {product.sku || '—'}
                      </p>
                    </div>
                    <div className="ml-3 flex items-center gap-2">
                      <AlertTriangle size={13} className="text-blush-500" />
                      <span className="font-sans text-sm font-semibold text-blush-500 tabular-nums">
                        {product.stockQuantity}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-10 text-center">
              <CheckCircle size={32} className="text-sage-500 mx-auto mb-3" strokeWidth={1.5} />
              <p className="text-xs text-taupe-500">All items well stocked</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;