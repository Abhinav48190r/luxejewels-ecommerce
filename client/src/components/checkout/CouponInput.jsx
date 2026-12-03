import { useState, useEffect } from 'react';
import { Tag, X, Check, Sparkles, Copy } from 'lucide-react';
import { couponService } from '../../services/couponService';
import toast from 'react-hot-toast';

const CouponInput = ({ subtotal, onCouponApplied }) => {
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [loading, setLoading] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(true);

  useEffect(() => { loadAvailableCoupons(); }, []);

  const loadAvailableCoupons = async () => {
    try {
      const response = await couponService.getAvailableCoupons();
      if (response.success) setAvailableCoupons(response.data);
    } catch {
      // silent
    }
  };

  const applyCouponByCode = async (code) => {
    if (!code?.trim()) return;
    setLoading(true);
    try {
      const response = await couponService.validateCoupon(code.trim().toUpperCase(), subtotal);
      if (response.success) {
        setAppliedCoupon(response.data.coupon);
        setCouponCode(response.data.coupon.code);
        // pass the code + server totals so checkout shows (and the order uses) exactly this
        onCouponApplied(response.data.discount, response.data.coupon.code, response.data.totals);
        setShowSuggestions(false);
        toast.success(`Coupon applied — save ₹${Math.round(response.data.discount).toLocaleString('en-IN')}${response.data.note ? ` (${response.data.note})` : ''}`);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid coupon');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => applyCouponByCode(couponCode);

  const handleRemove = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    onCouponApplied(0, '', null);
    setShowSuggestions(true);
    toast.success('Coupon removed');
  };

  // Coupons reduce making charges only; the exact saving is worked out by the server on apply.
  const calculateSavings = (coupon) => {
    if (coupon.discountType === 'PERCENTAGE') {
      const cap = coupon.maximumDiscount ? parseFloat(coupon.maximumDiscount) : null;
      return cap ? Math.round(cap) : Math.round(parseFloat(coupon.discountValue));
    }
    return Math.round(parseFloat(coupon.discountValue));
  };

  const isEligible = (coupon) => {
    const min = coupon.minimumOrderAmount ? parseFloat(coupon.minimumOrderAmount) : 0;
    return subtotal >= min;
  };

  // ============================================
  // APPLIED STATE — Glass + jade glow
  // ============================================
  if (appliedCoupon) {
    return (
      <div className="glass-card p-5 border-l-2 !border-l-jade-400 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-jade-400/50 to-transparent" />

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-jade-500/15 border border-jade-400/40 flex items-center justify-center flex-shrink-0 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
              <Check size={18} className="text-jade-400" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <code className="font-mono text-base font-bold text-obsidian-50 tracking-wider">
                  {appliedCoupon.code}
                </code>
                <span className="badge-jade">
                  Applied
                </span>
              </div>
              <p className="text-sm text-obsidian-400 mt-1">
                {appliedCoupon.discountType === 'PERCENTAGE'
                  ? `${parseFloat(appliedCoupon.discountValue)}% off`
                  : `₹${parseFloat(appliedCoupon.discountValue)} off`}
                {appliedCoupon.maximumDiscount &&
                  ` · up to ₹${parseFloat(appliedCoupon.maximumDiscount).toLocaleString('en-IN')}`}
              </p>
            </div>
          </div>
          <button
            onClick={handleRemove}
            className="w-9 h-9 rounded-full flex items-center justify-center text-obsidian-400 hover:text-ruby-400 hover:bg-ruby-500/10 transition-colors flex-shrink-0"
            title="Remove"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    );
  }

  // ============================================
  // INPUT + SUGGESTIONS
  // ============================================
  return (
    <div className="space-y-6">
      {/* Manual entry */}
      <div>
        <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
          Have a code?
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && handleApply()}
            placeholder="ENTER CODE"
            className="input-glass flex-1 font-mono uppercase tracking-wider"
          />
          <button
            onClick={handleApply}
            disabled={loading || !couponCode.trim()}
            className="btn-liquid-gold !px-6 !py-3 !text-xs"
          >
            {loading ? '...' : 'Apply'}
          </button>
        </div>
      </div>

      {/* Suggestions */}
      {showSuggestions && availableCoupons.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Sparkles size={14} className="text-gold-400" strokeWidth={1.75} />
            <p className="text-[10px] uppercase tracking-[0.24em] font-semibold text-gold-400/80">
              Available Offers
            </p>
          </div>

          <div className="space-y-3">
            {availableCoupons.map((coupon) => {
              const eligible = isEligible(coupon);
              const savings = eligible ? calculateSavings(coupon) : 0;

              return (
                <button
                  key={coupon.id}
                  onClick={() => eligible && applyCouponByCode(coupon.code)}
                  disabled={!eligible}
                  className={`relative w-full text-left p-4 rounded-2xl transition-all duration-300 overflow-hidden group border ${
                    eligible
                      ? 'bg-white/[0.03] border-white/10 hover:border-gold-400/40 hover:bg-gold-400/5 cursor-pointer'
                      : 'bg-white/[0.01] border-white/5 opacity-50 cursor-not-allowed'
                  }`}
                >
                  {/* Top gold shimmer on hover */}
                  {eligible && (
                    <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/0 to-transparent group-hover:via-gold-400/60 transition-all duration-500" />
                  )}

                  <div className="flex items-center gap-4">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${
                        eligible
                          ? 'bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 shadow-gold-glow'
                          : 'bg-white/5 border border-white/8'
                      }`}
                    >
                      <Tag
                        size={16}
                        className={eligible ? 'text-gold-400' : 'text-obsidian-500'}
                        strokeWidth={1.75}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <code className="font-mono font-bold text-sm text-obsidian-50 tracking-wider">
                          {coupon.code}
                        </code>
                        {eligible && savings > 0 && (
                          <span className="badge-jade !py-0.5">
                            {coupon.discountType === 'PERCENTAGE' && !coupon.maximumDiscount
                              ? `${savings}% off making`
                              : `Up to ₹${savings.toLocaleString('en-IN')} off making`}
                          </span>
                        )}
                      </div>
                      <p className={`text-xs mt-1.5 ${eligible ? 'text-obsidian-300' : 'text-obsidian-500'}`}>
                        {coupon.discountType === 'PERCENTAGE'
                          ? `${parseFloat(coupon.discountValue)}% off making${
                              coupon.maximumDiscount
                                ? ` up to ₹${parseFloat(coupon.maximumDiscount).toLocaleString('en-IN')}`
                                : ''
                            }`
                          : `₹${parseFloat(coupon.discountValue).toLocaleString('en-IN')} off`}
                      </p>
                      {coupon.minimumOrderAmount && (
                        <p
                          className={`text-[10px] mt-1 ${
                            eligible ? 'text-obsidian-500' : 'text-ruby-400 font-medium'
                          }`}
                        >
                          {eligible
                            ? `Min. order ₹${parseFloat(coupon.minimumOrderAmount).toLocaleString('en-IN')}`
                            : `Add ₹${(
                                Math.ceil(parseFloat(coupon.minimumOrderAmount) - subtotal)
                              ).toLocaleString('en-IN')} more to unlock`}
                        </p>
                      )}
                    </div>

                    {eligible && (
                      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] font-semibold text-gold-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                        <Copy size={11} />
                        Apply
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <p className="text-[10px] text-center text-obsidian-500 mt-4">
            One coupon per order
          </p>
        </div>
      )}
    </div>
  );
};

export default CouponInput;