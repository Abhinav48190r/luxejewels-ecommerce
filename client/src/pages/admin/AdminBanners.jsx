import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { uploadService } from '../../services/uploadService';
import { bannerService } from '../../services/bannerService';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import { Plus, Edit, Trash2, Image as ImageIcon, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminBanners = () => {
  const navigate = useNavigate();
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    loadBanners();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadBanners = async () => {
    try {
      setLoading(true);
      const data = await bannerService.getAllBanners();
      if (data.success) setBanners(data.data);
      else toast.error(data.message || 'Failed to load banners');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load banners');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this banner? Its image and text will be removed for good.')) return;
    try {
      const data = await bannerService.deleteBanner(id);
      if (data.success) {
        toast.success('Banner deleted');
        loadBanners();
      } else toast.error(data.message || 'Failed to delete banner');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete banner');
    }
  };

  const handleToggleActive = async (banner) => {
    try {
      const data = await bannerService.updateBanner(banner.id, { isActive: !banner.isActive });
      if (data.success) {
        toast.success(banner.isActive ? 'Banner hidden' : 'Banner live');
        loadBanners();
      } else toast.error(data.message || 'Failed to update');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update');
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
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="eyebrow mb-3">Catalog</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Ban<span className="text-gradient-gold italic font-normal">ners</span>
          </h1>
          <p className="text-obsidian-400 mt-2 tabular-nums">
            {banners.length} banner{banners.length !== 1 ? 's' : ''} · Manage homepage and promotional images
          </p>
        </div>
        <button
          onClick={() => navigate('/admin/banners/new')}
          className="btn-liquid-gold self-start md:self-auto"
        >
          <Plus size={16} />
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
              onClick={() => navigate('/admin/banners/new')}
              className="btn-liquid-gold inline-flex"
            >
              <Plus size={16} />
              Add Banner
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {banners.map((banner) => (
            <div key={banner.id} className="group glass-card overflow-hidden !p-0">
              <div className="relative aspect-video bg-obsidian-800 overflow-hidden">
                {banner.image ? (
                  <img
                    src={uploadService.getOptimizedUrl(banner.image, 600)}
                    alt={banner.title || 'Banner'}
                    className="w-full h-full object-cover opacity-90 group-hover:opacity-75 group-hover:scale-105 transition-all duration-700"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon size={40} className="text-gold-400/30" />
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/80 via-transparent to-transparent pointer-events-none" />

                <span className="absolute top-3 left-3 badge-gold">
                  {banner.position === 'HERO' ? 'Home page' : `${banner.position} · not shown`}
                </span>

                <span
                  className={`absolute top-3 right-3 ${
                    banner.isActive ? 'badge-jade' : 'badge-ruby'
                  }`}
                >
                  {banner.isActive ? <Eye size={10} /> : <EyeOff size={10} />}
                  {banner.isActive ? 'Active' : 'Hidden'}
                </span>
              </div>

              <div className="p-5">
                <h3 className="font-serif text-lg text-obsidian-50 mb-1 truncate">
                  {banner.title || 'Untitled'}
                </h3>
                <p className="text-xs text-obsidian-400 mt-1 truncate">
                  {banner.subtitle || banner.link || 'No subtitle'}
                </p>

                <div className="flex gap-2 mt-4 pt-4 border-t border-obsidian-700/30">
                  <button
                    onClick={() => navigate(`/admin/banners/${banner.id}/edit`)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[10px] uppercase tracking-[0.2em] font-semibold text-obsidian-300 hover:text-gold-500 hover:bg-gold-400/5 rounded-lg transition-colors"
                  >
                    <Edit size={12} />
                    Edit
                  </button>
                  <button
                    onClick={() => handleToggleActive(banner)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[10px] uppercase tracking-[0.2em] font-semibold rounded-lg transition-colors ${
                      banner.isActive
                        ? 'text-obsidian-300 hover:text-gold-500 hover:bg-gold-400/5'
                        : 'text-jade-400 hover:bg-jade-500/5'
                    }`}
                  >
                    {banner.isActive ? (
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
                    onClick={() => handleDelete(banner.id)}
                    aria-label={`Delete banner ${banner.title || ""}`}
                    title="Delete"
                    className="p-2 rounded-lg text-obsidian-400 hover:text-ruby-400 hover:bg-ruby-500/10 transition-colors"
                  >
                    <Trash2 size={14} />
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

export default AdminBanners;