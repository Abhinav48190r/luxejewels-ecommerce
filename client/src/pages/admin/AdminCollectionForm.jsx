import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import ImageUpload from '../../components/common/ImageUpload';
import Breadcrumb from '../../components/common/Breadcrumb';
import { ArrowLeft, Check, RefreshCw, FolderOpen } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminCollectionForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    image: '',
    publicId: '',
    isActive: true
  });

  useEffect(() => {
    if (isEdit) loadCollection();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadCollection = async () => {
    try {
      setLoading(true);
      const response = await adminService.getCollections();
      if (response.success) {
        const col = response.data.find((c) => c.id === id);
        if (col) {
          setFormData({
            name: col.name || '',
            description: col.description || '',
            image: col.image || '',
            publicId: col.publicId || '',
            isActive: col.isActive !== false
          });
        } else {
          toast.error('Collection not found');
          navigate('/admin/collections');
        }
      }
    } catch (error) {
      toast.error('Failed to load collection');
    } finally {
      setLoading(false);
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

      const response = isEdit
        ? await adminService.updateCollection(id, payload)
        : await adminService.createCollection(payload);

      if (response.success) {
        toast.success(isEdit ? 'Collection updated' : 'Collection created');
        navigate('/admin/collections');
      } else {
        toast.error(response.message || 'Operation failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-10 max-w-[1200px] mx-auto">
      <Breadcrumb
        items={[
          { label: 'Admin', link: '/admin' },
          { label: 'Collections', link: '/admin/collections' },
          { label: isEdit ? 'Edit' : 'New' }
        ]}
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mt-6 mb-10">
        <div>
          <Link
            to="/admin/collections"
            className="group inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] font-semibold text-obsidian-400 hover:text-gold-500 transition-colors mb-4"
          >
            <ArrowLeft size={12} className="group-hover:-translate-x-1 transition-transform" />
            Back to Collections
          </Link>
          <p className="eyebrow mb-3">Catalog</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            {isEdit ? 'Edit ' : 'New '}
            <span className="text-gradient-gold italic font-normal">Collection</span>
          </h1>
          <p className="text-obsidian-400 mt-2">
            {isEdit
              ? 'Update collection details'
              : 'Group products into a themed collection'}
          </p>
        </div>

        <div className="hidden md:flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 shadow-gold-glow">
          <FolderOpen size={32} className="text-gold-400" strokeWidth={1.5} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="glass-panel p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

          <h2 className="font-serif text-xl text-obsidian-50 mb-6">
            Basic <span className="text-gradient-gold italic font-normal">Information</span>
          </h2>

          <div className="space-y-5">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                Collection Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., New Arrivals, Diamond Edit, Bridal"
                className="input-glass"
                required
                autoFocus
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                placeholder="Briefly describe this collection..."
                className="input-glass resize-none"
              />
            </div>
          </div>
        </div>

        {/* Cover Image */}
        <div className="glass-panel p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

          <h2 className="font-serif text-xl text-obsidian-50 mb-6">
            Cover <span className="text-gradient-gold italic font-normal">Image</span>
          </h2>

          <ImageUpload
            folder="collections"
            label=""
            currentImages={formData.image ? [{ url: formData.image }] : []}
            onRemove={() => setFormData((f) => ({ ...f, image: '', publicId: '' }))}
            onUpload={(img) =>
              setFormData({
                ...formData,
                image: img.url || '',
                publicId: img.publicId || ''
              })
            }
          />
        </div>

        {/* Status */}
        <div className="glass-panel p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

          <h2 className="font-serif text-xl text-obsidian-50 mb-6">Status</h2>

          <label className="flex items-center gap-3 cursor-pointer rounded-lg focus-within:ring-2 focus-within:ring-gold-400/60">
            <span
              className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                formData.isActive
                  ? 'border-gold-400 bg-gold-400/20 shadow-gold-glow'
                  : 'border-obsidian-600'
              }`}
            >
              {formData.isActive && (
                <Check size={13} className="text-gold-400" strokeWidth={3} />
              )}
            </span>
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="sr-only peer"
            />
            <div>
              <p className="text-sm font-medium text-obsidian-100">Active on storefront</p>
              <p className="text-xs text-obsidian-500 mt-0.5">
                When inactive, this collection won't be visible to customers
              </p>
            </div>
          </label>
        </div>

        {/* Actions */}
        <div className="glass-panel p-6 flex flex-col sm:flex-row justify-end gap-3 sticky bottom-6 z-10">
          <button
            type="button"
            onClick={() => navigate('/admin/collections')}
            className="btn-glass justify-center order-2 sm:order-1"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-liquid-gold justify-center order-1 sm:order-2"
          >
            {saving ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check size={14} />
                {isEdit ? 'Update Collection' : 'Create Collection'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminCollectionForm;