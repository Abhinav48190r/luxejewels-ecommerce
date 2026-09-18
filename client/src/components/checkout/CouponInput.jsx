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
      // Silent fail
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
        onCouponApplied(response.data.discount);
        setShowSuggestions(false);
        toast.success(`Coupon applied — save ₹${response.data.discount.toLocaleString('en-IN')}`);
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
    onCouponApplied(0);
    setShowSuggestions(true);
    toast.success('Coupon removed');
  };

  const calculateSavings = (coupon) => {
    if (coupon.discountType === 'PERCENTAGE') {
      let d = (subtotal * parseFloat(coupon.discountValue)) / 100;
      if (coupon.maximumDiscount) d = Math.min(d, parseFloat(coupon.maximumDiscount));
      return Math.round(d);
    }
    return Math.round(parseFloat(coupon.discountValue));
  };

  const isEligible = (coupon) => {
    const min = coupon.minimumOrderAmount ? parseFloat(coupon.minimumOrderAmount) : 0;
    return subtotal >= min;
  };

  // ============================================
  // APPLIED STATE
  // ============================================
  if (appliedCoupon) {
    return (
      <div className="flex items-center justify-between p-5 bg-sage-100/60 border-l-2 border-sage-500">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-sage-500 flex items-center justify-center flex-shrink-0">
            <Check size={18} className="text-white" strokeWidth={2.5} />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <code className="font-mono text-base font-bold text-ink-900 tracking-wider">
                {appliedCoupon.code}
              </code>
              <span className="text-[9px] bg-sage-500 text-white px-2 py-0.5 uppercase tracking-[0.15em] font-semibold">
                Applied
              </span>
            </div>
            <p className="text-sm text-taupe-600 mt-1">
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
          className="p-2 text-taupe-500 hover:text-blush-500 hover:bg-blush-100/40 transition-colors"
          title="Remove"
        >
          <X size={16} />
        </button>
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
        <label className="label-lux">Have a code?</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && handleApply()}
            placeholder="Enter code"
            className="flex-1 input-lux font-mono uppercase tracking-wider"
          />
          <button
            onClick={handleApply}
            disabled={loading || !couponCode.trim()}
            className="px-6 bg-ink-900 text-ivory-100 text-xs uppercase tracking-[0.15em] font-semibold
                       hover:bg-ink-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? '...' : 'Apply'}
          </button>
        </div>
      </div>

      {/* Suggestions */}
      {showSuggestions && availableCoupons.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Sparkles size={14} className="text-gold-500" strokeWidth={1.75} />
            <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-taupe-500">
              Available Offers
            </p>
          </div>

          <div className="space-y-2.5">
            {availableCoupons.map((coupon) => {
              const eligible = isEligible(coupon);
              const savings = eligible ? calculateSavings(coupon) : 0;

              return (
                <button
                  key={coupon.id}
                  onClick={() => eligible && applyCouponByCode(coupon.code)}
                  disabled={!eligible}
                  className={`w-full text-left p-4 transition-all relative overflow-hidden group border ${
                    eligible
                      ? 'bg-white border-taupe-200 hover:border-gold-500 cursor-pointer'
                      : 'bg-ivory-100 border-taupe-100 opacity-70 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 flex items-center justify-center flex-shrink-0 transition-colors ${
                      eligible ? 'bg-gold-500' : 'bg-taupe-300'
                    }`}>
                      <Tag size={16} className="text-white" strokeWidth={1.75} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <code className="font-mono font-bold text-sm text-ink-900 tracking-wider">
                          {coupon.code}
                        </code>
                        {eligible && savings > 0 && (
                          <span className="text-[9px] bg-sage-100 text-sage-600 px-2 py-0.5 uppercase tracking-[0.15em] font-semibold">
                            Save ₹{savings.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                      <p className={`text-xs mt-1 ${eligible ? 'text-taupe-600' : 'text-taupe-400'}`}>
                        {coupon.discountType === 'PERCENTAGE'
                          ? `${parseFloat(coupon.discountValue)}% off${coupon.maximumDiscount
                              ? ` up to ₹${parseFloat(coupon.maximumDiscount).toLocaleString('en-IN')}`
                              : ''
                            }`
                          : `₹${parseFloat(coupon.discountValue).toLocaleString('en-IN')} off`}
                      </p>
                      {coupon.minimumOrderAmount && (
                        <p className={`text-[10px] mt-1 ${
                          eligible ? 'text-taupe-500' : 'text-blush-500 font-medium'
                        }`}>
                          {eligible
                            ? `Min. order ₹${parseFloat(coupon.minimumOrderAmount).toLocaleString('en-IN')}`
                            : `Add ₹${(parseFloat(coupon.minimumOrderAmount) - subtotal).toLocaleString('en-IN')} more to unlock`}
                        </p>
                      )}
                    </div>

                    {eligible && (
                      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] font-semibold text-gold-600 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                        <Copy size={11} />
                        Apply
                      </div>
                    )}
                  </div>

                  {/* Ticket notches */}
                  <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 bg-ivory-100 rounded-full" />
                  <div className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 bg-ivory-100 rounded-full" />
                </button>
              );
            })}
          </div>

          <p className="text-[10px] text-center text-taupe-400 mt-4">
            One coupon per order
          </p>
        </div>
      )}
    </div>
  );
};

export default CouponInput;