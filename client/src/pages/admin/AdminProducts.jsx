import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import {
  Plus, Edit, Trash2, Search, Filter, ChevronLeft, ChevronRight,
  Eye, EyeOff, Package, ExternalLink, // 🆕 ExternalLink import
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminProducts = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedSort, setSelectedSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [meta, setMeta] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, selectedCategory, selectedStatus, selectedSort, page]);

  const loadCategories = async () => {
    try {
      const r = await adminService.getCategories();
      if (r.success) setCategories(r.data);
    } catch (e) {
      console.error(e);
    }
  };

  const loadProducts = async () => {
    try {
      setLoading(true);
      const r = await adminService.getProducts({
        page,
        limit,
        search: debouncedSearch || undefined,
        category: selectedCategory || undefined,
        isActive: selectedStatus || undefined,
        sort: selectedSort,
      });
      if (r.success) {
        setProducts(r.data);
        setMeta(r.meta || {});
      }
    } catch (e) {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => navigate('/admin/products/new');
  const handleEdit = (product) => navigate(`/admin/products/${product.id}/edit`);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product? (It will be deactivated)')) return;
    try {
      const r = await adminService.deleteProduct(id);
      if (r.success) {
        toast.success('Product deleted');
        loadProducts();
      }
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  const handleToggleActive = async (product) => {
    try {
      const r = await adminService.updateProduct(product.id, {
        isActive: !product.isActive,
      });
      if (r.success) {
        toast.success(product.isActive ? 'Deactivated' : 'Activated');
        loadProducts();
      }
    } catch (e) {
      toast.error('Failed to update');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === products.length) setSelectedIds([]);
    else setSelectedIds(products.map((p) => p.id));
  };

  const toggleSelect = (id) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const handleBulkAction = async (action) => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Apply "${action}" to ${selectedIds.length} products?`)) return;
    try {
      for (const id of selectedIds) {
        if (action === 'activate') await adminService.updateProduct(id, { isActive: true });
        else if (action === 'deactivate')
          await adminService.updateProduct(id, { isActive: false });
        else if (action === 'delete') await adminService.deleteProduct(id);
      }
      toast.success(`Bulk ${action} done`);
      setSelectedIds([]);
      loadProducts();
    } catch (e) {
      toast.error('Bulk action failed');
    }
  };

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="eyebrow mb-3">Catalog</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Prod<span className="text-gradient-gold italic font-normal">ucts</span>
          </h1>
          <p className="text-obsidian-400 mt-2 tabular-nums">
            {meta.total || 0} {meta.total === 1 ? 'product' : 'products'} in catalog
          </p>
        </div>
        <button onClick={handleAdd} className="btn-liquid-gold self-start md:self-auto">
          <Plus size={16} />
          Add Product
        </button>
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
              placeholder="Search products, SKUs, brands..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="input-glass pl-11"
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className="lg:hidden btn-glass justify-center"
          >
            <Filter size={16} />
            Filters
          </button>

          <div className={`lg:flex gap-3 ${showFilters ? 'flex flex-col' : 'hidden'}`}>
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="input-glass !w-auto cursor-pointer text-sm"
            >
              <option value="" className="bg-obsidian-800">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug} className="bg-obsidian-800">
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setPage(1);
              }}
              className="input-glass !w-auto cursor-pointer text-sm"
            >
              <option value="" className="bg-obsidian-800">All Status</option>
              <option value="true" className="bg-obsidian-800">Active</option>
              <option value="false" className="bg-obsidian-800">Inactive</option>
            </select>
            <select
              value={selectedSort}
              onChange={(e) => setSelectedSort(e.target.value)}
              className="input-glass !w-auto cursor-pointer text-sm"
            >
              <option value="newest" className="bg-obsidian-800">Newest</option>
              <option value="oldest" className="bg-obsidian-800">Oldest</option>
              <option value="price-asc" className="bg-obsidian-800">Price: Low to High</option>
              <option value="price-desc" className="bg-obsidian-800">Price: High to Low</option>
              <option value="name-asc" className="bg-obsidian-800">A → Z</option>
              <option value="name-desc" className="bg-obsidian-800">Z → A</option>
            </select>
          </div>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 mt-5 pt-5 border-t border-obsidian-700/30">
            <span className="text-[10px] uppercase tracking-[0.24em] font-semibold text-gold-500">
              {selectedIds.length} selected
            </span>
            <button
              onClick={() => handleBulkAction('activate')}
              className="badge-jade !cursor-pointer hover:brightness-125 transition-all"
            >
              Activate
            </button>
            <button
              onClick={() => handleBulkAction('deactivate')}
              className="badge-gold !cursor-pointer hover:brightness-125 transition-all"
            >
              Deactivate
            </button>
            <button
              onClick={() => handleBulkAction('delete')}
              className="badge-ruby !cursor-pointer hover:brightness-125 transition-all"
            >
              Delete
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className="text-xs text-obsidian-500 hover:text-obsidian-200 ml-auto transition-colors"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center items-center py-20 glass-panel">
          <Loader size="lg" />
        </div>
      ) : products.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center mx-auto mb-6 shadow-gold-glow">
            <Package size={36} className="text-gold-400" strokeWidth={1.5} />
          </div>
          <h2 className="font-serif text-2xl text-obsidian-50 mb-3">No products found</h2>
          <p className="text-obsidian-400 mb-8">
            Try adjusting your filters or add a new product.
          </p>
          <button onClick={handleAdd} className="btn-liquid-gold inline-flex">
            <Plus size={16} />
            Add Product
          </button>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead>
                <tr className="border-b border-obsidian-700/30">
                  <th className="w-12 px-5 py-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === products.length && products.length > 0}
                      onChange={toggleSelectAll}
                      className="rounded border-obsidian-600 bg-obsidian-700/30 text-gold-400 focus:ring-gold-400 cursor-pointer"
                    />
                  </th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80">Product</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80">Category</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80">Price</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80">Stock</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80">Status</th>
                  <th className="text-right px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-obsidian-700/30">
                {products.map((product) => {
                  const displayPrice = Number(product.displayPrice) || Number(product.basePrice) || 0;
                  const isCalculated = !!product.hasCalculatedPrice;

                  return (
                    <tr key={product.id} className="hover:bg-obsidian-700/10 transition-colors">
                      <td className="px-5 py-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(product.id)}
                          onChange={() => toggleSelect(product.id)}
                          className="rounded border-obsidian-600 bg-obsidian-700/30 text-gold-400 focus:ring-gold-400 cursor-pointer"
                        />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-obsidian-700/20 border border-obsidian-700/40 overflow-hidden flex-shrink-0">
                            {product.images?.[0]?.url ? (
                              <img
                                src={product.images[0].url}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Package size={16} className="text-obsidian-500" strokeWidth={1.5} />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-obsidian-100 text-sm truncate max-w-[240px]">
                              {product.name}
                            </p>
                            <p className="text-[10px] font-mono text-obsidian-500 mt-0.5">
                              {product.variants?.[0]?.sku || 'No SKU'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-obsidian-300">
                        {product.category?.name || '—'}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-serif text-base text-gradient-gold tabular-nums">
                          ₹{Math.round(displayPrice).toLocaleString('en-IN')}
                        </p>
                        {product.compareAtPrice && (
                          <p className="text-xs text-obsidian-500 line-through tabular-nums">
                            ₹{parseFloat(product.compareAtPrice).toLocaleString('en-IN')}
                          </p>
                        )}
                        {!isCalculated && (
                          <p className="text-[9px] text-obsidian-500 mt-0.5">
                            (base price — set weight for live pricing)
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`text-sm font-medium tabular-nums ${
                            (product.variants?.[0]?.stockQuantity || 0) <= 5
                              ? 'text-ruby-400'
                              : 'text-jade-400'
                          }`}
                        >
                          {product.variants?.[0]?.stockQuantity || 0}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <button
                          onClick={() => handleToggleActive(product)}
                          className={product.isActive ? 'badge-jade !cursor-pointer' : 'badge-gold !cursor-pointer'}
                        >
                          {product.isActive ? <Eye size={10} /> : <EyeOff size={10} />}
                          {product.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* 🆕 View Live Button */}
                          <a
                            href={`/products/${product.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 text-obsidian-400 hover:text-jade-400 hover:bg-jade-500/10 rounded-lg transition-colors"
                            title="View on site"
                          >
                            <ExternalLink size={15} />
                          </a>
                          
                          <button
                            onClick={() => handleEdit(product)}
                            className="p-2 text-obsidian-400 hover:text-gold-300 hover:bg-gold-400/10 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(product.id)}
                            className="p-2 text-obsidian-400 hover:text-ruby-400 hover:bg-ruby-500/10 rounded-lg transition-colors"
                            title="Delete"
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

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-4 border-t border-obsidian-700/30">
              <p className="text-xs text-obsidian-400 tabular-nums">
                Showing {((page - 1) * limit) + 1}–{Math.min(page * limit, meta.total)} of {meta.total}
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

export default AdminProducts;