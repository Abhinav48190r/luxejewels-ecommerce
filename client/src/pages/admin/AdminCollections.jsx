import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import ErrorState from '../../components/common/ErrorState';
import { uploadService } from '../../services/uploadService';
import Loader from '../../components/common/Loader';
import { Plus, Edit, Archive, FolderOpen, Search, Eye, EyeOff, Package } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminCollections = () => {
  const navigate = useNavigate();
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollections = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const response = await adminService.getCollections();
      if (response.success) setCollections(response.data);
    } catch (error) {
      setLoadError(error?.response?.data?.message || 'Could not load the collections');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Archive this collection? It will be hidden from the store. Its products are not changed, and you can make it active again any time.')) return;
    try {
      const response = await adminService.deleteCollection(id);
      if (response.success) {
        toast.success('Collection archived');
        loadCollections();
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Could not archive the collection');
    }
  };

  const handleToggleActive = async (collection) => {
    try {
      const response = await adminService.updateCollection(collection.id, {
        isActive: !collection.isActive
      });
      if (response.success) {
        toast.success(collection.isActive ? 'Deactivated' : 'Activated');
        loadCollections();
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Could not update the collection');
    }
  };

  const filtered = collections.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  if (loadError && collections.length === 0) {
    return <div className="p-6 lg:p-10"><ErrorState title="Couldn't load the collections" message={loadError} onRetry={loadCollections} /></div>;
  }

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="eyebrow mb-3">Catalog</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Collec<span className="text-gradient-gold italic font-normal">tions</span>
          </h1>
          <p className="text-obsidian-400 mt-2 tabular-nums">
            {collections.length} {collections.length === 1 ? 'collection' : 'collections'}
          </p>
        </div>
        <button
          onClick={() => navigate('/admin/collections/new')}
          className="btn-liquid-gold self-start md:self-auto"
        >
          <Plus size={16} />
          Add Collection
        </button>
      </div>

      {/* Search */}
      <div className="glass-panel p-5 mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-obsidian-500" size={16} />
          <input
            type="text"
            placeholder="Search collections..."
              aria-label="Search collections"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-glass pl-11"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <div className="relative mb-6 inline-block">
            <div className="absolute inset-0 rounded-full bg-gold-400/20 blur-2xl" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/15 to-gold-700/5 border border-gold-400/25 flex items-center justify-center shadow-gold-glow">
              <FolderOpen size={32} className="text-gold-400" strokeWidth={1.5} />
            </div>
          </div>
          <h2 className="font-serif text-2xl text-obsidian-50 mb-3">
            {search ? 'No matching collections' : 'No collections yet'}
          </h2>
          <p className="text-obsidian-400 mb-8">
            {search
              ? 'Try a different search.'
              : 'Group products into collections like "New Arrivals" or "Best Sellers".'}
          </p>
          {!search && (
            <button
              onClick={() => navigate('/admin/collections/new')}
              className="btn-liquid-gold inline-flex"
            >
              <Plus size={16} />
              Add Collection
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((collection) => (
            <div key={collection.id} className="group glass-card overflow-hidden !p-0">
              <div className="relative aspect-[4/3] bg-obsidian-800 overflow-hidden">
                {collection.image ? (
                  <img
                    src={uploadService.getOptimizedUrl(collection.image, 600)}
                    alt={collection.name}
                    className="w-full h-full object-cover opacity-90 group-hover:opacity-75 group-hover:scale-105 transition-all duration-700"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <FolderOpen size={32} className="text-gold-400/30" strokeWidth={1.5} />
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950 via-obsidian-950/30 to-transparent pointer-events-none" />
                <div className="absolute inset-0 border-2 border-transparent group-hover:border-gold-400/30 transition-all duration-500" />

                <div className="absolute top-3 right-3">
                  <span className={collection.isActive ? 'badge-jade' : 'badge-ruby'}>
                    {collection.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="absolute bottom-3 left-3 flex items-center gap-1.5 px-3 py-1.5 glass-card !rounded-full !p-0 !py-1.5 !px-3">
                  <Package size={10} className="text-gold-400" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-obsidian-100 tabular-nums">
                    {collection._count?.products || 0} items
                  </span>
                </div>
              </div>

              <div className="p-5">
                <h3 className="font-serif text-lg text-obsidian-50 mb-1 truncate">
                  {collection.name}
                </h3>
                <p className="text-xs text-obsidian-400 line-clamp-2 mb-4 h-8">
                  {collection.description || 'No description'}
                </p>

                <div className="flex gap-1 pt-4 border-t border-obsidian-700/30">
                  <button
                    onClick={() => navigate(`/admin/collections/${collection.id}/edit`)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[10px] uppercase tracking-[0.2em] font-semibold text-obsidian-300 hover:text-gold-500 hover:bg-gold-400/5 rounded-lg transition-colors"
                  >
                    <Edit size={12} />
                    Edit
                  </button>
                  <button
                    onClick={() => handleToggleActive(collection)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[10px] uppercase tracking-[0.2em] font-semibold rounded-lg transition-colors ${
                      collection.isActive
                        ? 'text-obsidian-300 hover:text-gold-500 hover:bg-gold-400/5'
                        : 'text-jade-400 hover:bg-jade-500/5'
                    }`}
                  >
                    {collection.isActive ? (
                      <>
                        <EyeOff size={12} /> Hide
                      </>
                    ) : (
                      <>
                        <Eye size={12} /> Show
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => handleDelete(collection.id)}
                    title="Archive"
                    aria-label={`Archive ${collection.name}`}
                    className="p-2 rounded-lg text-obsidian-400 hover:text-ruby-400 hover:bg-ruby-500/10 transition-colors"
                  >
                    <Archive size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminCollections;