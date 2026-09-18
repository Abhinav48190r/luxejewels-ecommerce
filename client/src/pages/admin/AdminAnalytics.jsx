import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import {
  IndianRupee, ShoppingCart, Users, Package, BarChart3, Calendar,
  ArrowUpRight, ArrowDownRight, TrendingUp, Crown, Award, Medal
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminAnalytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('30d');

  useEffect(() => { loadAnalytics(); }, [range]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const response = await adminService.getAnalytics({ range });
      if (response.success) {
        setData(response.data);
      }
    } catch (error) {
      console.error('Failed to load analytics:', error);
      setData({
        totalRevenue: 0,
        totalOrders: 0,
        avgOrderValue: 0,
        totalCustomers: 0,
        revenueChange: 0,
        ordersChange: 0,
        customersChange: 0,
        revenueByDay: [],
        topProducts: [],
        topCategories: []
      });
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

  const stats = {
    totalRevenue: data?.totalRevenue || 0,
    totalOrders: data?.totalOrders || 0,
    avgOrderValue: data?.avgOrderValue || 0,
    totalCustomers: data?.totalCustomers || 0,
    revenueChange: data?.revenueChange || 0,
    ordersChange: data?.ordersChange || 0,
    customersChange: data?.customersChange || 0
  };

  const statCards = [
    {
      label: 'Total Revenue',
      value: `₹${Number(stats.totalRevenue).toLocaleString('en-IN')}`,
      change: stats.revenueChange,
      icon: IndianRupee
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders.toString(),
      change: stats.ordersChange,
      icon: ShoppingCart
    },
    {
      label: 'Avg Order Value',
      value: `₹${Number(stats.avgOrderValue).toLocaleString('en-IN')}`,
      change: 0,
      icon: TrendingUp
    },
    {
      label: 'Total Customers',
      value: stats.totalCustomers.toString(),
      change: stats.customersChange,
      icon: Users
    }
  ];

  const revenueByDay = data?.revenueByDay || [];
  const maxRevenue = Math.max(...revenueByDay.map((d) => d.revenue || 0), 1);
  const topProducts = data?.topProducts || [];
  const topCategories = data?.topCategories || [];
  const maxCategoryRevenue = Math.max(...topCategories.map((c) => c.revenue || 0), 1);

  const rankIcons = [Crown, Award, Medal];

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* ==========================================
          HEADER
      ========================================== */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
            Insights
          </p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900">
            Analytics
          </h1>
          <p className="text-taupe-500 mt-2">
            Business insights and performance metrics
          </p>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <Calendar size={14} className="text-taupe-500" />
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="appearance-none bg-white border border-taupe-200 px-5 py-2.5 text-sm
                       focus:outline-none focus:border-gold-500 cursor-pointer"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
        </div>
      </div>

      {/* ==========================================
          STAT CARDS
      ========================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        {statCards.map((stat) => (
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
            <p className="font-sans text-[28px] leading-none font-semibold text-ink-900 tabular-nums tracking-tight mb-2">
              {stat.value}
            </p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* ==========================================
          REVENUE CHART
      ========================================== */}
      <div className="bg-white p-6 lg:p-8 mb-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <BarChart3 size={16} className="text-gold-500" strokeWidth={1.75} />
              <h2 className="font-serif text-xl text-ink-900">Revenue Over Time</h2>
            </div>
            <p className="text-xs text-taupe-500 ml-7">
              Daily revenue breakdown for the selected period
            </p>
          </div>
        </div>

        {revenueByDay.length === 0 ? (
          <div className="text-center py-16">
            <BarChart3 size={48} className="mx-auto text-taupe-300 mb-4" strokeWidth={1.5} />
            <p className="text-taupe-500 text-sm">No revenue data for this period</p>
          </div>
        ) : (
          <div className="flex items-end gap-1 h-56">
            {revenueByDay.map((day, i) => {
              const heightPct = (day.revenue / maxRevenue) * 100;
              return (
                <div key={i} className="flex-1 flex flex-col items-center group relative">
                  {/* Tooltip */}
                  <div className="absolute -top-9 left-1/2 -translate-x-1/2 bg-ink-900 text-ivory-100 text-[10px] font-medium px-2.5 py-1.5 
                                  opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                    ₹{Number(day.revenue).toLocaleString('en-IN')}
                  </div>

                  {/* Bar */}
                  <div
                    className="w-full bg-gradient-to-t from-gold-500 to-gold-400 transition-all duration-300 
                               group-hover:from-gold-600 group-hover:to-gold-500"
                    style={{ height: `${Math.max(heightPct, 2)}%`, minHeight: '4px' }}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ==========================================
          TOP PRODUCTS + TOP CATEGORIES
      ========================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* TOP PRODUCTS */}
        <div className="bg-white">
          <div className="p-6 border-b border-taupe-100">
            <div className="flex items-center gap-3 mb-1">
              <Package size={16} className="text-gold-500" strokeWidth={1.75} />
              <h2 className="font-serif text-xl text-ink-900">Top Selling Products</h2>
            </div>
            <p className="text-xs text-taupe-500 ml-7">
              Best performers by revenue
            </p>
          </div>

          {topProducts.length === 0 ? (
            <p className="p-10 text-center text-taupe-500 text-sm">No sales data yet</p>
          ) : (
            <div className="divide-y divide-taupe-100">
              {topProducts.slice(0, 5).map((product, i) => {
                const RankIcon = rankIcons[i];
                return (
                  <div key={product.id} className="p-5 flex items-center gap-4 hover:bg-ivory-100/50 transition-colors">
                    {/* Rank */}
                    <div className={`w-9 h-9 flex items-center justify-center flex-shrink-0 ${
                      i === 0 ? 'bg-gold-500 text-white' :
                      i === 1 ? 'bg-ink-300 text-white' :
                      i === 2 ? 'bg-amber-600/70 text-white' :
                      'bg-ivory-200 text-taupe-500'
                    }`}>
                      {i < 3 && RankIcon ? (
                        <RankIcon size={16} strokeWidth={1.75} />
                      ) : (
                        <span className="font-sans text-xs font-bold tabular-nums">
                          {i + 1}
                        </span>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-ink-900 truncate">
                        {product.name}
                      </p>
                      <p className="text-[10px] uppercase tracking-[0.15em] text-taupe-500 mt-0.5">
                        {product.soldCount || 0} units sold
                      </p>
                    </div>

                    {/* Revenue */}
                    <p className="font-sans text-sm font-semibold text-ink-900 tabular-nums whitespace-nowrap">
                      ₹{Number(product.revenue || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* TOP CATEGORIES */}
        <div className="bg-white">
          <div className="p-6 border-b border-taupe-100">
            <div className="flex items-center gap-3 mb-1">
              <TrendingUp size={16} className="text-gold-500" strokeWidth={1.75} />
              <h2 className="font-serif text-xl text-ink-900">Category Performance</h2>
            </div>
            <p className="text-xs text-taupe-500 ml-7">
              Revenue share across categories
            </p>
          </div>

          {topCategories.length === 0 ? (
            <p className="p-10 text-center text-taupe-500 text-sm">No category data yet</p>
          ) : (
            <div className="p-6 space-y-5">
              {topCategories.slice(0, 5).map((cat, i) => {
                const pct = ((cat.revenue || 0) / maxCategoryRevenue) * 100;
                return (
                  <div key={cat.id || i}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-ink-900">
                        {cat.name}
                      </span>
                      <span className="font-sans text-sm font-semibold text-ink-900 tabular-nums">
                        ₹{Number(cat.revenue || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="h-1.5 bg-ivory-200 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-gold-400 to-gold-600 transition-all duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[10px] uppercase tracking-[0.15em] text-taupe-500 mt-1.5">
                      {pct.toFixed(1)}% of total
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminAnalytics;