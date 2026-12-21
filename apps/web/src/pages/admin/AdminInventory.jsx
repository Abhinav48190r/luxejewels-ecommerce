import { useState, useEffect } from 'react';
import { MADE_TO_ORDER_STOCK } from '@luxe/shared/catalogue';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import {
  Search, Boxes, AlertTriangle, TrendingDown, CheckCircle,
  Minus, Plus, Save, RefreshCw, ChevronLeft, ChevronRight, Download, Upload,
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
  // CSV import: preview first, then apply
  const [importFile, setImportFile] = useState(null); // { name, csv }
  const [preview, setPreview] = useState(null);
  const [importing, setImporting] = useState(false);

  const exportStock = async (format) => {
    try {
      const blob = await adminService.exportStock(format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `stock-${new Date().toISOString().slice(0, 10)}.${format}`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch { toast.error('Could not export the stock sheet'); }
  };

  const pickImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 1024 * 1024) { toast.error('The file is too big (1 MB max)'); return; }
    const csv = await file.text();
    setImportFile({ name: file.name, csv });
    setImporting(true);
    try {
      const r = await adminService.importStock(csv, false);
      setPreview(r.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not read the file');
      setImportFile(null);
    } finally { setImporting(false); }
  };

  const applyImport = async () => {
    setImporting(true);
    try {
      const r = await adminService.importStock(importFile.csv, true);
      toast.success(r.message);
      setPreview(null); setImportFile(null);
      loadInventory();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed');
    } finally { setImporting(false); }
  };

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
    setNewStock(item.stockQuantity >= MADE_TO_ORDER_STOCK ? '' : item.stockQuantity);
    setThreshold(item.lowStockThreshold || 10);
    setShowModal(true);
  };

  const handleUpdateStock = async () => {
    const whole = (v) => /^\d{1,6}$/.test(String(v).trim());
    const onlyMade = selectedItem.stockQuantity >= MADE_TO_ORDER_STOCK;
    if (!(onlyMade && String(newStock).trim() === '') && !whole(newStock)) return toast.error('Stock must be a whole number (0 or more)');
    if (!whole(threshold)) return toast.error('Low-stock alert must be a whole number');
    setSaving(true);
    try {
      const response = await adminService.updateInventory(selectedItem.id, {
        ...(String(newStock).trim() === '' ? {} : { stockQuantity: parseInt(newStock) }),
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
      <div className="mb-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
        <div>
          <p className="eyebrow mb-3">Catalog</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Inventory
          </h1>
          <p className="text-obsidian-400 mt-2">
            Track and manage stock across all product variants. “Low stock” follows each item's own alert level.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => exportStock('csv')} className="btn-glass !py-2.5"><Download size={14} /> CSV</button>
          <button type="button" onClick={() => exportStock('xlsx')} className="btn-glass !py-2.5"><Download size={14} /> Excel</button>
          <label className={`btn-liquid-gold !py-2.5 cursor-pointer ${importing ? 'opacity-60 pointer-events-none' : ''}`}>
            <Upload size={14} /> {importing && !preview ? 'Reading…' : 'Import CSV'}
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={pickImport} />
          </label>
        </div>
      </div>

      <Modal isOpen={!!preview} onClose={() => { if (!importing) { setPreview(null); setImportFile(null); } }} title="Check the stock import" size="lg">
        {preview && (
          <div className="space-y-5">
            <p className="text-sm text-obsidian-300">
              <b className="text-obsidian-50">{importFile?.name}</b> · {preview.rows} row(s): <b className="text-obsidian-50">{preview.changes.length}</b> change(s), {preview.unchanged} already up to date{preview.errors.length ? <>, <b className="text-ruby-400">{preview.errors.length} problem(s)</b></> : null}.
            </p>
            {preview.errors.length > 0 && (
              <div className="p-4 rounded-lg border border-ruby-500/30 bg-ruby-500/10 max-h-40 overflow-y-auto" role="alert">
                <p className="text-sm font-semibold text-ruby-400 mb-2">Fix these lines and choose the file again:</p>
                <ul className="text-sm text-ruby-400 space-y-1">{preview.errors.map((e) => <li key={e.line}>Line {e.line}{e.sku ? ` (${e.sku})` : ''}: {e.message}</li>)}</ul>
              </div>
            )}
            {preview.changes.length > 0 && (
              <div className="max-h-72 overflow-auto border border-[var(--color-border)] rounded-lg">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs uppercase tracking-[0.08em] text-obsidian-400 border-b border-[var(--color-border)]"><th className="p-3">SKU</th><th className="p-3">Piece</th><th className="p-3 text-right">Stock</th><th className="p-3 text-right">Alert at</th></tr></thead>
                  <tbody>{preview.changes.map((c) => (
                    <tr key={c.id} className="border-b border-[var(--color-border)]">
                      <td className="p-3 font-mono text-xs">{c.sku}</td><td className="p-3">{c.product}</td>
                      <td className="p-3 text-right tabular-nums">{c.from.stock} → <b>{c.to.stock}</b></td>
                      <td className="p-3 text-right tabular-nums">{c.from.lowStockThreshold} → <b>{c.to.lowStockThreshold}</b></td>
                    </tr>))}</tbody>
                </table>
              </div>
            )}
            <p className="text-xs text-obsidian-400">The file needs a <code>sku</code> column and a <code>stock</code> and/or <code>lowStockThreshold</code> column — the Export file works as a template.</p>
            <div className="flex gap-3">
              <button type="button" onClick={applyImport} disabled={importing || preview.errors.length > 0 || preview.changes.length === 0} className="btn-liquid-gold">
                {importing ? 'Applying…' : `Apply ${preview.changes.length} change(s)`}
              </button>
              <button type="button" onClick={() => { setPreview(null); setImportFile(null); }} disabled={importing} className="btn-glass">Cancel</button>
            </div>
          </div>
        )}
      </Modal>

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
              <span className="text-xs uppercase tracking-[0.24em] text-gold-400/80">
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
            className={`px-5 py-2.5 text-xs uppercase tracking-[0.24em] font-semibold whitespace-nowrap rounded-full border transition-all duration-300 ${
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
            <div className="relative w-20 h-20 rounded-full bg-gold-500/10 border border-gold-400/25 flex items-center justify-center shadow-gold-glow">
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
                  <th className="text-left px-5 py-4 text-xs font-semibold uppercase tracking-[0.24em] text-gold-400/80">Product</th>
                  <th className="text-left px-5 py-4 text-xs font-semibold uppercase tracking-[0.24em] text-gold-400/80">SKU</th>
                  <th className="text-left px-5 py-4 text-xs font-semibold uppercase tracking-[0.24em] text-gold-400/80">Stock</th>
                  <th className="text-left px-5 py-4 text-xs font-semibold uppercase tracking-[0.24em] text-gold-400/80">Reserved</th>
                  <th className="text-left px-5 py-4 text-xs font-semibold uppercase tracking-[0.24em] text-gold-400/80">Sold</th>
                  <th className="text-left px-5 py-4 text-xs font-semibold uppercase tracking-[0.24em] text-gold-400/80">Status</th>
                  <th className="text-right px-5 py-4 text-xs font-semibold uppercase tracking-[0.24em] text-gold-400/80">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {inventory.map((item) => {
                  const t = item.lowStockThreshold || 10;
                  const isLow = item.stockQuantity > 0 && item.stockQuantity <= t;
                  const onlyMade = item.stockQuantity >= MADE_TO_ORDER_STOCK; // no ready pieces to count
                  const isOut = item.stockQuantity === 0 && !item.variant?.madeToOrder;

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
                        {onlyMade ? <span className="text-sm text-obsidian-300">Made to order</span> : <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleQuickAdjust(item, -1)}
                            disabled={item.stockQuantity === 0}
                            aria-label={`One less in stock for ${item.variant?.sku || item.product?.name}`}
                            className="w-10 h-10 rounded-lg border border-white/10 flex items-center justify-center hover:bg-white/5 text-obsidian-300 transition-colors disabled:opacity-30"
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
                            className="w-10 h-10 rounded-lg border border-white/10 flex items-center justify-center hover:bg-white/5 text-obsidian-300 transition-colors"
                          >
                            <Plus size={11} />
                          </button>
                        </div>}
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
                          {onlyMade || (item.stockQuantity === 0 && !isOut) ? 'Made to order' : isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => openUpdateModal(item)}
                          className="text-xs uppercase tracking-[0.2em] font-semibold text-gold-400 hover:text-gold-300 transition-colors"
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
              <label className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                New Stock Quantity
              </label>
              <input
                type="number"
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                min="0"
                className="input-glass !text-2xl font-sans tabular-nums"
              />
              {selectedItem.stockQuantity >= MADE_TO_ORDER_STOCK && (
                <p className="text-xs text-obsidian-400 mt-2">This piece is made to order. Leave it empty to keep it so. If you type a number, only that many can be sold. To sell ready pieces and still make more, choose &ldquo;Both&rdquo; in the product form.</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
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