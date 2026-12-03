import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { uploadService } from '../../services/uploadService';
import ImageUpload from '../../components/common/ImageUpload';
import Loader from '../../components/common/Loader';
import Breadcrumb from '../../components/common/Breadcrumb';
import { ArrowLeft, Check, RefreshCw, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { bannerService } from '../../services/bannerService';

const AdminBannerForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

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

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(emptyForm);

  // The storefront shows HERO banners (top of the home page). Older banners may carry
  // another position; keep it selectable so editing them doesn't change it silently.
  const positions = [
    { value: 'HERO', label: 'Home page — top banner' },
    ...(formData.position && formData.position !== 'HERO' ? [{ value: formData.position, label: `${formData.position} (not shown on the store)` }] : []),
  ];


  useEffect(() => {
    if (isEdit) loadBanner();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadBanner = async () => {
    try {
      setLoading(true);
      const data = await bannerService.getAllBanners();
      if (data.success) {
        const banner = data.data.find((b) => b.id === id);
        if (banner) {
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
        } else {
          toast.error('Banner not found');
          navigate('/admin/banners');
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load banner');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.image) {
      toast.error('Please upload an image');
      return;
    }

    setSaving(true);
    try {
      const payload = { ...formData, sortOrder: parseInt(formData.sortOrder) || 0 };
      const data = isEdit ? await bannerService.updateBanner(id, payload) : await bannerService.createBanner(payload);
      if (data.success) {
        toast.success(isEdit ? 'Banner updated' : 'Banner created');
        navigate('/admin/banners');
      } else {
        toast.error(data.message || 'Failed to save banner');
      }
    } catch (error) {
      toast.error(error.response?.data?.errors?.[0]?.message || error.response?.data?.message || 'Failed to save banner');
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
          { label: 'Banners', link: '/admin/banners' },
          { label: isEdit ? 'Edit' : 'New' }
        ]}
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mt-6 mb-10">
        <div>
          <Link
            to="/admin/banners"
            className="group inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] font-semibold text-obsidian-400 hover:text-gold-500 transition-colors mb-4"
          >
            <ArrowLeft size={12} className="group-hover:-translate-x-1 transition-transform" />
            Back to Banners
          </Link>
          <p className="eyebrow mb-3">Catalog</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            {isEdit ? 'Edit ' : 'New '}
            <span className="text-gradient-gold italic font-normal">Banner</span>
          </h1>
          <p className="text-obsidian-400 mt-2">
            {isEdit ? 'Update banner details' : 'Add a promotional banner to the storefront'}
          </p>
        </div>

        <div className="hidden md:flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 shadow-gold-glow">
          <ImageIcon size={32} className="text-gold-400" strokeWidth={1.5} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Image */}
        <div className="glass-panel p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

          <h2 className="font-serif text-xl text-obsidian-50 mb-6">
            Banner <span className="text-gradient-gold italic font-normal">Image</span> *
          </h2>

          <ImageUpload
            folder="banners"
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

        {/* Placement */}
        <div className="glass-panel p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

          <h2 className="font-serif text-xl text-obsidian-50 mb-6">
            <span className="text-gradient-gold italic font-normal">Placement</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                Position *
              </label>
              <select
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                className="input-glass cursor-pointer"
              >
                {positions.map((p) => (
                  <option key={p.value} value={p.value} className="bg-obsidian-800">
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                Sort Order
              </label>
              <input
                type="number"
                value={formData.sortOrder}
                onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })}
                className="input-glass tabular-nums"
              />
              <p className="text-xs text-obsidian-500 mt-2">Lower numbers appear first</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="glass-panel p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

          <h2 className="font-serif text-xl text-obsidian-50 mb-6">
            Banner <span className="text-gradient-gold italic font-normal">Content</span>
          </h2>

          <div className="space-y-5">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                Title
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., New Season Collection"
                className="input-glass"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                Subtitle
              </label>
              <input
                type="text"
                value={formData.subtitle}
                onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                placeholder="e.g., Discover Timeless Elegance"
                className="input-glass"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="input-glass resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                  Link URL
                </label>
                <input
                  type="text"
                  value={formData.link}
                  onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                  placeholder="/products"
                  className="input-glass"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                  Button Text
                </label>
                <input
                  type="text"
                  value={formData.buttonText}
                  onChange={(e) => setFormData({ ...formData, buttonText: e.target.value })}
                  placeholder="Shop Now"
                  className="input-glass"
                />
              </div>
            </div>
          </div>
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
              <p className="text-sm font-medium text-obsidian-100">Active</p>
              <p className="text-xs text-obsidian-500 mt-0.5">
                Inactive banners are hidden from the storefront
              </p>
            </div>
          </label>
        </div>

        {/* Actions */}
        <div className="glass-panel p-6 flex flex-col sm:flex-row justify-end gap-3 sticky bottom-6 z-10">
          <button
            type="button"
            onClick={() => navigate('/admin/banners')}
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
                {isEdit ? 'Update Banner' : 'Create Banner'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminBannerForm;