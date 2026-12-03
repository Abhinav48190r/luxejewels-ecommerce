import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import ErrorState from '../../components/common/ErrorState';
import { uploadService } from '../../services/uploadService';
import Loader from '../../components/common/Loader';
import { Plus, Edit, Archive, Package, Search, Tag } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminCategories = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const response = await adminService.getCategories();
      if (response.success) setCategories(response.data);
    } catch (error) {
      setLoadError(error?.response?.data?.message || 'Could not load the categories');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Archive this category? It will be hidden from the store menu and filters. Its products are not changed, and you can make it active again by editing it.')) return;
    try {
      const response = await adminService.deleteCategory(id);
      if (response.success) {
        toast.success('Category archived');
        loadCategories();
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Could not archive the category');
    }
  };

  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  if (loadError && categories.length === 0) {
    return <div className="p-6 lg:p-10"><ErrorState title="Couldn't load the categories" message={loadError} onRetry={loadCategories} /></div>;
  }

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="eyebrow mb-3">Catalog</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Cate<span className="text-gradient-gold italic font-normal">gories</span>
          </h1>
          <p className="text-obsidian-400 mt-2 tabular-nums">
            {categories.length} {categories.length === 1 ? 'category' : 'categories'}
          </p>
        </div>
        <button
          onClick={() => navigate('/admin/categories/new')}
          className="btn-liquid-gold self-start md:self-auto"
        >
          <Plus size={16} />
          Add Category
        </button>
      </div>

      {/* Search */}
      <div className="glass-panel p-5 mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-obsidian-500" size={16} />
          <input
            type="text"
            placeholder="Search categories..."
              aria-label="Search categories"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-glass pl-11"
          />
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <div className="relative mb-6 inline-block">
            <div className="absolute inset-0 rounded-full bg-gold-400/20 blur-2xl" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/15 to-gold-700/5 border border-gold-400/25 flex items-center justify-center shadow-gold-glow">
              <Tag size={32} className="text-gold-400" strokeWidth={1.5} />
            </div>
          </div>
          <h2 className="font-serif text-2xl text-obsidian-50 mb-3">
            {search ? 'No matching categories' : 'No categories yet'}
          </h2>
          <p className="text-obsidian-400 mb-8">
            {search ? 'Try a different search.' : 'Create your first category to organize products.'}
          </p>
          {!search && (
            <button
              onClick={() => navigate('/admin/categories/new')}
              className="btn-liquid-gold inline-flex"
            >
              <Plus size={16} />
              Add Category
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((category) => (
            <div key={category.id} className="group glass-card overflow-hidden !p-0">
              <div className="relative aspect-[4/3] bg-obsidian-800 overflow-hidden">
                {category.image ? (
                  <img
                    src={uploadService.getOptimizedUrl(category.image, 600)}
                    alt={category.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Tag size={32} className="text-gold-400/30" strokeWidth={1.5} />
                  </div>
                )}
                <div className="absolute inset-0 border-2 border-transparent group-hover:border-gold-400/30 transition-all duration-500" />
                {!category.isActive && (
                  <span className="absolute top-3 right-3 badge-ruby">Inactive</span>
                )}
              </div>

              <div className="p-5">
                <h3 className="font-serif text-lg text-obsidian-50 mb-1 truncate">
                  {category.name}
                </h3>
                <p className="text-xs text-obsidian-400 line-clamp-2 mb-4 h-8">
                  {category.description || 'No description'}
                </p>

                <div className="flex items-center justify-between pt-4 border-t border-obsidian-700/30">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] text-obsidian-400 font-semibold">
                    <Package size={12} />
                    <span className="tabular-nums">{category._count?.products || 0}</span> products
                  </div>

                  <div className="flex gap-1">
                    <button
                      onClick={() => navigate(`/admin/categories/${category.id}/edit`)}
                      className="p-2 rounded-lg text-obsidian-400 hover:text-gold-300 hover:bg-gold-400/10 transition-colors"
                      title="Edit"
                    >
                      <Edit size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(category.id)}
                      className="p-2 rounded-lg text-obsidian-400 hover:text-ruby-400 hover:bg-ruby-500/10 transition-colors"
                      title="Archive"
                      aria-label={`Archive ${category.name}`}
                    >
                      <Archive size={13} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminCategories;