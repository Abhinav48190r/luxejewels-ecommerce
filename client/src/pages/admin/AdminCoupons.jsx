import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import { Plus, Edit, Trash2, Ticket, Search } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminCoupons = () => {
  const navigate = useNavigate();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadCoupons();
  }, []);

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
          <p className="eyebrow mb-3">Promotions</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Cou<span className="text-gradient-gold italic font-normal">pons</span>
          </h1>
          <p className="text-obsidian-400 mt-2 tabular-nums">
            {coupons.length} {coupons.length === 1 ? 'coupon' : 'coupons'} configured
          </p>
        </div>
        <button
          onClick={() => navigate('/admin/coupons/new')}
          className="btn-liquid-gold self-start md:self-auto"
        >
          <Plus size={16} />
          Create Coupon
        </button>
      </div>

      {/* Search */}
      <div className="glass-panel p-5 mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-obsidian-500" size={16} />
          <input
            type="text"
            placeholder="Search by code..."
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
              <Ticket size={32} className="text-gold-400" strokeWidth={1.5} />
            </div>
          </div>
          <h2 className="font-serif text-2xl text-obsidian-50 mb-3">
            {search ? 'No matching coupons' : 'No coupons yet'}
          </h2>
          <p className="text-obsidian-400 mb-8">
            {search
              ? 'Try a different search.'
              : 'Create your first discount coupon to drive sales.'}
          </p>
          {!search && (
            <button
              onClick={() => navigate('/admin/coupons/new')}
              className="btn-liquid-gold inline-flex"
            >
              <Plus size={16} />
              Create Coupon
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((coupon) => {
            const expired = new Date(coupon.expiryDate) < new Date();
            const usagePercent =
              coupon.usageLimit > 0
                ? Math.round((coupon.usedCount / coupon.usageLimit) * 100)
                : 0;

            return (
              <div key={coupon.id} className="relative glass-card p-6 overflow-hidden">
                <div className="absolute top-5 right-5">
                  <span
                    className={
                      expired ? 'badge-ruby' : coupon.isActive ? 'badge-jade' : 'badge-gold'
                    }
                  >
                    {expired ? 'Expired' : coupon.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="mb-6 mt-1">
                  <div className="flex items-center gap-2 mb-3">
                    <Ticket size={18} className="text-gold-400" strokeWidth={1.75} />
                    <code className="font-mono text-2xl text-obsidian-50 tracking-wider">
                      {coupon.code}
                    </code>
                  </div>

                  <div className="flex items-baseline gap-2">
                    {coupon.discountType === 'PERCENTAGE' ? (
                      <>
                        <span className="font-serif text-4xl text-gradient-gold font-bold tabular-nums">
                          {parseFloat(coupon.discountValue)}
                        </span>
                        <span className="text-obsidian-400">% off</span>
                      </>
                    ) : (
                      <>
                        <span className="font-serif text-4xl text-gradient-gold font-bold tabular-nums">
                          ₹{parseFloat(coupon.discountValue).toLocaleString('en-IN')}
                        </span>
                        <span className="text-obsidian-400">off</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-2 text-xs text-obsidian-400 mb-5">
                  {coupon.minimumOrderAmount && (
                    <p className="tabular-nums">
                      Min. order ₹{parseFloat(coupon.minimumOrderAmount).toLocaleString('en-IN')}
                    </p>
                  )}
                  {coupon.maximumDiscount && (
                    <p className="tabular-nums">
                      Max discount ₹{parseFloat(coupon.maximumDiscount).toLocaleString('en-IN')}
                    </p>
                  )}
                  <p>
                    Expires{' '}
                    {new Date(coupon.expiryDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                <div className="pt-5 border-t border-obsidian-700/30">
                  <div className="flex justify-between text-[10px] uppercase tracking-[0.2em] text-obsidian-400 mb-2">
                    <span>Used</span>
                    <span className="tabular-nums">
                      {coupon.usedCount} / {coupon.usageLimit}
                    </span>
                  </div>
                  <div className="h-1 rounded-full bg-obsidian-700/30 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-gold-600 to-gold-400 shadow-gold-glow transition-all"
                      style={{ width: `${Math.min(usagePercent, 100)}%` }}
                    />
                  </div>
                </div>

                <div className="flex gap-1 mt-5 pt-4 border-t border-obsidian-700/30">
                  <button
                    onClick={() => navigate(`/admin/coupons/${coupon.id}/edit`)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[10px] uppercase tracking-[0.2em] font-semibold text-obsidian-300 hover:text-gold-500 hover:bg-gold-400/5 rounded-lg transition-colors"
                  >
                    <Edit size={12} />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(coupon.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[10px] uppercase tracking-[0.2em] font-semibold text-obsidian-300 hover:text-ruby-500 hover:bg-ruby-500/5 rounded-lg transition-colors"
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
    </div>
  );
};

export default AdminCoupons;