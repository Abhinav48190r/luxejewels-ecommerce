import { useState, useEffect } from 'react';
import { inr } from '../../../utils/format';
import { Link, useParams, useNavigate } from 'react-router-dom';
import Breadcrumb from '../../../components/common/Breadcrumb';
import Loader from '../../../components/common/Loader';
import { masterService } from '../../../services/masterService';
import { getMasterConfig } from '../../../config/masterConfigs';
import {
  Plus, Edit, Trash2, Search, ArrowLeft, Eye, EyeOff, AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';

const MasterListPage = () => {
  const { masterKey } = useParams();
  const navigate = useNavigate();
  const config = getMasterConfig(masterKey);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState(''); // search sent to the server, a moment after typing stops
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);
  const [filterActive, setFilterActive] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    if (!config) {
      toast.error('Unknown master');
      navigate('/admin/master');
      return;
    }
    loadItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [masterKey, query, filterActive]);

  const loadItems = async () => {
    try {
      setLoading(true);
      const api = masterService[config.serviceKey];
      const params = {};
      if (query) params.search = query;
      if (filterActive === 'true') params.isActive = 'true';
      if (filterActive === 'false') params.isActive = 'false';

      const r = await api.getAll(params);
      if (r.success) setItems(r.data || []);
    } catch (e) {
      toast.error('Failed to load');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name || item.title || 'this item'}"?`)) return;
    try {
      const api = masterService[config.serviceKey];
      const r = await api.remove(item.id);
      if (r.success) {
        toast.success('Deleted');
        loadItems();
      }
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to delete');
    }
  };

  const handleToggleActive = async (item) => {
    try {
      setUpdatingId(item.id);
      const api = masterService[config.serviceKey];
      const r = await api.toggleActive(item.id);
      if (r.success) {
        toast.success(r.data?.isActive ? 'Activated' : 'Deactivated');
        loadItems();
      }
    } catch (e) {
      toast.error('Failed to update');
    } finally {
      setUpdatingId(null);
    }
  };

  if (!config) return null;

  const renderCell = (item, col) => {
    const val = item[col.key];
    if (col.type === 'boolean') {
      return val ? (
        <span className="badge-jade !text-[9px]">Active</span>
      ) : (
        <span className="badge-gold !text-[9px]">Inactive</span>
      );
    }
    if (col.type === 'currency') {
      return (
        <span className="tabular-nums text-obsidian-100">
          {inr(val || 0)}
        </span>
      );
    }
    if (col.type === 'percent') {
      return (
        <span className="tabular-nums text-obsidian-100">
          {parseFloat(val || 0)}%
        </span>
      );
    }
    if (col.type === 'code') {
      return (
        <span className="font-mono text-xs text-obsidian-400">
          {val || '—'}
        </span>
      );
    }
    if (col.type === 'badge') {
      return val ? (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-gold-400/10 border border-gold-400/30 text-gold-300">
          {val}
        </span>
      ) : (
        <span className="text-obsidian-500 text-xs">—</span>
      );
    }
    if (col.type === 'color') {
      return val ? (
        <div className="flex items-center gap-2">
          <span
            className="w-4 h-4 rounded-full border border-white/10"
            style={{ backgroundColor: val }}
          />
          <span className="font-mono text-xs text-obsidian-300">{val}</span>
        </div>
      ) : (
        <span className="text-obsidian-500 text-xs">—</span>
      );
    }
    return (
      <span className="text-obsidian-200 text-sm">{val ?? '—'}</span>
    );
  };

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      <Breadcrumb
        items={[
          { label: 'Admin', link: '/admin' },
          { label: 'Master Panel', link: '/admin/master' },
          { label: config.title },
        ]}
      />

      <div className="mt-6 mb-10">
        <Link
          to="/admin/master"
          className="group inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] font-semibold text-obsidian-400 hover:text-gold-500 transition-colors mb-4"
        >
          <ArrowLeft size={12} className="group-hover:-translate-x-1 transition-transform" />
          Back to Master Panel
        </Link>

        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <p className="eyebrow mb-3">{config.singular}</p>
            <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
              {config.title}
            </h1>
            <p className="text-obsidian-400 mt-2 max-w-2xl">
              {config.description}
            </p>
          </div>

          <Link
            to={`/admin/master/${masterKey}/new`}
            className="btn-liquid-gold self-start md:self-auto"
          >
            <Plus size={16} />
            Add {config.singular}
          </Link>
        </div>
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
              placeholder={`Search ${config.title.toLowerCase()}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-glass pl-11"
            />
          </div>
          <select
            value={filterActive}
            onChange={(e) => setFilterActive(e.target.value)}
            className="input-glass !w-auto cursor-pointer text-sm"
          >
            <option value="" className="bg-obsidian-800">All Status</option>
            <option value="true" className="bg-obsidian-800">Active</option>
            <option value="false" className="bg-obsidian-800">Inactive</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center items-center py-20 glass-panel">
          <Loader size="lg" />
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <AlertCircle size={40} className="mx-auto text-gold-400 mb-4" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl text-obsidian-50 mb-3">
            No {config.title.toLowerCase()} yet
          </h2>
          <p className="text-obsidian-400 mb-6">
            Add your first {config.singular.toLowerCase()} to get started.
          </p>
          <Link to={`/admin/master/${masterKey}/new`} className="btn-liquid-gold inline-flex">
            <Plus size={16} />
            Add {config.singular}
          </Link>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="border-b border-obsidian-700/30">
                  {config.listColumns.map((col) => (
                    <th
                      key={col.key}
                      className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80"
                    >
                      {col.label}
                    </th>
                  ))}
                  <th className="text-right px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-obsidian-700/30">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-obsidian-700/10 transition-colors">
                    {config.listColumns.map((col) => (
                      <td key={col.key} className="px-5 py-4">
                        {renderCell(item, col)}
                      </td>
                    ))}
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleToggleActive(item)}
                          disabled={updatingId === item.id}
                          className="p-2 text-obsidian-400 hover:text-gold-300 hover:bg-gold-400/10 rounded-lg transition-colors disabled:opacity-40"
                          title={item.isActive ? 'Deactivate' : 'Activate'}
                        >
                          {item.isActive ? <Eye size={15} /> : <EyeOff size={15} />}
                        </button>
                        <Link
                          to={`/admin/master/${masterKey}/${item.id}/edit`}
                          className="p-2 text-obsidian-400 hover:text-gold-300 hover:bg-gold-400/10 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit size={15} />
                        </Link>
                        <button
                          onClick={() => handleDelete(item)}
                          className="p-2 text-obsidian-400 hover:text-ruby-400 hover:bg-ruby-500/10 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default MasterListPage;