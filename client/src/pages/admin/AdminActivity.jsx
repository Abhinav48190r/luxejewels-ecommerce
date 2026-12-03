import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import {
  Activity, Search, User, Package, ShoppingCart, Tag,
  FolderOpen, Ticket, Star, Shield, Settings, RefreshCw,
} from 'lucide-react';

const AdminActivity = () => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadActivity();
  }, [filter]);

  const loadActivity = async () => {
    try {
      setLoading(true);
      const response = await adminService.getActivityLog({ filter });
      if (response.success) setActivities(response.data);
    } catch {
      setActivities([]);
    } finally {
      setLoading(false);
    }
  };

  const getIcon = (type) => {
    const map = {
      product: Package,
      order: ShoppingCart,
      customer: User,
      category: Tag,
      collection: FolderOpen,
      coupon: Ticket,
      review: Star,
      staff: Shield,
      settings: Settings,
    };
    return map[type] || Activity;
  };

  // Dark luxury accent per activity type
  const getAccent = (type) => {
    const map = {
      product: { icon: 'text-gold-400', bg: 'from-gold-500/20 to-gold-700/10', border: 'border-gold-400/30' },
      order: { icon: 'text-jade-400', bg: 'from-jade-500/20 to-jade-700/10', border: 'border-jade-400/30' },
      customer: { icon: 'text-obsidian-100', bg: 'from-white/10 to-white/5', border: 'border-white/15' },
      category: { icon: 'text-gold-400', bg: 'from-gold-500/20 to-gold-700/10', border: 'border-gold-400/30' },
      collection: { icon: 'text-obsidian-100', bg: 'from-white/10 to-white/5', border: 'border-white/15' },
      coupon: { icon: 'text-ruby-400', bg: 'from-ruby-500/20 to-ruby-700/10', border: 'border-ruby-400/30' },
      review: { icon: 'text-gold-400', bg: 'from-gold-500/20 to-gold-700/10', border: 'border-gold-400/30' },
      staff: { icon: 'text-ruby-400', bg: 'from-ruby-500/20 to-ruby-700/10', border: 'border-ruby-400/30' },
      settings: { icon: 'text-obsidian-300', bg: 'from-white/8 to-white/3', border: 'border-white/12' },
    };
    return map[type] || { icon: 'text-obsidian-300', bg: 'from-white/8 to-white/3', border: 'border-white/12' };
  };

  const filtered = activities.filter(
    (a) =>
      !search ||
      a.action?.toLowerCase().includes(search.toLowerCase()) ||
      a.user?.name?.toLowerCase().includes(search.toLowerCase()) ||
      a.description?.toLowerCase().includes(search.toLowerCase())
  );

  const tabs = [
    { key: 'all', label: 'All' },
    { key: 'product', label: 'Products' },
    { key: 'order', label: 'Orders' },
    { key: 'customer', label: 'Customers' },
    { key: 'coupon', label: 'Coupons' },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="eyebrow mb-3">System</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Activity <span className="text-gradient-gold italic font-normal">Log</span>
          </h1>
          <p className="text-obsidian-400 mt-2">
            Audit trail of admin actions across the store
          </p>
        </div>
        <button onClick={loadActivity} className="group btn-glass self-start md:self-auto">
          <RefreshCw
            size={14}
            className="group-hover:rotate-180 transition-transform duration-500"
          />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-5 py-2.5 text-[10px] uppercase tracking-[0.24em] font-semibold whitespace-nowrap rounded-full border transition-all duration-300 ${
              filter === tab.key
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
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 text-obsidian-500"
            size={16}
          />
          <input
            type="text"
            placeholder="Search activity..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-glass pl-11"
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center items-center py-20 glass-panel">
          <Loader size="lg" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <div className="relative mb-6 inline-block">
            <div className="absolute inset-0 rounded-full bg-gold-400/20 blur-2xl" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/15 to-gold-700/5 border border-gold-400/25 flex items-center justify-center shadow-gold-glow">
              <Activity size={32} className="text-gold-400" strokeWidth={1.5} />
            </div>
          </div>
          <h2 className="font-serif text-2xl text-obsidian-50 mb-3">No activity recorded</h2>
          <p className="text-obsidian-400 max-w-md mx-auto leading-relaxed">
            Admin actions will be logged here as they happen. Add the ActivityLog
            model to your Prisma schema to enable full tracking.
          </p>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden">
          <div className="divide-y divide-white/5">
            {filtered.map((activity) => {
              const Icon = getIcon(activity.type);
              const accent = getAccent(activity.type);
              return (
                <div
                  key={activity.id}
                  className="p-6 flex items-start gap-5 hover:bg-white/[0.02] transition-colors"
                >
                  <div
                    className={`w-11 h-11 rounded-xl bg-gradient-to-br ${accent.bg} border ${accent.border} flex items-center justify-center flex-shrink-0`}
                  >
                    <Icon size={16} className={accent.icon} strokeWidth={1.75} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-obsidian-100 leading-relaxed">
                      <span className="font-medium text-obsidian-50">
                        {activity.user?.name || 'System'}
                      </span>{' '}
                      <span className="text-obsidian-300">
                        {activity.action || 'performed an action'}
                      </span>
                      {activity.target && (
                        <span className="font-medium text-gold-300">
                          {' '}
                          {activity.target}
                        </span>
                      )}
                    </p>
                    {activity.description && (
                      <p className="text-xs text-obsidian-400 mt-1.5 leading-relaxed">
                        {activity.description}
                      </p>
                    )}
                    <p className="text-[10px] uppercase tracking-[0.2em] text-obsidian-500 mt-2">
                      {new Date(activity.createdAt).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminActivity;