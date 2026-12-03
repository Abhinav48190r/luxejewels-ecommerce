import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import ChartCard from '../../components/admin/charts/ChartCard';
import SalesChart from '../../components/admin/charts/SalesChart';
import OrderStatusChart, {
  STATUS_COLORS,
} from '../../components/admin/charts/OrderStatusChart';
import {
  ShoppingCart, Users, Package, ArrowUpRight, ArrowDownRight,
  TrendingUp, AlertTriangle, Clock, CheckCircle, Truck, ArrowRight,
  IndianRupee, BarChart3, RotateCcw, XCircle, Heart, Award,
  Layers, Gem,
} from 'lucide-react';

const DATE_RANGES = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: '1y', label: 'Last year' },
];

const METAL_COLORS = {
  Gold: '#D4AF37',
  Silver: '#A0A0A0',
  Platinum: '#E5E4E2',
  Other: '#6B7280',
};

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [range, setRange] = useState('30d');

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const response = await adminService.getDashboard({ range });
      if (response.success) setData(response.data);
    } catch (err) {
      setError('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !data) {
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
      icon: IndianRupee,
    },
    {
      label: 'Orders',
      value: (data?.totalOrders || 0).toString(),
      change: 0,
      icon: ShoppingCart,
    },
    {
      label: 'Customers',
      value: (data?.totalCustomers || 0).toString(),
      change: 0,
      icon: Users,
    },
    {
      label: 'Products',
      value: (data?.totalProducts || 0).toString(),
      change: 0,
      icon: Package,
    },
  ];

  const orderStats = [
    { label: 'Pending', value: data?.pendingOrders || 0, icon: Clock, tone: 'gold' },
    { label: 'Shipped', value: data?.shippedOrders || 0, icon: Truck, tone: 'gold' },
    { label: 'Delivered', value: data?.deliveredOrders || 0, icon: CheckCircle, tone: 'jade' },
    { label: 'Cancelled', value: data?.cancelledOrders || 0, icon: XCircle, tone: 'ruby' },
    { label: 'Refund', value: data?.refundedCount || 0, icon: RotateCcw, tone: 'ruby' },
  ];

  const salesTrend = data?.salesTrend || [];
  const statusDistribution = (data?.orderStatusDistribution || []).filter(
    (s) => s.count > 0,
  );
  const metalSales = data?.metalTypeSales || [];
  const bestSelling = data?.bestSellingProducts || [];
  const mostLiked = data?.mostLikedProducts || [];
  const topCategories = data?.topCategories || [];

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="eyebrow mb-3">Overview</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Dash<span className="text-gradient-gold italic font-normal">board</span>
          </h1>
          <p className="text-obsidian-400 mt-2">
            Welcome back. Here's what's happening with your store today.
          </p>
        </div>

        {/* Date Range Selector */}
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="input-glass !w-auto cursor-pointer text-sm"
        >
          {DATE_RANGES.map((r) => (
            <option key={r.value} value={r.value} className="bg-obsidian-800">
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {stats.map((stat) => (
          <div key={stat.label} className="glass-card p-6">
            <div className="flex items-start justify-between mb-5">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center">
                <stat.icon size={18} className="text-gold-400" strokeWidth={1.5} />
              </div>
              {stat.change !== 0 && (
                <div
                  className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${
                    stat.change > 0
                      ? 'text-jade-300 bg-jade-500/10 border border-jade-500/30'
                      : 'text-ruby-300 bg-ruby-500/10 border border-ruby-500/30'
                  }`}
                >
                  {stat.change > 0 ? (
                    <ArrowUpRight size={12} />
                  ) : (
                    <ArrowDownRight size={12} />
                  )}
                  {Math.abs(stat.change)}%
                </div>
              )}
            </div>
            <p className="font-sans text-[28px] leading-none font-semibold text-obsidian-50 tracking-tight tabular-nums mb-2">
              {stat.value}
            </p>
            <p className="text-[10px] uppercase tracking-[0.24em] text-gold-400/80">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* SALES TREND + ORDER STATUS */}
      <div className="grid lg:grid-cols-3 gap-6 mb-8">
        <ChartCard
          title="Sales Trend"
          subtitle={`Revenue and orders over selected range`}
          icon={BarChart3}
          className="lg:col-span-2"
        >
          {salesTrend.length === 0 ? (
            <p className="py-16 text-center text-obsidian-400 text-sm">
              No sales data yet
            </p>
          ) : (
            <SalesChart data={salesTrend} />
          )}
        </ChartCard>

        <ChartCard
          title="Order Status"
          subtitle="Distribution of all orders"
          icon={ShoppingCart}
        >
          {statusDistribution.length === 0 ? (
            <p className="py-16 text-center text-obsidian-400 text-sm">
              No orders yet
            </p>
          ) : (
            <>
              <OrderStatusChart data={statusDistribution} />
              <div className="mt-4 grid grid-cols-2 gap-2">
                {statusDistribution.map((s) => (
                  <div key={s.status} className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{
                        backgroundColor: STATUS_COLORS[s.status] || '#6B7280',
                      }}
                    />
                    <span className="text-[10px] uppercase tracking-[0.2em] text-obsidian-400 truncate">
                      {s.status}
                    </span>
                    <span className="ml-auto text-xs font-semibold text-obsidian-100 tabular-nums">
                      {s.count}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </ChartCard>
      </div>

      {/* ORDER STATUS CARDS — now 5-wide incl refund */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {orderStats.map((s) => {
          const toneClasses =
            s.tone === 'ruby'
              ? 'from-ruby-500/20 to-ruby-700/10 border-ruby-400/30'
              : s.tone === 'jade'
                ? 'from-jade-500/20 to-jade-700/10 border-jade-400/30'
                : 'from-gold-500/20 to-gold-700/10 border-gold-400/30';
          const iconColor =
            s.tone === 'ruby'
              ? 'text-ruby-400'
              : s.tone === 'jade'
                ? 'text-jade-400'
                : 'text-gold-400';
          return (
            <div
              key={s.label}
              className="glass-card p-5 flex items-center gap-4"
            >
              <div
                className={`w-11 h-11 rounded-xl bg-gradient-to-br border flex items-center justify-center flex-shrink-0 ${toneClasses}`}
              >
                <s.icon size={16} className={iconColor} strokeWidth={1.75} />
              </div>
              <div>
                <p className="font-sans text-2xl leading-none font-semibold text-obsidian-50 tabular-nums">
                  {s.value}
                </p>
                <p className="text-[10px] uppercase tracking-[0.24em] text-obsidian-400 mt-1.5">
                  {s.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 🆕 METAL TYPE-WISE SALES */}
      {metalSales.length > 0 && (
        <div className="glass-panel p-6 lg:p-8 mb-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center">
                <Layers size={18} className="text-gold-400" />
              </div>
              <div>
                <h2 className="font-serif text-xl text-obsidian-50">
                  Metal Type-wise Sales
                </h2>
                <p className="text-xs text-obsidian-400 mt-0.5">
                  Revenue split by metal
                </p>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {metalSales.slice(0, 6).map((m) => {
              const color = METAL_COLORS[m.metalType] || METAL_COLORS.Other;
              return (
                <div
                  key={m.metalType}
                  className="rounded-xl border border-white/8 bg-white/[0.02] p-5"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <span className="text-sm font-semibold text-obsidian-100">
                        {m.metalType}
                      </span>
                    </div>
                    <span className="text-xs text-gold-400 font-medium tabular-nums">
                      {m.share}% share
                    </span>
                  </div>

                  <p className="font-serif text-2xl font-bold text-obsidian-50 tabular-nums mb-1">
                    ₹{Math.round(m.revenue).toLocaleString('en-IN')}
                  </p>
                  <p className="text-[10px] text-obsidian-500 mb-4">
                    Revenue from {m.quantity} pieces across {m.orderCount} order
                    {m.orderCount !== 1 ? 's' : ''}
                  </p>

                  {/* Progress bar */}
                  <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.max(2, m.share)}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 🆕 BEST SELLING + MOST LIKED */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {/* Best Selling */}
        <div className="glass-panel p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center">
              <Award size={18} className="text-gold-400" />
            </div>
            <h2 className="font-serif text-xl text-obsidian-50">
              Best Selling Products
            </h2>
          </div>

          {bestSelling.length === 0 ? (
            <p className="text-sm text-obsidian-400 py-8 text-center">
              No sales yet
            </p>
          ) : (
            <div className="space-y-3">
              {bestSelling.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/[0.02] transition-colors"
                >
                  <div className="w-11 h-11 rounded-lg bg-white/5 border border-white/8 overflow-hidden flex-shrink-0">
                    {p.image ? (
                      <img
                        src={p.image}
                        alt={p.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package size={16} className="text-obsidian-500" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-obsidian-100 font-medium truncate">
                      {p.name}
                    </p>
                    <p className="text-[10px] text-obsidian-500 mt-0.5">
                      {p.soldCount} sold · ₹
                      {Math.round(p.revenue).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <span className="text-[10px] uppercase tracking-[0.15em] font-semibold text-gold-400 bg-gold-400/10 border border-gold-400/30 px-2 py-1 rounded-full flex-shrink-0">
                    Rank #{p.rank}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Most Liked */}
        <div className="glass-panel p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-ruby-400/50 to-transparent" />
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-ruby-500/20 to-ruby-700/10 border border-ruby-400/30 flex items-center justify-center">
              <Heart size={18} className="text-ruby-400" fill="currentColor" />
            </div>
            <h2 className="font-serif text-xl text-obsidian-50">
              Most Liked Products
            </h2>
          </div>

          {mostLiked.length === 0 ? (
            <p className="text-sm text-obsidian-400 py-8 text-center">
              No wishlist data yet
            </p>
          ) : (
            <div className="space-y-3">
              {mostLiked.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/[0.02] transition-colors"
                >
                  <div className="w-11 h-11 rounded-lg bg-white/5 border border-white/8 overflow-hidden flex-shrink-0">
                    {p.image ? (
                      <img
                        src={p.image}
                        alt={p.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package size={16} className="text-obsidian-500" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-obsidian-100 font-medium truncate">
                      {p.name}
                    </p>
                  </div>
                  <span className="text-[10px] uppercase tracking-[0.15em] font-semibold text-ruby-400 bg-ruby-400/10 border border-ruby-400/30 px-2 py-1 rounded-full flex-shrink-0 flex items-center gap-1">
                    <Heart size={9} fill="currentColor" />
                    {p.likeCount}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 🆕 TOP CATEGORIES */}
      {topCategories.length > 0 && (
        <div className="glass-panel p-6 lg:p-8 mb-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center">
              <Gem size={18} className="text-gold-400" />
            </div>
            <div>
              <h2 className="font-serif text-xl text-obsidian-50">
                Top Categories
              </h2>
              <p className="text-xs text-obsidian-400 mt-0.5">
                Revenue by category
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {topCategories.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-white/8 bg-white/[0.02] p-4"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-obsidian-100 truncate">
                    {c.name}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.15em] font-semibold text-gold-400 bg-gold-400/10 border border-gold-400/30 px-2 py-0.5 rounded-full flex-shrink-0 ml-2">
                    {c.purchaseCount} purchased
                  </span>
                </div>
                <p className="font-sans text-lg font-semibold text-gradient-gold tabular-nums">
                  ₹{Math.round(c.revenue).toLocaleString('en-IN')}
                </p>
                <div className="mt-3 h-1 rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-gold-500 to-gold-400"
                    style={{ width: `${Math.max(3, c.share)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* QUICK ACTIONS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { to: '/admin/products', label: 'Products', desc: 'Manage catalog', icon: Package },
          { to: '/admin/orders', label: 'Orders', desc: 'Process & ship', icon: ShoppingCart },
          { to: '/admin/customers', label: 'Customers', desc: 'View accounts', icon: Users },
          { to: '/admin/analytics', label: 'Analytics', desc: 'View insights', icon: TrendingUp },
        ].map((action) => (
          <Link key={action.label} to={action.to} className="group glass-card p-6">
            <action.icon
              size={22}
              className="text-gold-400 mb-4 group-hover:text-gold-300 group-hover:scale-110 transition-all"
              strokeWidth={1.5}
            />
            <h3 className="font-serif text-lg text-obsidian-50 mb-1">
              {action.label}
            </h3>
            <p className="text-xs text-obsidian-400">{action.desc}</p>
          </Link>
        ))}
      </div>

      {/* RECENT ORDERS + LOW STOCK */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel overflow-hidden">
          <div className="flex items-center justify-between p-6 border-b border-white/5">
            <div>
              <h2 className="font-serif text-xl text-obsidian-50">
                Recent Orders
              </h2>
              <p className="text-xs text-obsidian-400 mt-1">
                Latest transactions
              </p>
            </div>
            <Link
              to="/admin/orders"
              className="group inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] font-semibold text-gold-400 hover:text-gold-300 transition-colors"
            >
              View All
              <ArrowRight
                size={12}
                className="group-hover:translate-x-1 transition-transform"
              />
            </Link>
          </div>

          {data?.recentOrders?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr className="border-b border-white/5 text-[10px] uppercase tracking-[0.2em] text-gold-400/80">
                    <th className="text-left px-6 py-3 font-semibold">Order</th>
                    <th className="text-left px-4 py-3 font-semibold">Customer</th>
                    <th className="text-left px-4 py-3 font-semibold">Email</th>
                    <th className="text-right px-4 py-3 font-semibold">Amount</th>
                    <th className="text-right px-6 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {data.recentOrders.slice(0, 6).map((order) => {
                    const isFailed =
                      order.paymentStatus === 'FAILED' ||
                      order.status === 'CANCELLED';
                    const isSuccess =
                      order.paymentStatus === 'PAID' ||
                      order.status === 'DELIVERED';
                    return (
                      <tr
                        key={order.id}
                        className="hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="px-6 py-3">
                          <span className="font-mono text-xs text-obsidian-100 font-semibold">
                            {order.orderNumber}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-xs text-obsidian-200 truncate max-w-[140px]">
                            {order.user?.name || 'Customer'}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-xs text-obsidian-400 truncate max-w-[180px]">
                            {order.user?.email || '—'}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="font-sans text-sm font-semibold text-obsidian-50 tabular-nums">
                            ₹{parseFloat(order.total).toLocaleString('en-IN')}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-right">
                          <span
                            className={`inline-flex items-center gap-1 text-[9px] uppercase tracking-[0.15em] font-semibold px-2 py-1 rounded-full border ${
                              isFailed
                                ? 'text-ruby-300 bg-ruby-500/10 border-ruby-500/30'
                                : isSuccess
                                  ? 'text-jade-300 bg-jade-500/10 border-jade-500/30'
                                  : 'text-gold-300 bg-gold-500/10 border-gold-500/30'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isFailed
                                  ? 'bg-ruby-400'
                                  : isSuccess
                                    ? 'bg-jade-400'
                                    : 'bg-gold-400'
                              }`}
                            />
                            {isFailed
                              ? 'Failed'
                              : isSuccess
                                ? 'Success'
                                : order.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="p-10 text-center text-obsidian-400 text-sm">
              No recent orders
            </p>
          )}
        </div>

        <div className="glass-panel overflow-hidden">
          <div className="flex items-center justify-between p-6 border-b border-white/5">
            <div>
              <h2 className="font-serif text-xl text-obsidian-50">Low Stock</h2>
              <p className="text-xs text-obsidian-400 mt-1">
                Items needing restock
              </p>
            </div>
            <Link
              to="/admin/inventory"
              className="group inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] font-semibold text-gold-400 hover:text-gold-300 transition-colors"
            >
              Manage
              <ArrowRight
                size={12}
                className="group-hover:translate-x-1 transition-transform"
              />
            </Link>
          </div>

          {data?.lowStockProducts?.length > 0 ? (
            <div className="divide-y divide-white/5">
              {data.lowStockProducts.slice(0, 6).map((product) => {
                const isOut = product.stockQuantity === 0;
                return (
                  <div key={product.id} className="p-5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-obsidian-100 truncate">
                          {product.name}
                        </p>
                        <p className="text-[10px] font-mono text-obsidian-500 mt-0.5">
                          {product.sku || '—'}
                        </p>
                      </div>
                      <span
                        className={`text-[9px] uppercase tracking-[0.15em] font-semibold px-2 py-1 rounded-full border flex-shrink-0 ${
                          isOut
                            ? 'text-ruby-300 bg-ruby-500/10 border-ruby-500/30'
                            : 'text-gold-300 bg-gold-500/10 border-gold-500/30'
                        }`}
                      >
                        {isOut
                          ? 'Out of Stock'
                          : `Low · ${product.stockQuantity}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-10 text-center">
              <div className="w-14 h-14 rounded-full bg-jade-500/10 border border-jade-500/30 flex items-center justify-center mx-auto mb-3">
                <CheckCircle
                  size={24}
                  className="text-jade-400"
                  strokeWidth={1.5}
                />
              </div>
              <p className="text-xs text-obsidian-400">All items well stocked</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;