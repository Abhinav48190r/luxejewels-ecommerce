import { useState, useEffect } from 'react';
import { uploadService } from '../../services/uploadService';
import ImageUpload from '../../components/common/ImageUpload';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import {
  Plus, Edit, Trash2, Image as ImageIcon, Eye, EyeOff, RefreshCw, Check
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminBanners = () => {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);

  const emptyForm = {
    title: '',
    subtitle: '',
    description: '',
    image: '',
    publicId: '',
    link: '/products',
    buttonText: 'Shop Now',
    position: 'HERO',
    sortOrder: 0,
    isActive: true
  };

  const [formData, setFormData] = useState(emptyForm);

  const positions = [
    { value: 'HERO', label: 'Hero Carousel' },
    { value: 'PROMO', label: 'Promo Strip' },
    { value: 'CATEGORY', label: 'Category Tiles' },
    { value: 'NEWSLETTER', label: 'Newsletter Background' }
  ];

  const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  const token = () => localStorage.getItem('token');

  useEffect(() => {
    loadBanners();
  }, []);

  const loadBanners = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API}/banners/admin/all`, {
        headers: { Authorization: `Bearer ${token()}` }
      });
      const data = await response.json();
      if (data.success) setBanners(data.data);
    } catch (error) {
      console.error('Failed to load banners:', error);
      toast.error('Failed to load banners');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingBanner(null);
  };

  const handleAdd = () => {
    resetForm();
    setShowModal(true);
  };

  const handleEdit = (banner) => {
    setEditingBanner(banner);
    setFormData({
      title: banner.title || '',
      subtitle: banner.subtitle || '',
      description: banner.description || '',
      image: banner.image || '',
      publicId: banner.publicId || '',
      link: banner.link || '/products',
      buttonText: banner.buttonText || 'Shop Now',
      position: banner.position,
      sortOrder: banner.sortOrder || 0,
      isActive: banner.isActive !== false
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.image) {
      toast.error('Please upload an image');
      return;
    }

    setSaving(true);
    try {
      const url = editingBanner
        ? `${API}/banners/${editingBanner.id}`
        : `${API}/banners`;

      const response = await fetch(url, {
        method: editingBanner ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token()}`
        },
        body: JSON.stringify({
          ...formData,
          sortOrder: parseInt(formData.sortOrder) || 0
        })
      });

      const data = await response.json();
      if (data.success) {
        toast.success(editingBanner ? 'Banner updated' : 'Banner created');
        setShowModal(false);
        resetForm();
        loadBanners();
      } else {
        toast.error(data.message || 'Failed to save banner');
      }
    } catch (error) {
      toast.error('Failed to save banner');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this banner?')) return;
    try {
      const response = await fetch(`${API}/banners/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token()}` }
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Banner deleted');
        loadBanners();
      }
    } catch (error) {
      toast.error('Failed to delete banner');
    }
  };

  const handleToggleActive = async (banner) => {
    try {
      const response = await fetch(`${API}/banners/${banner.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token()}`
        },
        body: JSON.stringify({ isActive: !banner.isActive })
      });
      const data = await response.json();
      if (data.success) {
        toast.success(banner.isActive ? 'Banner deactivated' : 'Banner activated');
        loadBanners();
      }
    } catch (error) {
      toast.error('Failed to update');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader size="lg" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-serif font-bold text-charcoal-800">
            Banners
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {banners.length} banner{banners.length !== 1 ? 's' : ''} · Manage homepage and promotional images
          </p>
        </div>
        <button
          onClick={handleAdd}
          className="flex items-center justify-center px-5 py-2.5 bg-gold-500 text-white rounded-lg hover:bg-gold-600"
        >
          <Plus size={18} className="mr-2" />
          Add Banner
        </button>
      </div>

      {banners.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="No banners yet"
          description="Add your first banner to customize the homepage."
          action={
            <button
              onClick={handleAdd}
              className="px-6 py-3 bg-gold-500 text-white rounded-lg hover:bg-gold-600"
            >
              Add Banner
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {banners.map((banner) => (
            <div key={banner.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
              {/* Image */}
              <div className="relative aspect-video bg-gray-100">
                {banner.image ? (
                  <img
                    src={uploadService.getOptimizedUrl(banner.image, 600)}
                    alt={banner.title || 'Banner'}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon size={40} className="text-gray-300" />
                  </div>
                )}
                <span className="absolute top-2 left-2 px-2 py-0.5 bg-charcoal-800/90 text-white text-xs rounded font-semibold">
                  {banner.position}
                </span>
                <span
                  className={`absolute top-2 right-2 p-1.5 rounded-full ${
                    banner.isActive ? 'bg-green-500' : 'bg-gray-400'
                  }`}
                >
                  {banner.isActive ? (
                    <Eye size={12} className="text-white" />
                  ) : (
                    <EyeOff size={12} className="text-white" />
                  )}
                </span>
              </div>

              {/* Content */}
              <div className="p-4">
                <h3 className="font-semibold text-charcoal-800 truncate">
                  {banner.title || 'Untitled'}
                </h3>
                <p className="text-xs text-gray-500 mt-1 truncate">
                  {banner.subtitle || banner.link || 'No subtitle'}
                </p>
                <div className="flex gap-2 mt-3 pt-3 border-t">
                  <button
                    onClick={() => handleEdit(banner)}
                    className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-lg text-xs font-medium"
                  >
                    <Edit size={12} /> Edit
                  </button>
                  <button
                    onClick={() => handleToggleActive(banner)}
                    className={`flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-medium ${
                      banner.isActive
                        ? 'text-yellow-600 hover:bg-yellow-50'
                        : 'text-green-600 hover:bg-green-50'
                    }`}
                  >
                    {banner.isActive ? (
                      <><EyeOff size={12} /> Hide</>
                    ) : (
                      <><Eye size={12} /> Show</>
                    )}
                  </button>
                  <button
                    onClick={() => handleDelete(banner.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); resetForm(); }}
        title={editingBanner ? 'Edit Banner' : 'Add Banner'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          {/* Image Upload */}
          <ImageUpload
            folder="banners"
            label="Banner Image *"
            currentImage={formData.image}
            onUpload={(img) =>
              setFormData({
                ...formData,
                image: img.url || '',
                publicId: img.publicId || ''
              })
            }
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Position *
              </label>
              <select
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold-500"
              >
                {positions.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sort Order</label>
              <input
                type="number"
                value={formData.sortOrder}
                onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. New Season Collection"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Subtitle</label>
            <input
              type="text"
              value={formData.subtitle}
              onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
              placeholder="e.g. Discover Timeless Elegance"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Link URL</label>
              <input
                type="text"
                value={formData.link}
                onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                placeholder="/products"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Button Text</label>
              <input
                type="text"
                value={formData.buttonText}
                onChange={(e) => setFormData({ ...formData, buttonText: e.target.value })}
                placeholder="Shop Now"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold-500"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="rounded text-gold-500 focus:ring-gold-500"
            />
            <span className="text-sm text-gray-700">Active</span>
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => { setShowModal(false); resetForm(); }}
              className="px-5 py-2.5 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-gold-500 text-white rounded-lg hover:bg-gold-600 disabled:opacity-50 flex items-center"
            >
              {saving ? (
                <><RefreshCw size={16} className="mr-2 animate-spin" /> Saving...</>
              ) : (
                <><Check size={16} className="mr-2" /> {editingBanner ? 'Update' : 'Create'}</>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminBanners;