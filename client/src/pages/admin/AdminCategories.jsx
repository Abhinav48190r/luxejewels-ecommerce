import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { uploadService } from '../../services/uploadService';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import ImageUpload from '../../components/common/ImageUpload';
import { Plus, Edit, Trash2, Package, Search, Tag } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const [formData, setFormData] = useState({
    name: '', description: '', image: '', publicId: '', isActive: true
  });

  useEffect(() => { loadCategories(); }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const response = await adminService.getCategories();
      if (response.success) setCategories(response.data);
    } catch (error) {
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({ name: '', description: '', image: '', publicId: '', isActive: true });
    setEditingCategory(null);
  };

  const handleAdd = () => { resetForm(); setShowModal(true); };

  const handleEdit = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name || '',
      description: category.description || '',
      image: category.image || '',
      publicId: category.publicId || '',
      isActive: category.isActive !== false
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this category? Products will not be deleted.')) return;
    try {
      const response = await adminService.deleteCategory(id);
      if (response.success) {
        toast.success('Category deleted');
        loadCategories();
      }
    } catch (error) {
      toast.error('Failed to delete');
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

      const response = editingCategory
        ? await adminService.updateCategory(editingCategory.id, payload)
        : await adminService.createCategory(payload);

      if (response.success) {
        toast.success(editingCategory ? 'Updated' : 'Created');
        setShowModal(false);
        resetForm();
        loadCategories();
      } else {
        toast.error(response.message || 'Operation failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setSaving(false);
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

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
            Catalog
          </p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900">
            Categories
          </h1>
          <p className="text-taupe-500 mt-2">
            {categories.length} {categories.length === 1 ? 'category' : 'categories'}
          </p>
        </div>
        <button onClick={handleAdd} className="btn btn-primary self-start md:self-auto">
          <Plus size={16} />
          Add Category
        </button>
      </div>

      {/* Search */}
      <div className="bg-white p-5 mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-taupe-400" size={16} />
          <input
            type="text"
            placeholder="Search categories..."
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
          <Tag size={48} className="text-taupe-300 mx-auto mb-6" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl text-ink-900 mb-3">
            {search ? 'No matching categories' : 'No categories yet'}
          </h2>
          <p className="text-taupe-500 mb-8">
            {search ? 'Try a different search.' : 'Create your first category to organize products.'}
          </p>
          {!search && (
            <button onClick={handleAdd} className="btn btn-primary inline-flex">
              <Plus size={16} />
              Add Category
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((category) => (
            <div key={category.id} className="group bg-white overflow-hidden transition-all hover:shadow-lux">
              {/* Image */}
              <div className="relative aspect-[4/3] bg-ivory-200 overflow-hidden">
                {category.image ? (
                  <img
                    src={uploadService.getOptimizedUrl(category.image, 600)}
                    alt={category.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-ivory-200 to-ivory-300">
                    <Tag size={32} className="text-taupe-400" strokeWidth={1.5} />
                  </div>
                )}

                {!category.isActive && (
                  <span className="absolute top-3 right-3 bg-ink-900/90 text-ivory-100 text-[9px] uppercase tracking-[0.2em] font-semibold px-2.5 py-1">
                    Inactive
                  </span>
                )}
              </div>

              {/* Content */}
              <div className="p-5">
                <h3 className="font-serif text-lg text-ink-900 mb-1 truncate">
                  {category.name}
                </h3>
                <p className="text-xs text-taupe-500 line-clamp-2 mb-4 h-8">
                  {category.description || 'No description'}
                </p>

                <div className="flex items-center justify-between pt-4 border-t border-taupe-100">
                  <div className="flex items-center gap-1.5 text-xs text-taupe-500">
                    <Package size={12} />
                    {category._count?.products || 0} products
                  </div>

                  <div className="flex gap-1">
                    <button
                      onClick={() => handleEdit(category)}
                      className="p-2 text-taupe-500 hover:text-gold-600 hover:bg-gold-50 transition-colors"
                      title="Edit"
                    >
                      <Edit size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(category.id)}
                      className="p-2 text-taupe-500 hover:text-blush-500 hover:bg-blush-100/40 transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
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
        title={editingCategory ? 'Edit Category' : 'Add Category'}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="label-lux">Category Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="input-lux"
              required
            />
          </div>

          <div>
            <label className="label-lux">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="input-lux resize-none"
            />
          </div>

          <ImageUpload
            folder="categories"
            label="Category Image"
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
              {saving ? 'Saving...' : editingCategory ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminCategories;