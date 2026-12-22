import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import ImageUpload from '../../components/common/ImageUpload';
import Breadcrumb from '../../components/common/Breadcrumb';
import { ArrowLeft, Check, RefreshCw, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import { pricingEngineService } from '../../services/pricingEngineService';
import { storeCategoryFor, isRuleCategory } from '@luxe/shared/storeCategory';

const AdminCategoryForm = () => {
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
    isActive: true,
    rule: false,
    gender: '',
    occasion: '',
    parentId: ''
  });
  const [all, setAll] = useState([]);
  const [M, setM] = useState(null);
  useEffect(() => {
    adminService.getCategories().then((r) => setAll(r.data?.categories || r.data || [])).catch(() => {});
    pricingEngineService.getMaster().then((m) => setM(m.data.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (isEdit) loadCategory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadCategory = async () => {
    try {
      setLoading(true);
      const response = await adminService.getCategories();
      if (response.success) {
        const cat = response.data.find((c) => c.id === id);
        if (cat) {
          setFormData({
            name: cat.name || '',
            description: cat.description || '',
            image: cat.image || '',
            publicId: cat.publicId || '',
            isActive: cat.isActive !== false,
            rule: isRuleCategory(cat),
            gender: cat.gender || '',
            occasion: cat.occasion || '',
            parentId: cat.parentId || ''
          });
        } else {
          toast.error('Category not found');
          navigate('/admin/categories');
        }
      }
    } catch (error) {
      toast.error('Failed to load category');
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
        isActive: formData.isActive,
        gender: formData.rule ? formData.gender || null : null,
        occasion: formData.rule ? formData.occasion || null : null,
        parentId: formData.rule ? formData.parentId || null : null
      };
      if (formData.rule && !payload.gender && !payload.occasion) {
        toast.error('Pick who it is for or an occasion');
        setSaving(false);
        return;
      }

      const response = isEdit
        ? await adminService.updateCategory(id, payload)
        : await adminService.createCategory(payload);

      if (response.success) {
        toast.success(isEdit ? 'Category updated' : 'Category created');
        navigate('/admin/categories');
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
          { label: 'Categories', link: '/admin/categories' },
          { label: isEdit ? 'Edit' : 'New' }
        ]}
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mt-6 mb-10">
        <div>
          <Link
            to="/admin/categories"
            className="group inline-flex items-center gap-2 min-h-[44px] text-xs uppercase tracking-[0.24em] font-semibold text-obsidian-400 hover:text-gold-500 transition-colors mb-4"
          >
            <ArrowLeft size={12} className="group-hover:-translate-x-1 transition-transform" />
            Back to Categories
          </Link>
          <p className="eyebrow mb-3">Catalog</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            {isEdit ? 'Edit ' : 'New '}
            <span className="text-gradient-gold">Category</span>
          </h1>
          <p className="text-obsidian-400 mt-2">
            {isEdit ? 'Update category details' : 'Create a category to organize products'}
          </p>
        </div>

        <div className="hidden md:flex items-center justify-center w-20 h-20 rounded-2xl bg-gold-500/10 border border-gold-400/30 shadow-gold-glow">
          <Tag size={32} className="text-gold-400" strokeWidth={1.5} />
        </div>
      </div>

      {/* Form — Full width, no modal */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info Section */}
        <div className="glass-panel p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px hidden" />

          <h2 className="font-serif text-xl text-obsidian-50 mb-6">
            Basic <span className="text-gradient-gold">Information</span>
          </h2>

          <div className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                Category Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Rings, Necklaces, Earrings"
                className="input-glass"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                placeholder="Briefly describe this category..."
                className="input-glass resize-none"
              />
            </div>
          </div>
        </div>


        {/* What it lists */}
        <div className="glass-panel p-6 lg:p-8">
          <h2 className="font-serif text-xl text-obsidian-50 mb-1">What it lists</h2>
          <p className="text-xs text-obsidian-400 mb-4">A product goes into a category by its jewellery type. A rule category gathers products from all types instead.</p>
          <div className="grid sm:grid-cols-2 gap-3" role="radiogroup" aria-label="What it lists">
            {[[false, 'Its jewellery types', 'Products whose jewellery type is shown here.'], [true, 'Products matching a rule', "e.g. everything for men, or every engagement piece."]].map(([v, label, text]) => (
              <label key={label} className={`px-3 py-2.5 rounded-lg border cursor-pointer ${formData.rule === v ? 'border-gold-400 bg-gold-400/10' : 'border-white/10 hover:border-white/25'}`}>
                <span className="flex items-center gap-2 text-sm font-semibold text-obsidian-50">
                  <input type="radio" name="lists" className="w-4 h-4 accent-gold-600" checked={formData.rule === v} onChange={() => setFormData({ ...formData, rule: v })} /> {label}
                </span>
                <span className="block text-xs text-obsidian-400 mt-0.5 pl-6">{text}</span>
              </label>
            ))}
          </div>
          {!formData.rule && M && (() => {
            const here = M.cats.filter((c) => { const s = storeCategoryFor(c, all); return s && s.id === id; });
            return <p className="text-xs text-obsidian-400 mt-3">{isEdit ? (here.length ? `Jewellery types shown here: ${here.map((c) => c.name).join(', ')}.` : 'No jewellery type is shown here yet. Pick this category on a type in Master Panel, Jewellery types.') : 'After saving, pick this category on a jewellery type in Master Panel, Jewellery types.'}</p>;
          })()}
          {formData.rule && (
            <div className="grid sm:grid-cols-3 gap-4 mt-4">
              <label className="flex flex-col gap-1"><span className="text-xs font-medium text-obsidian-300">For</span>
                <select className="input-glass" value={formData.gender} onChange={(e) => setFormData({ ...formData, gender: e.target.value })}>
                  <option value="">Anyone</option>{((M && M.lists && M.lists.genders) || []).map((g) => <option key={g} value={g}>{g}</option>)}
                </select></label>
              <label className="flex flex-col gap-1"><span className="text-xs font-medium text-obsidian-300">Occasion</span>
                <select className="input-glass" value={formData.occasion} onChange={(e) => setFormData({ ...formData, occasion: e.target.value })}>
                  <option value="">Any occasion</option>{((M && M.lists && M.lists.occasions) || []).map((o) => <option key={o} value={o}>{o}</option>)}
                </select></label>
              <label className="flex flex-col gap-1"><span className="text-xs font-medium text-obsidian-300">Only inside</span>
                <select className="input-glass" value={formData.parentId} onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}>
                  <option value="">All jewellery</option>{all.filter((c) => c.id !== id && !isRuleCategory(c)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select></label>
            </div>
          )}
        </div>

        {/* Image Section */}
        <div className="glass-panel p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px hidden" />

          <h2 className="font-serif text-xl text-obsidian-50 mb-6">
            Category <span className="text-gradient-gold">Image</span>
          </h2>

          <ImageUpload
            folder="categories"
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

        {/* Status Section */}
        <div className="glass-panel p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px hidden" />

          <h2 className="font-serif text-xl text-obsidian-50 mb-6">
            Status
          </h2>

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
                When inactive, this category won't be visible to customers
              </p>
            </div>
          </label>
        </div>

        {/* Actions — sticky bottom */}
        <div className="glass-panel p-6 flex flex-col sm:flex-row justify-end gap-3 sticky bottom-6 z-10">
          <button
            type="button"
            onClick={() => navigate('/admin/categories')}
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
                {isEdit ? 'Update Category' : 'Create Category'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminCategoryForm;