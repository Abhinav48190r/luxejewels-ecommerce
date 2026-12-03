import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import {
  Search, Users, CheckCircle, XCircle, ShoppingCart, MapPin,
  ChevronLeft, ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({});

  useEffect(() => {
    loadCustomers();
  }, [filter, page]);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const response = await adminService.getCustomers({
        search: search.trim() || undefined,
        filter: filter !== 'all' ? filter : undefined,
        page,
        limit: 15,
      });
      if (response.success) {
        setCustomers(response.data);
        setMeta(response.meta || {});
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    // page 1 → load now; otherwise moving to page 1 triggers the load (no double request)
    if (page === 1) loadCustomers(); else setPage(1);
  };

  const handleToggleActive = async (customer) => {
    const newStatus = !customer.isActive;
    if (
      !window.confirm(
        `${newStatus ? 'Activate' : 'Deactivate'} ${customer.email}?`
      )
    )
      return;
    try {
      const response = await adminService.updateUserStatus(customer.id, {
        isActive: newStatus,
      });
      if (response.success) {
        toast.success(newStatus ? 'Customer activated' : 'Customer deactivated');
        loadCustomers();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update');
    }
  };

  const filtered = customers; // filtering happens on the server
  const st = meta.stats || {};
  const stats = { total: st.all ?? meta.total ?? 0, active: st.active ?? 0, inactive: st.inactive ?? 0, withOrders: st.buyers ?? 0 };

  const filterTabs = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'inactive', label: 'Inactive' },
    { key: 'buyers', label: 'Buyers' },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="mb-10">
        <p className="eyebrow mb-3">Customers</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
          Cli<span className="text-gradient-gold italic font-normal">ents</span>
        </h1>
        <p className="text-obsidian-400 mt-2">
          Manage your customer base and their accounts
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total', value: stats.total, color: 'text-obsidian-50' },
          { label: 'Active', value: stats.active, color: 'text-jade-400' },
          { label: 'Inactive', value: stats.inactive, color: 'text-ruby-400' },
          { label: 'With Orders', value: stats.withOrders, color: 'text-gold-400' },
        ].map((s) => (
          <div key={s.label} className="glass-card p-5">
            <p className={`font-serif text-3xl ${s.color} tabular-nums`}>{s.value}</p>
            <p className="text-[10px] uppercase tracking-[0.24em] text-gold-400/80 mt-1">
              {s.label}
            </p>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar pb-1">
        {filterTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setFilter(tab.key);
              setPage(1);
            }}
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
        <form onSubmit={handleSearch} className="relative">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 text-obsidian-500"
            size={16}
          />
          <input
            type="text"
            placeholder="Search by name or email..."
              aria-label="Search by name or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-glass pl-11"
          />
        </form>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center items-center py-20 glass-panel">
          <Loader size="lg" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <div className="relative mb-6 inline-block">
            <div className="absolute inset-0 rounded-full bg-gold-400/20 blur-2xl" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/15 to-gold-700/5 border border-gold-400/25 flex items-center justify-center shadow-gold-glow">
              <Users size={32} className="text-gold-400" strokeWidth={1.5} />
            </div>
          </div>
          <h2 className="font-serif text-2xl text-obsidian-50 mb-3">No customers found</h2>
          <p className="text-obsidian-400">Try adjusting your search.</p>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Customer</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Contact</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Activity</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Joined</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Status</th>
                  <th className="text-right px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((customer) => (
                  <tr
                    key={customer.id}
                    className="hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gold-300 to-gold-600 flex items-center justify-center flex-shrink-0 shadow-gold-glow">
                          <span className="font-serif text-[#1A1410] font-bold">
                            {customer.name?.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-obsidian-100 truncate">
                            {customer.name}
                          </p>
                          <p className="text-xs text-obsidian-500 truncate">
                            {customer.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-obsidian-300">
                      {customer.phone || '—'}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-4 text-xs">
                        <span className="flex items-center gap-1.5 text-obsidian-300 tabular-nums">
                          <ShoppingCart size={12} className="text-gold-400/60" />
                          {customer._count?.orders || 0}
                        </span>
                        <span className="flex items-center gap-1.5 text-obsidian-300 tabular-nums">
                          <MapPin size={12} className="text-gold-400/60" />
                          {customer._count?.addresses || 0}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-obsidian-400 tabular-nums">
                      {new Date(customer.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={customer.isActive ? 'badge-jade' : 'badge-ruby'}
                      >
                        {customer.isActive ? (
                          <CheckCircle size={11} />
                        ) : (
                          <XCircle size={11} />
                        )}
                        {customer.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => handleToggleActive(customer)}
                        className={
                          customer.isActive
                            ? 'px-4 py-2 text-[10px] uppercase tracking-[0.2em] font-semibold rounded-full border border-ruby-400/30 text-ruby-400 hover:bg-ruby-500/10 hover:border-ruby-400/60 transition-all'
                            : 'px-4 py-2 text-[10px] uppercase tracking-[0.2em] font-semibold rounded-full border border-jade-400/30 text-jade-400 hover:bg-jade-500/10 hover:border-jade-400/60 transition-all'
                        }
                      >
                        {customer.isActive ? 'Deactivate' : 'Activate'}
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
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-lg border border-white/10 hover:bg-white/5 text-obsidian-200 transition-colors disabled:opacity-30"
                
                  aria-label="Previous page"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  disabled={page === meta.totalPages}
                  className="p-2 rounded-lg border border-white/10 hover:bg-white/5 text-obsidian-200 transition-colors disabled:opacity-30"
                
                  aria-label="Next page"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminCustomers;