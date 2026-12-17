import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { useChartTheme } from '../../components/admin/charts/chartTheme';
import { inr, ADMIN_ORDER_STATUS } from '../../utils/format';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import ChartCard from '../../components/admin/charts/ChartCard';
import SalesChart from '../../components/admin/charts/SalesChart';
import TopProductsChart from '../../components/admin/charts/TopProductsChart';
import CategoryPerformanceChart from '../../components/admin/charts/CategoryPerformanceChart';
import CustomerGrowthChart from '../../components/admin/charts/CustomerGrowthChart';
import OrderStatusChart from '../../components/admin/charts/OrderStatusChart';
import {
  IndianRupee, ShoppingCart, Users, TrendingUp, BarChart3, Calendar,
  ArrowUpRight, ArrowDownRight, Package, Layers, UserPlus,
} from 'lucide-react';

const AdminAnalytics = () => {
  const ct = useChartTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('30d');
  // custom period (both days included)
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10));
  const [to, setTo] = useState(today);
  const [applied, setApplied] = useState(null);
  const [exporting, setExporting] = useState('');
  const params = range === 'custom' && applied ? applied : { range: range === 'custom' ? '30d' : range };
  const [error, setError] = useState('');

  useEffect(() => {
    loadAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, applied]);

  const applyCustom = (e) => {
    e.preventDefault();
    if (!from || !to || from > to) { setError('The start date must be on or before the end date'); return; }
    setError('');
    setApplied({ from, to });
  };

  const download = async (format) => {
    setExporting(format);
    try {
      const blob = await adminService.downloadSalesReport({ ...params, format });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sales-report.${format}`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      setError('Could not export the report');
    } finally {
      setExporting('');
    }
  };

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await adminService.getAnalytics(params);
      if (response.success) {
        setData(response.data);
      }
    } catch (err) {
      // show the problem instead of a page of zeros that look like real numbers
      setError(err.response?.data?.message || 'Could not load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (error && !data) {
    return <div className="p-6 lg:p-10"><ErrorState title="Couldn't load analytics" message={error} onRetry={loadAnalytics} /></div>;
  }

  // full-page loader only the first time; changing the range keeps the page and dims it
  if (loading && !data) {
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
    customersChange: data?.customersChange || 0,
  };

  const statCards = [
    {
      label: 'Total Revenue',
      value: inr(Math.round(Number(stats.totalRevenue) || 0)),
      change: stats.revenueChange,
      icon: IndianRupee,
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders.toString(),
      change: stats.ordersChange,
      icon: ShoppingCart,
    },
    {
      label: 'Avg Order Value',
      value: inr(Math.round(Number(stats.avgOrderValue) || 0)),
      change: 0,
      icon: TrendingUp,
    },
    {
      label: 'New Customers',
      value: stats.totalCustomers.toString(),
      change: stats.customersChange,
      icon: Users,
    },
  ];

  const revenueByDay = data?.revenueByDay || [];
  const orderStatusDistribution = (data?.orderStatusDistribution || []).filter(
    (s) => s.count > 0
  );
  const topProducts = data?.topProducts || [];
  const topCategories = data?.topCategories || [];

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="eyebrow mb-3">Insights</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Analytics
          </h1>
          <p className="text-obsidian-400 mt-2">
            Business insights and performance metrics
          </p>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <Calendar size={14} className="text-gold-400" />
          <label htmlFor="an-range" className="sr-only">Period</label>
          <select
            id="an-range"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="input-glass !w-auto !py-2.5 !px-5 cursor-pointer text-sm"
          >
            <option value="7d" className="bg-obsidian-800">
              Last 7 days
            </option>
            <option value="30d" className="bg-obsidian-800">
              Last 30 days
            </option>
            <option value="90d" className="bg-obsidian-800">
              Last 90 days
            </option>
            <option value="1y" className="bg-obsidian-800">
              Last year
            </option>
            <option value="custom" className="bg-obsidian-800">
              Custom dates…
            </option>
          </select>
        </div>
      </div>

      {/* Custom period + export */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-8">
        {range === 'custom' ? (
          <form onSubmit={applyCustom} className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="an-from" className="block text-xs text-obsidian-400 mb-1">From</label>
              <input id="an-from" type="date" max={to || today} value={from} onChange={(e) => setFrom(e.target.value)} className="input-glass !w-auto !py-2.5" />
            </div>
            <div>
              <label htmlFor="an-to" className="block text-xs text-obsidian-400 mb-1">To</label>
              <input id="an-to" type="date" min={from} max={today} value={to} onChange={(e) => setTo(e.target.value)} className="input-glass !w-auto !py-2.5" />
            </div>
            <button type="submit" className="btn-liquid-gold !py-2.5">Apply</button>
          </form>
        ) : <p className="text-sm text-obsidian-400">{data?.period?.label}</p>}
        <div className="flex flex-wrap gap-2" aria-label="Export sales report">
          <button type="button" onClick={() => download('xlsx')} disabled={!!exporting} className="btn-glass !py-2.5">{exporting === 'xlsx' ? 'Preparing…' : 'Excel'}</button>
          <button type="button" onClick={() => download('csv')} disabled={!!exporting} className="btn-glass !py-2.5">{exporting === 'csv' ? 'Preparing…' : 'CSV'}</button>
          <a href={`/report/sales?${new URLSearchParams(params).toString()}`} target="_blank" rel="noopener" className="btn-glass !py-2.5">PDF</a>
        </div>
      </div>
      {error && data && <p className="mb-6 text-sm text-ruby-400" role="alert">{error}</p>}

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {statCards.map((stat) => (
          <div key={stat.label} className="glass-card p-6">
            <div className="flex items-start justify-between mb-5">
              <div className="w-11 h-11 rounded-xl bg-gold-500/10 border border-gold-400/30 flex items-center justify-center">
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
            <p className="font-sans text-[28px] leading-none font-semibold text-obsidian-50 tabular-nums tracking-tight mb-2">
              {stat.value}
            </p>
            <p className="text-xs uppercase tracking-[0.24em] text-gold-400/80">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* Sales trend */}
      <ChartCard
        title="Revenue & Orders"
        subtitle="Daily breakdown for the selected period"
        icon={BarChart3}
        className="mb-6"
      >
        {revenueByDay.length === 0 ? (
          <p className="py-16 text-center text-obsidian-400 text-sm">
            No data for this period
          </p>
        ) : (
          <SalesChart data={revenueByDay} height={360} />
        )}
      </ChartCard>

      {/* Top products + categories */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <ChartCard
          title="Top Selling Products"
          subtitle="Best performers by revenue"
          icon={Package}
        >
          {topProducts.length === 0 ? (
            <p className="py-16 text-center text-obsidian-400 text-sm">
              No sales data yet
            </p>
          ) : (
            <TopProductsChart data={topProducts} />
          )}
        </ChartCard>

        <ChartCard
          title="Category Performance"
          subtitle="Revenue share across categories"
          icon={Layers}
        >
          {topCategories.length === 0 ? (
            <p className="py-16 text-center text-obsidian-400 text-sm">
              No category data yet
            </p>
          ) : (
            <CategoryPerformanceChart data={topCategories} />
          )}
        </ChartCard>
      </div>

      {/* Customer growth + status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Customer Growth"
          subtitle="New customers over time"
          icon={UserPlus}
        >
          {revenueByDay.length === 0 ? (
            <p className="py-16 text-center text-obsidian-400 text-sm">No data</p>
          ) : (
            <CustomerGrowthChart data={revenueByDay} />
          )}
        </ChartCard>

        <ChartCard
          title="Order Status"
          subtitle="Distribution across statuses"
          icon={ShoppingCart}
        >
          {orderStatusDistribution.length === 0 ? (
            <p className="py-16 text-center text-obsidian-400 text-sm">
              No orders yet
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <OrderStatusChart
                data={orderStatusDistribution}
                height={220}
              />
              <div className="space-y-2">
                {orderStatusDistribution.map((s) => (
                  <div key={s.status} className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{
                        backgroundColor: ct.status[s.status] || ct.muted,
                      }}
                    />
                    <span className="text-xs uppercase tracking-[0.2em] text-obsidian-400 truncate">
                      {ADMIN_ORDER_STATUS[s.status] || s.status}
                    </span>
                    <span className="ml-auto text-xs font-semibold text-obsidian-100 tabular-nums">
                      {s.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  );
};

export default AdminAnalytics;