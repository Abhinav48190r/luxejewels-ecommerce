import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import {
  Search, Users, CheckCircle, XCircle, ShoppingCart, MapPin,
  Mail, Phone, ChevronLeft, ChevronRight
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({});

  useEffect(() => { loadCustomers(); }, [filter, page]);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const response = await adminService.getCustomers({
        search: search || undefined,
        page,
        limit: 15
      });
      if (response.success) {
        setCustomers(response.data);
        setMeta(response.meta || {});
      }
    } catch (error) {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadCustomers();
  };

  const handleToggleActive = async (customer) => {
    const newStatus = !customer.isActive;
    if (!window.confirm(`${newStatus ? 'Activate' : 'Deactivate'} ${customer.email}?`)) return;
    try {
      const response = await adminService.updateUserStatus(customer.id, { isActive: newStatus });
      if (response.success) {
        toast.success(newStatus ? 'Customer activated' : 'Customer deactivated');
        loadCustomers();
      }
    } catch (error) {
      toast.error('Failed to update');
    }
  };

  const filtered = customers.filter((c) => {
    if (filter === 'all') return true;
    if (filter === 'active') return c.isActive;
    if (filter === 'inactive') return !c.isActive;
    if (filter === 'buyers') return (c._count?.orders || 0) > 0;
    return true;
  });

  const stats = {
    total: meta.total || customers.length,
    active: customers.filter((c) => c.isActive).length,
    inactive: customers.filter((c) => !c.isActive).length,
    withOrders: customers.filter((c) => (c._count?.orders || 0) > 0).length
  };

  const filterTabs = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'inactive', label: 'Inactive' },
    { key: 'buyers', label: 'Buyers' }
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="mb-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
          Customers
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900">
          Clients
        </h1>
        <p className="text-taupe-500 mt-2">
          Manage your customer base and their accounts
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total', value: stats.total, color: 'text-ink-900' },
          { label: 'Active', value: stats.active, color: 'text-sage-600' },
          { label: 'Inactive', value: stats.inactive, color: 'text-blush-500' },
          { label: 'With Orders', value: stats.withOrders, color: 'text-gold-600' }
        ].map((s) => (
          <div key={s.label} className="bg-white p-5">
            <p className={`font-serif text-3xl ${s.color}`}>{s.value}</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500 mt-1">
              {s.label}
            </p>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 mb-6 overflow-x-auto no-scrollbar pb-1">
        {filterTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => { setFilter(tab.key); setPage(1); }}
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
        <form onSubmit={handleSearch} className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-taupe-400" size={16} />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-ivory-100 border border-taupe-200 text-sm
                       focus:outline-none focus:border-gold-500 transition-colors"
          />
        </form>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center items-center py-20 bg-white">
          <Loader size="lg" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white p-16 text-center">
          <Users size={48} className="text-taupe-300 mx-auto mb-6" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl text-ink-900 mb-3">No customers found</h2>
          <p className="text-taupe-500">Try adjusting your search.</p>
        </div>
      ) : (
        <div className="bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead>
                <tr className="border-b border-taupe-100">
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Customer</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Contact</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Activity</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Joined</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Status</th>
                  <th className="text-right px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-taupe-100">
                {filtered.map((customer) => (
                  <tr key={customer.id} className="hover:bg-ivory-100/50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gold-500 flex items-center justify-center flex-shrink-0">
                          <span className="font-serif text-white">
                            {customer.name?.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink-900 truncate">{customer.name}</p>
                          <p className="text-xs text-taupe-500 truncate">{customer.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-taupe-600">
                      {customer.phone || '—'}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-4 text-xs">
                        <span className="flex items-center gap-1.5 text-taupe-600">
                          <ShoppingCart size={12} />
                          {customer._count?.orders || 0}
                        </span>
                        <span className="flex items-center gap-1.5 text-taupe-600">
                          <MapPin size={12} />
                          {customer._count?.addresses || 0}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-taupe-500">
                      {new Date(customer.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] font-semibold ${
                        customer.isActive ? 'text-sage-600' : 'text-blush-500'
                      }`}>
                        {customer.isActive ? <CheckCircle size={11} /> : <XCircle size={11} />}
                        {customer.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => handleToggleActive(customer)}
                        className={`px-4 py-2 text-[10px] uppercase tracking-[0.15em] font-semibold transition-colors ${
                          customer.isActive
                            ? 'bg-blush-100 text-blush-500 hover:bg-blush-500 hover:text-white'
                            : 'bg-sage-100 text-sage-600 hover:bg-sage-500 hover:text-white'
                        }`}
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
            <div className="flex items-center justify-between px-5 py-4 border-t border-taupe-100">
              <p className="text-xs text-taupe-500">Page {page} of {meta.totalPages}</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 border border-taupe-200 hover:bg-ivory-100 disabled:opacity-30"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  disabled={page === meta.totalPages}
                  className="p-2 border border-taupe-200 hover:bg-ivory-100 disabled:opacity-30"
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