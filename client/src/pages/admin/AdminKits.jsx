import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import {
  Plus, Edit, Trash2, Search, ChevronLeft, ChevronRight,
  Eye, EyeOff, Layers, Gem, Sparkles, ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';

const KIT_TYPE_LABELS = {
  HATH_PHOOL: 'Hath Phool',
  COUPLE_BANDS: 'Couple Bands',
  RING_BRACELET_SET: 'Ring + Bracelet',
  NECKLACE_EARRING_SET: 'Necklace + Earring',
  NECKLACE_SET: 'Necklace Set',
  BRIDAL_SET: 'Bridal Set',
  BANGLE_SET: 'Bangle Set',
  ANKLET_SET: 'Anklet Set',
  CUSTOM_BUNDLE: 'Custom Bundle',
};

const AdminKits = () => {
  const navigate = useNavigate();
  const [kits, setKits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [kitType, setKitType] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [meta, setMeta] = useState({});

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    loadKits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, kitType, status, page]);

  const loadKits = async () => {
    try {
      setLoading(true);
      const r = await adminService.getKits({
        page,
        limit,
        search: debouncedSearch || undefined,
        kitType: kitType || undefined,
        isActive: status || undefined,
      });
      if (r.success) {
        setKits(r.data || []);
        setMeta(r.meta || {});
      }
    } catch (e) {
      toast.error('Failed to load kits');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (
      !window.confirm(
        'Deactivate this kit? It will be hidden from the storefront.',
      )
    )
      return;
    try {
      const r = await adminService.deleteKit(id);
      if (r.success) {
        toast.success('Kit deactivated');
        loadKits();
      }
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  const handleToggleActive = async (kit) => {
    try {
      const r = await adminService.toggleKitActive(kit.id);
      if (r.success) {
        toast.success(kit.isActive ? 'Deactivated' : 'Activated');
        loadKits();
      }
    } catch (e) {
      toast.error('Failed to update');
    }
  };

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="eyebrow mb-3">Catalog</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Product{' '}
            <span className="text-gradient-gold italic font-normal">Kits</span>
          </h1>
          <p className="text-obsidian-400 mt-2 tabular-nums">
            {meta.total || 0} kit{meta.total === 1 ? '' : 's'} · Hath phool, sets
            & bundles
          </p>
        </div>
        <Link
          to="/admin/kits/new"
          className="btn-liquid-gold self-start md:self-auto"
        >
          <Plus size={16} />
          Create Kit
        </Link>
      </div>

      {/* Toolbar */}
      <div className="glass-panel p-5 mb-6">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-obsidian-500"
              size={16}
            />
            <input
              type="text"
              placeholder="Search kits by name..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="input-glass pl-11"
            />
          </div>

          <select
            value={kitType}
            onChange={(e) => {
              setKitType(e.target.value);
              setPage(1);
            }}
            className="input-glass !w-auto cursor-pointer text-sm"
          >
            <option value="" className="bg-obsidian-800">
              All Types
            </option>
            {Object.entries(KIT_TYPE_LABELS).map(([key, label]) => (
              <option key={key} value={key} className="bg-obsidian-800">
                {label}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="input-glass !w-auto cursor-pointer text-sm"
          >
            <option value="" className="bg-obsidian-800">
              All Status
            </option>
            <option value="true" className="bg-obsidian-800">
              Active
            </option>
            <option value="false" className="bg-obsidian-800">
              Inactive
            </option>
          </select>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center items-center py-20 glass-panel">
          <Loader size="lg" />
        </div>
      ) : kits.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center mx-auto mb-6 shadow-gold-glow">
            <Layers size={36} className="text-gold-400" strokeWidth={1.5} />
          </div>
          <h2 className="font-serif text-2xl text-obsidian-50 mb-3">
            No kits yet
          </h2>
          <p className="text-obsidian-400 mb-8">
            Create your first product kit — hath phool, couple bands, or a set.
          </p>
          <Link to="/admin/kits/new" className="btn-liquid-gold inline-flex">
            <Plus size={16} />
            Create Kit
          </Link>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead>
                <tr className="border-b border-obsidian-700/30">
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80">
                    Kit
                  </th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80">
                    Type
                  </th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80">
                    Components
                  </th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80">
                    Price
                  </th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80">
                    Status
                  </th>
                  <th className="text-right px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-obsidian-700/30">
                {kits.map((kit) => {
                  const displayPrice =
                    Number(kit.displayPrice) || Number(kit.basePrice) || 0;
                  const isCalculated = !!kit.hasCalculatedPrice;
                  const basePrice = Number(kit.basePrice) || 0;
                  const showBase =
                    isCalculated &&
                    basePrice > 0 &&
                    Math.abs(basePrice - displayPrice) > 1;

                  return (
                    <tr
                      key={kit.id}
                      className="hover:bg-obsidian-700/10 transition-colors"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-obsidian-700/20 border border-obsidian-700/40 overflow-hidden flex-shrink-0">
                            {kit.images?.[0]?.url ? (
                              <img
                                src={kit.images[0].url}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Gem size={16} className="text-obsidian-500" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-obsidian-100 text-sm truncate max-w-[240px]">
                              {kit.name}
                            </p>
                            <p className="text-[10px] font-mono text-obsidian-500 mt-0.5">
                              {kit.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="badge-gold text-[9px]">
                          {KIT_TYPE_LABELS[kit.kitType] || kit.kitType}
                        </span>
                        {kit.ringCount && (
                          <p className="text-[10px] text-obsidian-400 mt-1">
                            {kit.ringCount} ring{kit.ringCount > 1 ? 's' : ''}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm text-obsidian-200 tabular-nums">
                          {kit._count?.components || 0}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-serif text-base text-gradient-gold tabular-nums">
                            ₹{Math.round(displayPrice).toLocaleString('en-IN')}
                          </p>
                          {isCalculated && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-jade-500/10 border border-jade-500/30 text-[9px] font-semibold uppercase tracking-wider text-jade-400">
                              <Sparkles size={8} />
                              Live
                            </span>
                          )}
                        </div>
                        {showBase && (
                          <p className="text-[10px] text-obsidian-500 line-through tabular-nums mt-0.5">
                            Base: ₹{Math.round(basePrice).toLocaleString('en-IN')}
                          </p>
                        )}
                        {!isCalculated && (
                          <p className="text-[9px] text-obsidian-500 mt-0.5">
                            (base price — add weights for live pricing)
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <button
                          onClick={() => handleToggleActive(kit)}
                          className={
                            kit.isActive
                              ? 'badge-jade !cursor-pointer'
                              : 'badge-gold !cursor-pointer'
                          }
                        >
                          {kit.isActive ? <Eye size={10} /> : <EyeOff size={10} />}
                          {kit.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* 🆕 View Live */}
                          <a
                            href={`/kits/${kit.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 text-obsidian-400 hover:text-jade-400 hover:bg-jade-500/10 rounded-lg transition-colors"
                            title="View on site"
                          >
                            <ExternalLink size={15} />
                          </a>
                          <button
                            onClick={() => navigate(`/admin/kits/${kit.id}/edit`)}
                            className="p-2 text-obsidian-400 hover:text-gold-300 hover:bg-gold-400/10 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(kit.id)}
                            className="p-2 text-obsidian-400 hover:text-ruby-400 hover:bg-ruby-500/10 rounded-lg transition-colors"
                            title="Deactivate"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-4 border-t border-obsidian-700/30">
              <p className="text-xs text-obsidian-400 tabular-nums">
                Showing {(page - 1) * limit + 1}–
                {Math.min(page * limit, meta.total)} of {meta.total}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-lg border border-obsidian-700/40 hover:bg-obsidian-700/30 transition-colors disabled:opacity-30 text-obsidian-200"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="px-3 text-xs text-obsidian-400 tabular-nums">
                  {page} / {meta.totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  disabled={page === meta.totalPages}
                  className="p-2 rounded-lg border border-obsidian-700/40 hover:bg-obsidian-700/30 transition-colors disabled:opacity-30 text-obsidian-200"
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

export default AdminKits;