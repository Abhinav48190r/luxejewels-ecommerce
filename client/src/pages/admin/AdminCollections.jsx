import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { uploadService } from '../../services/uploadService';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import ImageUpload from '../../components/common/ImageUpload';
import {
  Plus, Edit, Trash2, FolderOpen, Search, Eye, EyeOff, Package, Check
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminCollections = () => {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingCollection, setEditingCollection] = useState(null);
  const [search, setSearch] = useState('');

  const [formData, setFormData] = useState({
    name: '', description: '', image: '', publicId: '', isActive: true
  });

  useEffect(() => { loadCollections(); }, []);

  const loadCollections = async () => {
    try {
      setLoading(true);
      const response = await adminService.getCollections();
      if (response.success) setCollections(response.data);
    } catch (error) {
      toast.error('Failed to load collections');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({ name: '', description: '', image: '', publicId: '', isActive: true });
    setEditingCollection(null);
  };

  const handleAdd = () => { resetForm(); setShowModal(true); };

  const handleEdit = (collection) => {
    setEditingCollection(collection);
    setFormData({
      name: collection.name || '',
      description: collection.description || '',
      image: collection.image || '',
      publicId: collection.publicId || '',
      isActive: collection.isActive !== false
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this collection? Products will remain but not belong to it.')) return;
    try {
      const response = await adminService.deleteCollection(id);
      if (response.success) {
        toast.success('Collection deleted');
        loadCollections();
      }
    } catch (error) {
      toast.error('Failed to delete');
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
      toast.error('Failed to update');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (!formData.name.trim()) {
        toast.error('Name is required');
        setSaving(false);
        return;
      }

      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        image: formData.image || null,
        publicId: formData.publicId || null,
        isActive: formData.isActive
      };

      const response = editingCollection
        ? await adminService.updateCollection(editingCollection.id, payload)
        : await adminService.createCollection(payload);

      if (response.success) {
        toast.success(editingCollection ? 'Updated' : 'Created');
        setShowModal(false);
        resetForm();
        loadCollections();
      } else {
        toast.error(response.message || 'Operation failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setSaving(false);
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

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
            Catalog
          </p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900">
            Collections
          </h1>
          <p className="text-taupe-500 mt-2">
            {collections.length} {collections.length === 1 ? 'collection' : 'collections'}
          </p>
        </div>
        <button onClick={handleAdd} className="btn btn-primary self-start md:self-auto">
          <Plus size={16} />
          Add Collection
        </button>
      </div>

      {/* Search */}
      <div className="bg-white p-5 mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-taupe-400" size={16} />
          <input
            type="text"
            placeholder="Search collections..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-ivory-100 border border-taupe-200 text-sm
                       focus:outline-none focus:border-gold-500 transition-colors"
          />
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white p-16 text-center">
          <FolderOpen size={48} className="text-taupe-300 mx-auto mb-6" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl text-ink-900 mb-3">
            {search ? 'No matching collections' : 'No collections yet'}
          </h2>
          <p className="text-taupe-500 mb-8">
            {search ? 'Try a different search.' : 'Group products into collections like "New Arrivals" or "Best Sellers".'}
          </p>
          {!search && (
            <button onClick={handleAdd} className="btn btn-primary inline-flex">
              <Plus size={16} />
              Add Collection
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((collection) => (
            <div key={collection.id} className="group bg-white overflow-hidden transition-all hover:shadow-lux">
              {/* Image */}
              <div className="relative aspect-[4/3] bg-ink-900 overflow-hidden">
                {collection.image ? (
                  <img
                    src={uploadService.getOptimizedUrl(collection.image, 600)}
                    alt={collection.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-ink-800 to-ink-900">
                    <FolderOpen size={32} className="text-gold-400/60" strokeWidth={1.5} />
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-ink-900/80 via-transparent to-transparent" />

                {/* Status */}
                <div className={`absolute top-3 right-3 px-2.5 py-1 text-[9px] uppercase tracking-[0.2em] font-semibold ${
                  collection.isActive
                    ? 'bg-sage-500 text-white'
                    : 'bg-ink-900/90 text-ivory-100'
                }`}>
                  {collection.isActive ? 'Active' : 'Inactive'}
                </div>

                {/* Product count */}
                <div className="absolute bottom-3 left-3 flex items-center gap-1.5 px-2.5 py-1 bg-ivory-100/95 backdrop-blur text-[10px] font-medium text-ink-900">
                  <Package size={10} />
                  {collection._count?.products || 0} items
                </div>
              </div>

              {/* Content */}
              <div className="p-5">
                <h3 className="font-serif text-lg text-ink-900 mb-1 truncate">
                  {collection.name}
                </h3>
                <p className="text-xs text-taupe-500 line-clamp-2 mb-4 h-8">
                  {collection.description || 'No description'}
                </p>

                <div className="flex gap-1 pt-4 border-t border-taupe-100">
                  <button
                    onClick={() => handleEdit(collection)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[10px] uppercase tracking-[0.15em] font-semibold text-taupe-600 hover:text-gold-600 transition-colors"
                  >
                    <Edit size={12} />
                    Edit
                  </button>
                  <button
                    onClick={() => handleToggleActive(collection)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[10px] uppercase tracking-[0.15em] font-semibold transition-colors ${
                      collection.isActive
                        ? 'text-taupe-600 hover:text-gold-600'
                        : 'text-sage-600'
                    }`}
                  >
                    {collection.isActive ? <><EyeOff size={12} /> Hide</> : <><Eye size={12} /> Show</>}
                  </button>
                  <button
                    onClick={() => handleDelete(collection.id)}
                    className="p-2 text-taupe-500 hover:text-blush-500 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); resetForm(); }}
        title={editingCollection ? 'Edit Collection' : 'Add Collection'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="label-lux">Collection Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., New Arrivals"
              className="input-lux"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="label-lux">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              placeholder="Briefly describe this collection..."
              className="input-lux resize-none"
            />
          </div>

          <ImageUpload
            folder="collections"
            label="Cover Image"
            currentImage={formData.image}
            onUpload={(img) => setFormData({
              ...formData,
              image: img.url || '',
              publicId: img.publicId || ''
            })}
          />

          <label className="flex items-center gap-3 cursor-pointer">
            <span className={`w-4 h-4 border flex items-center justify-center transition-colors ${
              formData.isActive ? 'border-gold-500 bg-gold-500' : 'border-taupe-300'
            }`}>
              {formData.isActive && (
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M1 5l3 3 5-6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="hidden"
            />
            <span className="text-sm text-taupe-600">Active on storefront</span>
          </label>

          <div className="flex justify-end gap-3 pt-6 border-t border-taupe-200">
            <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? 'Saving...' : editingCollection ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminCollections;