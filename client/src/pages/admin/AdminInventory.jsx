import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import {
  Search, Boxes, AlertTriangle, TrendingDown, CheckCircle,
  Minus, Plus, Save, RefreshCw, ChevronLeft, ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminInventory = () => {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [newStock, setNewStock] = useState('');
  const [threshold, setThreshold] = useState('');

  const [query, setQuery] = useState('');
  useEffect(() => {
    const t = setTimeout(() => { if (search.trim() !== query) { setQuery(search.trim()); setPage(1); } }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => {
    loadInventory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filter, query]);

  const loadInventory = async () => {
    try {
      setLoading(true);
      const response = await adminService.getInventory({
        page,
        limit: 15,
        search: query || undefined,
        filter: filter !== 'all' ? filter : undefined,
      });
      if (response.success) {
        setInventory(response.data);
        setMeta(response.meta || {});
      }
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim() !== query) { setQuery(search.trim()); setPage(1); }
  };

  const openUpdateModal = (item) => {
    setSelectedItem(item);
    setNewStock(item.stockQuantity);
    setThreshold(item.lowStockThreshold || 10);
    setShowModal(true);
  };

  const handleUpdateStock = async () => {
    const whole = (v) => /^\d{1,6}$/.test(String(v).trim());
    if (!whole(newStock)) return toast.error('Stock must be a whole number (0 or more)');
    if (!whole(threshold)) return toast.error('Low-stock alert must be a whole number');
    setSaving(true);
    try {
      const response = await adminService.updateInventory(selectedItem.id, {
        stockQuantity: parseInt(newStock),
        lowStockThreshold: parseInt(threshold),
      });
      if (response.success) {
        toast.success('Stock updated');
        setShowModal(false);
        loadInventory();
      }
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAdjust = async (item, delta) => {
    const newQty = Math.max(0, item.stockQuantity + delta);
    try {
      const response = await adminService.updateInventory(item.id, {
        stockQuantity: newQty,
      });
      if (response.success) {
        setInventory((prev) =>
          prev.map((i) => (i.id === item.id ? { ...i, stockQuantity: newQty } : i))
        );
      }
    } catch {
      toast.error('Failed to adjust');
    }
  };

  // counts across ALL stock (from the server), not just this page
  const st = meta.stats || {};
  const stats = { total: st.all ?? meta.total ?? 0, healthy: st.healthy ?? 0, low: st.low ?? 0, out: st.out ?? 0 };

  const filterTabs = [
    { key: 'all', label: 'All' },
    { key: 'healthy', label: 'In Stock' },
    { key: 'low', label: 'Low Stock' },
    { key: 'out', label: 'Out of Stock' },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="mb-10">
        <p className="eyebrow mb-3">Catalog</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
          Inven<span className="text-gradient-gold italic font-normal">tory</span>
        </h1>
        <p className="text-obsidian-400 mt-2">
          Track and manage stock across all product variants
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total SKUs', value: stats.total, icon: Boxes, color: 'text-obsidian-50' },
          { label: 'Healthy', value: stats.healthy, icon: CheckCircle, color: 'text-jade-400' },
          { label: 'Low Stock', value: stats.low, icon: AlertTriangle, color: 'text-gold-400' },
          { label: 'Out of Stock', value: stats.out, icon: TrendingDown, color: 'text-ruby-400' },
        ].map((s) => (
          <div key={s.label} className="glass-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <s.icon size={14} className={s.color} strokeWidth={1.75} />
              <span className="text-[10px] uppercase tracking-[0.24em] text-gold-400/80">
                {s.label}
              </span>
            </div>
            <p className={`font-serif text-3xl ${s.color} tabular-nums`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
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
        <form onSubmit={handleSearch} className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-obsidian-500" size={16} />
            <input
              type="text"
              placeholder="Search by SKU or product name..."
              aria-label="Search by SKU or product name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-glass pl-11"
            />
          </div>
          <button type="submit" className="btn-liquid-gold !px-6 !py-3 !text-xs">
            Search
          </button>
          <button
            type="button"
            onClick={loadInventory}
            className="p-3 rounded-xl border border-white/10 hover:bg-white/5 transition-colors text-obsidian-300"
            title="Refresh"
            aria-label="Refresh stock list"
          >
            <RefreshCw size={16} />
          </button>
        </form>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center items-center py-20 glass-panel">
          <Loader size="lg" />
        </div>
      ) : inventory.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <div className="relative mb-6 inline-block">
            <div className="absolute inset-0 rounded-full bg-gold-400/20 blur-2xl" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/15 to-gold-700/5 border border-gold-400/25 flex items-center justify-center shadow-gold-glow">
              <Boxes size={32} className="text-gold-400" strokeWidth={1.5} />
            </div>
          </div>
          <h2 className="font-serif text-2xl text-obsidian-50 mb-3">No inventory found</h2>
          <p className="text-obsidian-400">Adjust your filters or search query.</p>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Product</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">SKU</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Stock</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Reserved</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Sold</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Status</th>
                  <th className="text-right px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {inventory.map((item) => {
                  const t = item.lowStockThreshold || 10;
                  const isLow = item.stockQuantity > 0 && item.stockQuantity <= t;
                  const isOut = item.stockQuantity === 0;

                  return (
                    <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-obsidian-100">
                          {item.product?.name || 'Unknown'}
                        </p>
                        <p className="text-xs text-obsidian-400 mt-0.5">
                          {[item.variant?.metalPurity && `${item.variant.metalPurity} ${item.variant.metalType || ''}`.trim(), item.variant?.metalColor, item.variant?.size && `Size ${item.variant.size}`].filter(Boolean).join(' · ') || 'Standard'}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <code className="text-xs font-mono text-obsidian-400">
                          {item.variant?.sku || '—'}
                        </code>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleQuickAdjust(item, -1)}
                            disabled={item.stockQuantity === 0}
                            aria-label={`One less in stock for ${item.variant?.sku || item.product?.name}`}
                            className="w-7 h-7 rounded-lg border border-white/10 flex items-center justify-center hover:bg-white/5 text-obsidian-300 transition-colors disabled:opacity-30"
                          >
                            <Minus size={11} />
                          </button>
                          <span
                            className={`font-sans text-base font-semibold min-w-[40px] text-center tabular-nums ${
                              isOut
                                ? 'text-ruby-400'
                                : isLow
                                ? 'text-gold-400'
                                : 'text-obsidian-50'
                            }`}
                          >
                            {item.stockQuantity}
                          </span>
                          <button
                            onClick={() => handleQuickAdjust(item, 1)}
                            aria-label={`One more in stock for ${item.variant?.sku || item.product?.name}`}
                            className="w-7 h-7 rounded-lg border border-white/10 flex items-center justify-center hover:bg-white/5 text-obsidian-300 transition-colors"
                          >
                            <Plus size={11} />
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-obsidian-400 tabular-nums">
                        {item.reservedQuantity || 0}
                      </td>
                      <td className="px-5 py-4 text-sm text-obsidian-400 tabular-nums">
                        {item.soldQuantity || 0}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={
                            isOut ? 'badge-ruby' : isLow ? 'badge-gold' : 'badge-jade'
                          }
                        >
                          {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => openUpdateModal(item)}
                          className="text-[10px] uppercase tracking-[0.2em] font-semibold text-gold-400 hover:text-gold-300 transition-colors"
                        >
                          Update
                        </button>
                      </td>
                    </tr>
                  );
                })}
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

      {/* Update Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Update Stock"
      >
        {selectedItem && (
          <div className="space-y-6">
            <div className="glass-card p-5">
              <p className="text-sm font-medium text-obsidian-50">
                {selectedItem.product?.name}
              </p>
              <p className="text-xs font-mono text-obsidian-400 mt-1">
                SKU: {selectedItem.variant?.sku}
              </p>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                New Stock Quantity
              </label>
              <input
                type="number"
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                min="0"
                className="input-glass !text-2xl font-sans tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Low Stock Alert Threshold
              </label>
              <input
                type="number"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                min="0"
                className="input-glass tabular-nums"
              />
              <p className="text-xs text-obsidian-500 mt-2">
                Alert when stock drops to or below this number
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t border-white/5">
              <button onClick={() => setShowModal(false)} className="btn-glass">
                Cancel
              </button>
              <button
                onClick={handleUpdateStock}
                disabled={saving}
                className="btn-liquid-gold"
              >
                <Save size={14} />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminInventory;