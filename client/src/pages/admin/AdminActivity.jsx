import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import {
  Activity, Search, User, Package, ShoppingCart, Tag,
  FolderOpen, Ticket, Star, Shield, Settings, RefreshCw
} from 'lucide-react';

const AdminActivity = () => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => { loadActivity(); }, [filter]);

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
      product: Package, order: ShoppingCart, customer: User,
      category: Tag, collection: FolderOpen, coupon: Ticket,
      review: Star, staff: Shield, settings: Settings
    };
    return map[type] || Activity;
  };

  const getColor = (type) => {
    const map = {
      product: 'text-gold-600 bg-gold-50',
      order: 'text-sage-600 bg-sage-100',
      customer: 'text-ink-800 bg-ivory-200',
      category: 'text-gold-600 bg-gold-50',
      collection: 'text-ink-800 bg-ivory-200',
      coupon: 'text-blush-500 bg-blush-100',
      review: 'text-gold-600 bg-gold-50',
      staff: 'text-blush-500 bg-blush-100',
      settings: 'text-taupe-500 bg-taupe-100'
    };
    return map[type] || 'text-taupe-500 bg-taupe-100';
  };

  const filtered = activities.filter((a) =>
    !search
    || a.action?.toLowerCase().includes(search.toLowerCase())
    || a.user?.name?.toLowerCase().includes(search.toLowerCase())
    || a.description?.toLowerCase().includes(search.toLowerCase())
  );

  const tabs = [
    { key: 'all', label: 'All' },
    { key: 'product', label: 'Products' },
    { key: 'order', label: 'Orders' },
    { key: 'customer', label: 'Customers' },
    { key: 'coupon', label: 'Coupons' }
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
            System
          </p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900">
            Activity Log
          </h1>
          <p className="text-taupe-500 mt-2">
            Audit trail of admin actions across the store
          </p>
        </div>
        <button
          onClick={loadActivity}
          className="group inline-flex items-center gap-2 self-start md:self-auto px-5 py-3 border border-taupe-200 hover:bg-white transition-colors text-xs uppercase tracking-[0.15em] font-semibold"
        >
          <RefreshCw size={14} className="group-hover:rotate-180 transition-transform duration-500" />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-1 mb-6 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-5 py-2.5 text-[11px] uppercase tracking-[0.15em] font-semibold whitespace-nowrap transition-colors ${
              filter === tab.key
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
            placeholder="Search activity..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-ivory-100 border border-taupe-200 text-sm
                       focus:outline-none focus:border-gold-500 transition-colors"
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center items-center py-20 bg-white">
          <Loader size="lg" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white p-16 text-center">
          <Activity size={48} className="text-taupe-300 mx-auto mb-6" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl text-ink-900 mb-3">No activity recorded</h2>
          <p className="text-taupe-500 max-w-md mx-auto leading-relaxed">
            Admin actions will be logged here as they happen. Add the ActivityLog
            model to your Prisma schema to enable full tracking.
          </p>
        </div>
      ) : (
        <div className="bg-white overflow-hidden">
          <div className="divide-y divide-taupe-100">
            {filtered.map((activity) => {
              const Icon = getIcon(activity.type);
              const colorClass = getColor(activity.type);
              return (
                <div key={activity.id} className="p-6 flex items-start gap-5 hover:bg-ivory-100/50 transition-colors">
                  <div className={`w-11 h-11 flex items-center justify-center flex-shrink-0 ${colorClass}`}>
                    <Icon size={16} strokeWidth={1.75} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-ink-900 leading-relaxed">
                      <span className="font-medium">{activity.user?.name || 'System'}</span>
                      {' '}
                      <span className="text-taupe-600">{activity.action || 'performed an action'}</span>
                      {activity.target && (
                        <span className="font-medium text-gold-600"> {activity.target}</span>
                      )}
                    </p>
                    {activity.description && (
                      <p className="text-xs text-taupe-500 mt-1.5 leading-relaxed">
                        {activity.description}
                      </p>
                    )}
                    <p className="text-[10px] uppercase tracking-[0.15em] text-taupe-400 mt-2">
                      {new Date(activity.createdAt).toLocaleString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric',
                        hour: '2-digit', minute: '2-digit'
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