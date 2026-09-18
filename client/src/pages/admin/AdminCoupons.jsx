import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import {
  Plus, Edit, Trash2, Ticket, Percent, IndianRupee, Search, Check
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminCoupons = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const [formData, setFormData] = useState({
    code: '',
    discountType: 'PERCENTAGE',
    discountValue: '',
    minimumOrderAmount: '',
    maximumDiscount: '',
    startDate: new Date().toISOString().split('T')[0],
    expiryDate: '',
    usageLimit: 100,
    isActive: true
  });

  useEffect(() => { loadCoupons(); }, []);

  const loadCoupons = async () => {
    try {
      setLoading(true);
      const response = await adminService.getCoupons();
      if (response.success) setCoupons(response.data);
    } catch (error) {
      toast.error('Failed to load coupons');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    setFormData({
      code: '',
      discountType: 'PERCENTAGE',
      discountValue: '',
      minimumOrderAmount: '',
      maximumDiscount: '',
      startDate: new Date().toISOString().split('T')[0],
      expiryDate: nextMonth.toISOString().split('T')[0],
      usageLimit: 100,
      isActive: true
    });
    setEditingCoupon(null);
  };

  const handleAdd = () => { resetForm(); setShowModal(true); };

  const handleEdit = (coupon) => {
    setEditingCoupon(coupon);
    setFormData({
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minimumOrderAmount: coupon.minimumOrderAmount || '',
      maximumDiscount: coupon.maximumDiscount || '',
      startDate: new Date(coupon.startDate).toISOString().split('T')[0],
      expiryDate: new Date(coupon.expiryDate).toISOString().split('T')[0],
      usageLimit: coupon.usageLimit,
      isActive: coupon.isActive
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this coupon?')) return;
    try {
      const response = await adminService.deleteCoupon(id);
      if (response.success) {
        toast.success('Coupon deactivated');
        loadCoupons();
      }
    } catch (error) {
      toast.error('Failed to deactivate');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...formData,
        discountValue: parseFloat(formData.discountValue),
        minimumOrderAmount: formData.minimumOrderAmount ? parseFloat(formData.minimumOrderAmount) : null,
        maximumDiscount: formData.maximumDiscount ? parseFloat(formData.maximumDiscount) : null,
        usageLimit: parseInt(formData.usageLimit),
        code: formData.code.toUpperCase()
      };

      const response = editingCoupon
        ? await adminService.updateCoupon(editingCoupon.id, payload)
        : await adminService.createCoupon(payload);

      if (response.success) {
        toast.success(editingCoupon ? 'Coupon updated' : 'Coupon created');
        setShowModal(false);
        resetForm();
        loadCoupons();
      } else {
        toast.error(response.message || 'Operation failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setSaving(false);
    }
  };

  const filtered = coupons.filter((c) =>
    c.code.toLowerCase().includes(search.toLowerCase())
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
            Promotions
          </p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900">
            Coupons
          </h1>
          <p className="text-taupe-500 mt-2">
            {coupons.length} {coupons.length === 1 ? 'coupon' : 'coupons'} configured
          </p>
        </div>
        <button onClick={handleAdd} className="btn btn-primary self-start md:self-auto">
          <Plus size={16} />
          Create Coupon
        </button>
      </div>

      {/* Search */}
      <div className="bg-white p-5 mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-taupe-400" size={16} />
          <input
            type="text"
            placeholder="Search by code..."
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
          <Ticket size={48} className="text-taupe-300 mx-auto mb-6" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl text-ink-900 mb-3">No coupons yet</h2>
          <p className="text-taupe-500 mb-8">Create your first discount coupon to drive sales.</p>
          <button onClick={handleAdd} className="btn btn-primary inline-flex">
            <Plus size={16} />
            Create Coupon
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((coupon) => {
            const expired = new Date(coupon.expiryDate) < new Date();
            const usagePercent = coupon.usageLimit > 0
              ? Math.round((coupon.usedCount / coupon.usageLimit) * 100)
              : 0;

            return (
              <div key={coupon.id} className="bg-white p-6 relative overflow-hidden group hover:shadow-lux transition-all">
                {/* Status corner */}
                <div className={`absolute top-0 right-0 px-3 py-1 text-[9px] uppercase tracking-[0.2em] font-semibold ${
                  expired ? 'bg-taupe-500 text-white' :
                  coupon.isActive ? 'bg-sage-500 text-white' :
                  'bg-taupe-400 text-white'
                }`}>
                  {expired ? 'Expired' : coupon.isActive ? 'Active' : 'Inactive'}
                </div>

                {/* Code */}
                <div className="mb-6 mt-3">
                  <div className="flex items-center gap-2 mb-3">
                    <Ticket size={18} className="text-gold-500" strokeWidth={1.75} />
                    <code className="font-mono text-2xl text-ink-900 tracking-wider">
                      {coupon.code}
                    </code>
                  </div>

                  {/* Discount */}
                  <div className="flex items-baseline gap-2">
                    {coupon.discountType === 'PERCENTAGE' ? (
                      <>
                        <span className="font-serif text-4xl text-gold-600">
                          {parseFloat(coupon.discountValue)}
                        </span>
                        <span className="text-taupe-500">% off</span>
                      </>
                    ) : (
                      <>
                        <span className="font-serif text-4xl text-gold-600">
                          ₹{parseFloat(coupon.discountValue).toLocaleString('en-IN')}
                        </span>
                        <span className="text-taupe-500">off</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Details */}
                <div className="space-y-2 text-xs text-taupe-500 mb-5">
                  {coupon.minimumOrderAmount && (
                    <p>Min. order ₹{parseFloat(coupon.minimumOrderAmount).toLocaleString('en-IN')}</p>
                  )}
                  {coupon.maximumDiscount && (
                    <p>Max discount ₹{parseFloat(coupon.maximumDiscount).toLocaleString('en-IN')}</p>
                  )}
                  <p>Expires {new Date(coupon.expiryDate).toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short', year: 'numeric'
                  })}</p>
                </div>

                {/* Usage bar */}
                <div className="pt-5 border-t border-taupe-100">
                  <div className="flex justify-between text-[10px] uppercase tracking-[0.15em] text-taupe-500 mb-2">
                    <span>Used</span>
                    <span>{coupon.usedCount} / {coupon.usageLimit}</span>
                  </div>
                  <div className="h-1 bg-taupe-100 overflow-hidden">
                    <div
                      className="h-full bg-gold-500 transition-all"
                      style={{ width: `${Math.min(usagePercent, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-1 mt-5 pt-4 border-t border-taupe-100">
                  <button
                    onClick={() => handleEdit(coupon)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[10px] uppercase tracking-[0.15em] font-semibold text-taupe-600 hover:text-gold-600 transition-colors"
                  >
                    <Edit size={12} />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(coupon.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[10px] uppercase tracking-[0.15em] font-semibold text-taupe-600 hover:text-blush-500 transition-colors"
                  >
                    <Trash2 size={12} />
                    Disable
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingCoupon ? 'Edit Coupon' : 'Create Coupon'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-lux">Coupon Code *</label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="SAVE20"
                className="input-lux font-mono tracking-wider"
                required
              />
            </div>
            <div>
              <label className="label-lux">Discount Type *</label>
              <select
                value={formData.discountType}
                onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                className="input-lux bg-white"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="label-lux">Discount Value *</label>
              <input
                type="number"
                value={formData.discountValue}
                onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                className="input-lux"
                required
                step="0.01"
                min="0"
              />
            </div>
            <div>
              <label className="label-lux">Usage Limit</label>
              <input
                type="number"
                value={formData.usageLimit}
                onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
                className="input-lux"
                min="1"
              />
            </div>
            <div>
              <label className="label-lux">Min. Order (₹)</label>
              <input
                type="number"
                value={formData.minimumOrderAmount}
                onChange={(e) => setFormData({ ...formData, minimumOrderAmount: e.target.value })}
                className="input-lux"
                step="0.01"
                min="0"
              />
            </div>
            <div>
              <label className="label-lux">Max Discount (₹)</label>
              <input
                type="number"
                value={formData.maximumDiscount}
                onChange={(e) => setFormData({ ...formData, maximumDiscount: e.target.value })}
                className="input-lux"
                step="0.01"
                min="0"
              />
            </div>
            <div>
              <label className="label-lux">Start Date *</label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="input-lux"
                required
              />
            </div>
            <div>
              <label className="label-lux">Expiry Date *</label>
              <input
                type="date"
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                className="input-lux"
                required
              />
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <span className={`w-4 h-4 border flex items-center justify-center transition-colors ${
              formData.isActive ? 'border-gold-500 bg-gold-500' : 'border-taupe-300'
            }`}>
              {formData.isActive && <Check size={10} className="text-white" strokeWidth={3} />}
            </span>
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="hidden"
            />
            <span className="text-sm text-taupe-600">Active</span>
          </label>

          <div className="flex justify-end gap-3 pt-6 border-t border-taupe-200">
            <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? 'Saving...' : editingCoupon ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminCoupons;