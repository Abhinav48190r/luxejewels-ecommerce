import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import Breadcrumb from '../../components/common/Breadcrumb';
import { ArrowLeft, Check, RefreshCw, Ticket } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminCouponForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    code: '',
    discountType: 'PERCENTAGE',
    discountValue: '',
    minimumOrderAmount: '',
    maximumDiscount: '',
    startDate: new Date().toISOString().split('T')[0],
    expiryDate: '',
    usageLimit: 100,
    perUserLimit: '',
    isActive: true,
  });

  useEffect(() => {
    if (isEdit) loadCoupon();
    else {
      // default expiry = +1 month
      const nextMonth = new Date();
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      setFormData((f) => ({ ...f, expiryDate: nextMonth.toISOString().split('T')[0] }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadCoupon = async () => {
    try {
      setLoading(true);
      const response = await adminService.getCoupons();
      if (response.success) {
        const coupon = response.data.find((c) => c.id === id);
        if (coupon) {
          setFormData({
            code: coupon.code,
            discountType: coupon.discountType,
            discountValue: coupon.discountValue,
            minimumOrderAmount: coupon.minimumOrderAmount || '',
            maximumDiscount: coupon.maximumDiscount || '',
            startDate: new Date(coupon.startDate).toISOString().split('T')[0],
            expiryDate: new Date(coupon.expiryDate).toISOString().split('T')[0],
            usageLimit: coupon.usageLimit,
            perUserLimit: coupon.perUserLimit ?? '',
            isActive: coupon.isActive,
          });
        } else {
          toast.error('Coupon not found');
          navigate('/admin/coupons');
        }
      }
    } catch (error) {
      toast.error('Failed to load coupon');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (!formData.code.trim()) {
        toast.error('Coupon code is required');
        setSaving(false);
        return;
      }
      if (!formData.discountValue || parseFloat(formData.discountValue) <= 0) {
        toast.error('Valid discount value required');
        setSaving(false);
        return;
      }
      if (!formData.expiryDate) {
        toast.error('Expiry date is required');
        setSaving(false);
        return;
      }
      const stop = (msg) => { toast.error(msg); setSaving(false); };
      const val = parseFloat(formData.discountValue);
      if (formData.discountType === 'PERCENTAGE' && val > 100) return stop('A percentage discount cannot be more than 100%');
      if (formData.startDate && formData.expiryDate < formData.startDate) return stop('The expiry date must be on or after the start date');
      const limit = String(formData.usageLimit ?? '').trim();
      if (!/^[0-9]+$/.test(limit) || parseInt(limit, 10) < 1) return stop('Usage limit must be a whole number, 1 or more');
      const perUser = String(formData.perUserLimit ?? '').trim();
      if (perUser && (!/^[0-9]+$/.test(perUser) || parseInt(perUser, 10) < 1)) return stop('Uses per customer must be a whole number, 1 or more, or empty');
      for (const [k, label] of [['minimumOrderAmount', 'Minimum order'], ['maximumDiscount', 'Maximum discount']]) {
        if (formData[k] !== '' && formData[k] != null && !(parseFloat(formData[k]) >= 0)) return stop(`${label} must be 0 or more`);
      }

      const payload = {
        ...formData,
        code: formData.code.toUpperCase().trim(),
        discountValue: parseFloat(formData.discountValue),
        minimumOrderAmount: formData.minimumOrderAmount
          ? parseFloat(formData.minimumOrderAmount)
          : null,
        maximumDiscount: formData.maximumDiscount
          ? parseFloat(formData.maximumDiscount)
          : null,
        usageLimit: parseInt(String(formData.usageLimit).trim(), 10),
        perUserLimit: perUser ? parseInt(perUser, 10) : null,
      };

      const response = isEdit
        ? await adminService.updateCoupon(id, payload)
        : await adminService.createCoupon(payload);

      if (response.success) {
        toast.success(isEdit ? 'Coupon updated' : 'Coupon created');
        navigate('/admin/coupons');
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
          { label: 'Coupons', link: '/admin/coupons' },
          { label: isEdit ? 'Edit' : 'New' },
        ]}
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mt-6 mb-10">
        <div>
          <Link
            to="/admin/coupons"
            className="group inline-flex items-center gap-2 min-h-[44px] text-xs uppercase tracking-[0.24em] font-semibold text-obsidian-400 hover:text-gold-500 transition-colors mb-4"
          >
            <ArrowLeft size={12} className="group-hover:-translate-x-1 transition-transform" />
            Back to Coupons
          </Link>
          <p className="eyebrow mb-3">Promotions</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            {isEdit ? 'Edit ' : 'New '}
            <span className="text-gradient-gold">Coupon</span>
          </h1>
          <p className="text-obsidian-400 mt-2">
            {isEdit ? 'Update coupon details' : 'Create a discount code for your customers'}
          </p>
        </div>

        <div className="hidden md:flex items-center justify-center w-20 h-20 rounded-2xl bg-gold-500/10 border border-gold-400/30 shadow-gold-glow">
          <Ticket size={32} className="text-gold-400" strokeWidth={1.5} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* COUPON DETAILS */}
        <div className="glass-card p-4 text-sm text-obsidian-300 border-l-2 !border-l-gold-400" role="note">
          Coupons reduce the <b className="text-obsidian-100">making charges only</b> — never the metal or stone value — and never below the minimum margin set in the Master Panel. A "20%" coupon means 20% off the making charges of the cart.
        </div>

        <FormSection title="Coupon Details">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <Label>Coupon Code *</Label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) =>
                  setFormData({ ...formData, code: e.target.value.toUpperCase() })
                }
                placeholder="SAVE20"
                className="input-glass font-mono tracking-wider"
                required
                autoFocus
              />
            </div>

            <div>
              <Label>Discount Type *</Label>
              <select
                value={formData.discountType}
                onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                className="input-glass cursor-pointer"
              >
                <option value="PERCENTAGE" className="bg-obsidian-800">
                  Percentage of making charges (%)
                </option>
                <option value="FIXED" className="bg-obsidian-800">
                  Fixed amount off making charges (₹)
                </option>
              </select>
            </div>

            <div>
              <Label>Discount Value *</Label>
              <input
                type="number"
                value={formData.discountValue}
                onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                placeholder={formData.discountType === 'PERCENTAGE' ? 'e.g., 20' : 'e.g., 500'}
                className="input-glass tabular-nums"
                required
                step="0.01"
                min="0"
                max={formData.discountType === 'PERCENTAGE' ? 100 : undefined}
              />
            </div>

            <div>
              <Label>Usage Limit</Label>
              <input
                type="number"
                value={formData.usageLimit}
                onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
                placeholder="100"
                className="input-glass tabular-nums"
                min="1"
              />
              <p className="text-xs text-obsidian-500 mt-2">
                Maximum number of times this code can be used
              </p>
            </div>

            <div>
              <Label>Uses per customer</Label>
              <input
                type="number"
                value={formData.perUserLimit}
                onChange={(e) => setFormData({ ...formData, perUserLimit: e.target.value })}
                placeholder="No limit"
                className="input-glass tabular-nums"
                min="1"
                aria-describedby="per-user-hint"
              />
              <p id="per-user-hint" className="text-xs text-obsidian-500 mt-2">
                How many orders one customer can use it on. Leave empty for no limit; 1 for a welcome code.
              </p>
            </div>

            <div>
              <Label>Minimum Order (₹)</Label>
              <input
                type="number"
                value={formData.minimumOrderAmount}
                onChange={(e) =>
                  setFormData({ ...formData, minimumOrderAmount: e.target.value })
                }
                placeholder="Leave empty for no minimum"
                className="input-glass tabular-nums"
                step="0.01"
                min="0"
              />
            </div>

            <div>
              <Label>Maximum Discount (₹)</Label>
              <input
                type="number"
                value={formData.maximumDiscount}
                onChange={(e) =>
                  setFormData({ ...formData, maximumDiscount: e.target.value })
                }
                placeholder="Cap for percentage discounts"
                className="input-glass tabular-nums"
                step="0.01"
                min="0"
              />
            </div>
          </div>
        </FormSection>

        {/* VALIDITY */}
        <FormSection title="Validity Period">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <Label>Start Date *</Label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="input-glass"
                required
              />
            </div>
            <div>
              <Label>Expiry Date *</Label>
              <input
                type="date"
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                className="input-glass"
                required
                min={formData.startDate}
              />
            </div>
          </div>
        </FormSection>

        {/* STATUS */}
        <FormSection title="Status">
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
              <p className="text-sm font-medium text-obsidian-100">
                Active
              </p>
              <p className="text-xs text-obsidian-500 mt-0.5">
                Inactive coupons cannot be applied at checkout
              </p>
            </div>
          </label>
        </FormSection>

        {/* ACTIONS */}
        <div className="glass-panel p-6 flex flex-col sm:flex-row justify-end gap-3 sticky bottom-6 z-10">
          <button
            type="button"
            onClick={() => navigate('/admin/coupons')}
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
                {isEdit ? 'Update Coupon' : 'Create Coupon'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

// ============================================
// HELPERS
// ============================================
const FormSection = ({ title, children }) => (
  <div className="glass-panel p-6 lg:p-8 relative overflow-hidden">
    <div className="absolute top-0 left-0 right-0 h-px hidden" />
    <h2 className="font-serif text-xl text-obsidian-50 mb-6">{title}</h2>
    {children}
  </div>
);

const Label = ({ children }) => (
  <label className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
    {children}
  </label>
);

export default AdminCouponForm;