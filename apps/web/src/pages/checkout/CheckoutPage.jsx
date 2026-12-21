import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { INDIAN_STATES, EMPTY_DETAILS, validateDetails, toAddressPayload, tenDigitPhone } from '../../utils/address';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { orderService } from '../../services/orderService';
import { authService } from '../../services/authService';
import { payForOrder } from '../../utils/razorpay';
import { inr } from '../../utils/format';
import { bagDelivery, byDate } from '../../utils/delivery';
import { useStoreSettings } from '../../hooks/useStoreSettings';
import CouponInput from '../../components/checkout/CouponInput';
import PanSection, { EMPTY_PAN } from '../../components/checkout/PanSection';
import { panInputSchema, panRequired } from '@luxe/shared/pan';
import { couponService } from '../../services/couponService';
import Loader from '../../components/common/Loader';
import Breadcrumb from '../../components/common/Breadcrumb';
import { uploadService } from '../../services/uploadService';
import {
  CreditCard, MapPin, Loader2, CheckCircle, Plus, Lock, Check, Gift,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useSeo } from '../../hooks/useSeo';

// guest checkout draft (this tab only): { details, paymentMethod, pendingPay }
const DRAFT_KEY = 'luxe-checkout-draft';
const readDraft = () => { try { return JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null'); } catch { return null; } };
const writeDraft = (v) => { try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(v)); } catch { /* storage blocked */ } };
// gift choices survive the sign-in round trip (same tab only)
const GIFT_KEY = 'luxe-checkout-gift';
const GIFT_DEFAULT = { on: false, wrap: true, message: '', hidePrices: true };
const readGift = () => { try { return { ...GIFT_DEFAULT, ...JSON.parse(sessionStorage.getItem(GIFT_KEY) || '{}') }; } catch { return GIFT_DEFAULT; } };
const writeGift = (v) => { try { sessionStorage.setItem(GIFT_KEY, JSON.stringify(v)); } catch { /* storage blocked */ } };
const clearDraft = () => { try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* storage blocked */ } };
// a signed-in shopper's choices survive a reload (this tab only): { addressId, couponCode, paymentMethod }
const CHOICE_KEY = 'luxe-checkout-choice';
const readChoice = () => { try { return JSON.parse(sessionStorage.getItem(CHOICE_KEY) || 'null') || {}; } catch { return {}; } };
const writeChoice = (v) => { try { sessionStorage.setItem(CHOICE_KEY, JSON.stringify(v)); } catch { /* storage blocked */ } };
const clearChoice = () => { try { sessionStorage.removeItem(CHOICE_KEY); sessionStorage.removeItem(GIFT_KEY); } catch { /* storage blocked */ } };

const CheckoutPage = () => {
  useSeo({ title: 'Checkout', noindex: true });
  const { cart, loading, clearCart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState(() => (isAuthenticated && readChoice().paymentMethod) || 'RAZORPAY');
  const [couponCode, setCouponCode] = useState(() => (isAuthenticated && readChoice().couponCode) || '');
  const [pan, setPan] = useState(EMPTY_PAN);
  const [panErrors, setPanErrors] = useState({});
  const [gift, setGiftState] = useState(readGift);
  const draftTaken = useRef(false);
  const setGift = (patch) => setGiftState((g) => { const n = { ...g, ...patch }; writeGift(n); return n; });
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponTotals, setCouponTotals] = useState(null); // server totals with the coupon applied
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(isAuthenticated);
  const [addressError, setAddressError] = useState('');
  const { payment } = useStoreSettings();
  const placedRef = useRef(false); // an order exists now: don't bounce to the (now empty) cart

  // Guests fill contact + delivery details here and sign in only to pay.
  // The draft is kept for this tab so nothing is lost on the trip to the login page.
  const [details, setDetails] = useState(() => readDraft()?.details || EMPTY_DETAILS);
  const [detailErrors, setDetailErrors] = useState({});
  useEffect(() => { if (!isAuthenticated) writeDraft({ ...readDraft(), details, paymentMethod }); }, [details, paymentMethod, isAuthenticated]);
  useEffect(() => { if (!isAuthenticated) setLoadingAddresses(false); }, [isAuthenticated]);

  // remember the signed-in shopper's choices, so a reload doesn't lose them
  useEffect(() => {
    // before the addresses load there is no selection yet: keep the remembered one
    if (isAuthenticated && !placedRef.current) writeChoice({ ...readChoice(), couponCode, paymentMethod, ...(selectedAddress ? { addressId: selectedAddress.id } : {}) });
  }, [isAuthenticated, selectedAddress?.id, couponCode, paymentMethod]);

  // cart changed after a coupon was applied: re-check it on the server so totals stay exact
  const cartFinal = cart?.totals?.finalTotal;
  useEffect(() => {
    if (!couponCode) return;
    couponService.validateCoupon(couponCode)
      .then((r) => { if (r.success) { setCouponDiscount(r.data.discount || 0); setCouponTotals(r.data.totals || null); } })
      .catch(() => { setCouponCode(''); setCouponDiscount(0); setCouponTotals(null); });
  }, [cartFinal]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!loading && !loadingAddresses && cart.items.length === 0 && !placedRef.current) {
      navigate('/cart');
    }
  }, [loading, loadingAddresses, cart.items.length, navigate]);

  // keep the chosen method valid for the store's payment settings and this bag's total
  // (a remembered COD choice must not survive a bag that is now over the cash limit)
  const bagTotal = Number(cart?.totals?.finalTotal || 0);
  useEffect(() => {
    const codMaxNow = Math.min(Number(payment.codMaxOrder) || 199999, 199999);
    if (paymentMethod === 'RAZORPAY' && !payment.razorpayEnabled && payment.codEnabled) setPaymentMethod('COD');
    if (paymentMethod === 'COD' && payment.razorpayEnabled && (!payment.codEnabled || bagTotal > codMaxNow)) setPaymentMethod('RAZORPAY');
  }, [payment, paymentMethod, bagTotal]);

  useEffect(() => {
    if (isAuthenticated) loadAddresses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  // single-flight: calls made while one is running share it
  const addrLoad = useRef(null);
  const loadAddresses = () => {
    if (!addrLoad.current) addrLoad.current = loadAddressesNow().finally(() => { addrLoad.current = null; });
    return addrLoad.current;
  };
  const loadAddressesNow = async () => {
    // take the guest draft exactly once, before any await: this can run twice at the
    // same time (sign-in + dev double effects) and must not save the address twice
    const draft = draftTaken.current ? null : readDraft();
    if (draft) { draftTaken.current = true; clearDraft(); }
    try {
      setLoadingAddresses(true);
      setAddressError('');
      const data = await authService.getAddresses();
      if (data.success) {
        let list = data.data;
        const remembered = readChoice().addressId;
        let chosen = list.find((a) => a.id === remembered) || list.find((a) => a.isDefault) || list[0] || null;
        // just signed in from checkout: save the details typed as a guest and use them
        if (draft?.details && Object.keys(validateDetails(draft.details, { needEmail: false })).length === 0) {
          const d = draft.details;
          const same = list.find((a) => a.addressLine1.trim().toLowerCase() === d.addressLine1.trim().toLowerCase() && String(a.postalCode) === String(d.postalCode).trim() && tenDigitPhone(a.phone) === tenDigitPhone(d.phone));
          if (same) chosen = same;
          else {
            const created = await authService.createAddress(toAddressPayload(d, list.length === 0));
            if (created.success) { list = [created.data, ...list]; chosen = created.data; }
          }
          if (draft.paymentMethod) setPaymentMethod(draft.paymentMethod);
          if (draft.pendingPay) toast.success('Signed in — your details are saved. Review and pay below.', { duration: 5000 });
        }
        setAddresses(list);
        setSelectedAddress(chosen);
      }
    } catch (error) {
      setAddressError(error.response?.data?.message || 'We could not load your addresses.');
    } finally {
      setLoadingAddresses(false);
    }
  };

  const createOrder = async () => {
    const payload = { shippingAddressId: selectedAddress.id, paymentMethod };
    if (couponCode) payload.couponCode = couponCode;
    if (gift.on) payload.gift = { wrap: gift.wrap, message: gift.message.trim() || null, hidePrices: gift.hidePrices };
    if (needsPan) payload.pan = pan.form60 ? { form60: true } : { number: pan.number.trim(), name: pan.name.trim() };
    try {
      const data = await orderService.createOrder(payload);
      if (!data.success) throw new Error(data.message || 'Failed to create order');
      return data.data;
    } catch (err) {
      const d = err.response?.data;
      throw new Error(d?.errors?.[0]?.message || d?.message || err.message || 'Failed to create order', { cause: err });
    }
  };

  // Guest: check the details, keep them, and go sign in — checkout continues right after
  const continueAsGuest = () => {
    const errs = validateDetails(details);
    setDetailErrors(errs);
    if (Object.keys(errs).length) {
      const first = document.getElementById(`co-${Object.keys(errs)[0]}`);
      first?.scrollIntoView({ block: "center", behavior: "smooth" });
      first?.focus({ preventScroll: true });
      toast.error('Please complete your delivery details');
      return;
    }
    writeDraft({ details, paymentMethod, pendingPay: true });
    navigate('/login', {
      state: { from: '/checkout', reason: 'checkout', prefill: { name: details.fullName.trim(), email: details.email.trim(), phone: tenDigitPhone(details.phone) } },
    });
  };

  const handlePlaceOrder = async () => {
    if (isPlacingOrder) return;
    if (!isAuthenticated) { continueAsGuest(); return; }
    if (!selectedAddress) {
      toast.error('Please add and select a shipping address');
      return;
    }
    if (cart.items.length === 0) {
      toast.error('Your bag is empty');
      return;
    }
    if (needsPan) {
      const check = panInputSchema.safeParse(pan.form60 ? { form60: true } : { number: pan.number, name: pan.name });
      if (!check.success) {
        const errs = {};
        for (const i of check.error.issues) errs[i.path[0]] ??= i.message;
        setPanErrors(errs);
        document.getElementById('pan-number')?.focus();
        toast.error('Please add your PAN details');
        return;
      }
      setPanErrors({});
    }

    setIsPlacingOrder(true);
    let order;
    try {
      order = await createOrder();
    } catch (error) {
      toast.error(error.message);
      setIsPlacingOrder(false);
      return;
    }
    // The order now exists and the server has emptied the bag. From here on we never
    // create another order — an unfinished payment is completed from the order page.
    placedRef.current = true;
    clearChoice();

    if (paymentMethod === 'COD') {
      try { sessionStorage.removeItem(GIFT_KEY); } catch { /* storage blocked */ }
      navigate(`/order-success/${order.id}`, { replace: true });
      clearCart();
      return;
    }

    const result = await payForOrder({ orderId: order.id, user, address: selectedAddress });
    if (result.status === 'paid') {
      toast.success('Payment successful!');
      try { sessionStorage.removeItem(GIFT_KEY); } catch { /* storage blocked */ }
      navigate(`/order-success/${order.id}`, { replace: true });
    } else {
      toast(result.status === 'dismissed'
        ? 'Payment not completed. Your order is saved — you can pay for it here.'
        : `${result.message || 'Payment failed'}. Your order is saved — you can try again here.`, { icon: 'ℹ️', duration: 6000 });
      navigate(`/account/orders/${order.id}`, { replace: true });
    }
    clearCart();
  };

  if (loading || loadingAddresses) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader size="lg" text="Loading checkout" />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader size="lg" text="Redirecting" />
      </div>
    );
  }

  // ============================================
  // TOTALS — cart.totals now has quantity multiplied
  // ============================================
  // All totals come from the server (same engine that prices the order);
  // with a coupon, the server's coupon totals are shown.
  const cartTotals = cart.totals || {};
  // same rule as the API: never ₹2 lakh or more in cash
  const codMax = Math.min(Number(payment.codMaxOrder) || 199999, 199999);
  const codTooBig = Number(cartTotals.finalTotal || 0) > codMax;
  const T = couponTotals || cartTotals;
  const baseSubtotal = T.subtotal ?? cart.subtotal ?? 0;
  const couponDisc = couponTotals ? couponDiscount || 0 : 0;
  const itemDiscount = Math.max(0, (T.discount ?? 0) - couponDisc);
  const tax = T.gst ?? 0;
  const shipping = T.shippingFee ?? 0;
  const total = T.finalTotal ?? 0;
  const needsPan = panRequired(Number(total) || 0);


  return (
    <div className="min-h-screen relative">
      <div
        className="glow-orb w-[500px] h-[500px] bg-gold-500/8 -top-40 -right-40"
        aria-hidden="true"
      />

      <div className="container-lux py-8 lg:py-12 relative">
        <Breadcrumb
          items={[{ label: 'Home', link: '/' }, { label: 'Checkout' }]}
        />

        <div className="mt-6 mb-12">
          <h1 className="font-serif text-5xl md:text-6xl font-bold text-obsidian-50">
            Checkout
          </h1>
          <p className="text-obsidian-400 mt-3">
            Complete your order in a few steps
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-12">
          <div className="flex-1 space-y-8">
            {/* STEP 1: Shipping — saved addresses, or the guest's details */}
            {isAuthenticated ? (
            <StepSection number="01" title="Shipping Address" icon={MapPin}>
              <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                <p className="text-sm text-obsidian-400">
                  Where should we deliver?
                </p>
                <Link
                  to="/account/addresses?return=/checkout&new=1"
                  className="text-xs uppercase tracking-[0.24em] text-gold-500 hover:text-gold-400 font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Plus size={12} /> Add New
                </Link>
              </div>

              {addressError ? (
                <div className="text-center py-8 rounded-2xl border border-ruby-500/30" role="alert">
                  <p className="text-sm text-ruby-400 mb-4">{addressError}</p>
                  <button type="button" onClick={loadAddresses} className="btn-glass inline-flex">Try again</button>
                </div>
              ) : addresses.length === 0 ? (
                <div className="text-center py-10 rounded-2xl border border-dashed border-obsidian-700/40">
                  <MapPin
                    size={32}
                    className="text-obsidian-500 mx-auto mb-3"
                    strokeWidth={1.5}
                  />
                  <p className="text-sm text-obsidian-400 mb-2">
                    No addresses yet
                  </p>
                  <p className="text-xs text-obsidian-500 mb-5">
                    Add a shipping address to continue
                  </p>
                  <Link
                    to="/account/addresses?return=/checkout&new=1"
                    className="btn-liquid-gold inline-flex"
                  >
                    <Plus size={14} />
                    Add Address
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {addresses.map((address) => {
                    const isSelected = selectedAddress?.id === address.id;
                    return (
                      <label
                        key={address.id}
                        className={`block cursor-pointer rounded-2xl p-5 transition-all duration-300 focus-within:ring-2 focus-within:ring-gold-400/70 ${
                          isSelected
                            ? 'border border-gold-400/50 bg-gold-400/5 shadow-gold-glow'
                            : 'border border-obsidian-700/30 bg-obsidian-700/10 hover:border-obsidian-600/50'
                        } ${isPlacingOrder ? 'opacity-60 pointer-events-none' : ''}`}
                      >
                        <div className="flex items-start gap-4">
                          <span
                            className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center flex-shrink-0 transition-all ${
                              isSelected
                                ? 'border-gold-400 bg-gold-400/20'
                                : 'border-obsidian-600'
                            }`}
                          >
                            {isSelected && (
                              <Check
                                size={11}
                                className="text-gold-400"
                                strokeWidth={3}
                              />
                            )}
                          </span>
                          <input
                            type="radio"
                            name="address"
                            checked={isSelected}
                            onChange={() => setSelectedAddress(address)}
                            disabled={isPlacingOrder}
                            className="sr-only"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-medium text-obsidian-50">
                                {address.fullName}
                              </p>
                              {address.isDefault && (
                                <span className="badge-gold">Default</span>
                              )}
                            </div>
                            <p className="text-sm text-obsidian-400 mt-2 leading-relaxed">
                              {address.addressLine1}
                              {address.addressLine2 &&
                                `, ${address.addressLine2}`}
                              <br />
                              {address.city}, {address.state}{' '}
                              {address.postalCode}
                              <br />
                              {address.country} · {address.phone}
                            </p>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </StepSection>
            ) : (
              <StepSection number="01" title="Your details" icon={MapPin}>
                <p className="text-sm text-obsidian-400 mb-5">
                  Already have an account? <Link to="/login" state={{ from: '/checkout' }} className="text-obsidian-50 underline underline-offset-4">Sign in</Link> — or fill this in, you'll sign in just before paying.
                </p>
                <GuestDetailsForm details={details} errors={detailErrors} disabled={isPlacingOrder}
                  onChange={(k, v) => { setDetails((d) => ({ ...d, [k]: v })); if (detailErrors[k]) setDetailErrors((x) => ({ ...x, [k]: undefined })); }} />
              </StepSection>
            )}

            {needsPan && isAuthenticated && (
              <PanSection value={pan} onChange={(v) => { setPan(v); setPanErrors({}); }} errors={panErrors} disabled={isPlacingOrder} />
            )}

            {/* STEP 2: Payment */}
            <StepSection number="02" title="Payment Method" icon={CreditCard}>
              <div className="space-y-3">
                {payment.razorpayEnabled && <PaymentOption
                  value="RAZORPAY"
                  selected={paymentMethod}
                  onSelect={setPaymentMethod}
                  title="Pay Online"
                  subtitle="Credit Card · Debit Card · UPI · Net Banking · Wallets"
                  tag="Recommended"
                  disabled={isPlacingOrder}
                />}
                {payment.codEnabled && <PaymentOption
                  value="COD"
                  selected={paymentMethod}
                  onSelect={setPaymentMethod}
                  title="Cash on Delivery"
                  subtitle={codTooBig ? `Available for orders up to ${inr(codMax)}` : 'Pay when you receive your order'}
                  disabled={isPlacingOrder || codTooBig}
                />}
              </div>
            </StepSection>

            {/* STEP 3: Coupon */}
            <StepSection number="03" title="Coupon or gift card" icon={Check}>
              {isAuthenticated ? (
                <CouponInput
                  subtotal={cartTotals.grandTotal ?? baseSubtotal}
                  onCouponApplied={(disc, code, totals) => {
                    setCouponDiscount(disc || 0);
                    setCouponCode(code || '');
                    setCouponTotals(totals || null);
                  }}
                />
              ) : (
                <div className="glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm text-obsidian-300">Have a coupon or gift card? Sign in to apply it — your bag and details stay as they are.</p>
                  <Link to="/login" state={{ from: '/checkout' }} className="btn-glass shrink-0 !py-2.5">Sign in to apply</Link>
                </div>
              )}
            </StepSection>

            {/* STEP 4: Gift */}
            <StepSection number="04" title="Gift options" icon={Gift}>
              <div className="glass-card p-5 space-y-4">
                <label className="flex items-start gap-3 cursor-pointer min-h-[44px]">
                  <input type="checkbox" className="mt-1 w-5 h-5 accent-[var(--color-accent)]" checked={gift.on} onChange={(e) => setGift({ on: e.target.checked })} />
                  <span>
                    <span className="block font-medium text-obsidian-50">This order is a gift</span>
                    <span className="block text-sm text-obsidian-400">Complimentary gift wrap and a handwritten-style card.</span>
                  </span>
                </label>
                {gift.on && (
                  <div className="space-y-4 pl-8">
                    <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
                      <input type="checkbox" className="w-5 h-5 accent-[var(--color-accent)]" checked={gift.wrap} onChange={(e) => setGift({ wrap: e.target.checked })} />
                      <span className="text-sm text-obsidian-100">Gift wrap (free)</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
                      <input type="checkbox" className="w-5 h-5 accent-[var(--color-accent)]" checked={gift.hidePrices} onChange={(e) => setGift({ hidePrices: e.target.checked })} />
                      <span className="text-sm text-obsidian-100">Hide prices on the slip inside the box</span>
                    </label>
                    <div>
                      <label htmlFor="gift-message" className="block text-sm font-medium text-obsidian-100 mb-2">Message for the card <span className="text-obsidian-400 font-normal">(optional)</span></label>
                      <textarea id="gift-message" rows={3} maxLength={250} value={gift.message} onChange={(e) => setGift({ message: e.target.value })}
                        className="input-glass resize-none" placeholder="Happy anniversary! With love…" />
                      <p className="text-xs text-obsidian-400 mt-1 text-right tabular-nums">{gift.message.length}/250</p>
                    </div>
                  </div>
                )}
              </div>
            </StepSection>
          </div>

          {/* RIGHT: Order Summary */}
          <div className="lg:w-96">
            <div className="lg:sticky lg:top-28">
              <div className="glass-panel p-8 relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-px hidden" />

                <h2 className="font-serif text-2xl text-obsidian-50 mb-6">
                  Your{' '}
                  <span className="text-gradient-gold">
                    Order
                  </span>
                </h2>

                {/* Cart items */}
                <div className="space-y-4 pb-6 mb-6 border-b border-obsidian-700/30 max-h-72 overflow-y-auto pr-1">
                  {cart.items.map((item) => {
                    const isKit = item.type === 'KIT';
                    const image = isKit ? item.kit?.image : item.product?.image;
                    const name = isKit ? item.kit?.name : item.product?.name;
                    return (
                      <div key={item.id} className="flex gap-3">
                        <div className="w-14 h-16 rounded-lg overflow-hidden flex-shrink-0 border border-obsidian-700/30 bg-obsidian-800">
                          {image ? (
                            <img
                              src={uploadService.getOptimizedUrl(image, 200)}
                              alt=""
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-obsidian-100 truncate">
                            {name}
                          </p>
                          {item.configLabel && (
                            <p className="text-xs text-obsidian-400 mt-0.5 line-clamp-2">{item.configLabel}</p>
                          )}
                          {item.problem ? <p className="text-xs text-ruby-400 mt-0.5" role="alert">{item.problem}</p>
                            : bagDelivery(item.delivery) && <p className="text-xs text-obsidian-300 mt-0.5">{bagDelivery(item.delivery)}</p>}
                          <div className="flex justify-between gap-2 mt-1 text-xs tabular-nums">
                            <span className="text-obsidian-400">Qty {item.quantity}</span>
                            <span className="text-gold-500 font-medium">{inr(item.total)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Summary lines */}
                <div className="space-y-3 text-sm">
                  <SummaryRow
                    label="Metal & wastage"
                    value={inr(cartTotals.metal || 0)}
                  />
                  <SummaryRow
                    label="Making charges"
                    value={inr(cartTotals.making || 0)}
                  />
                  {cartTotals.stones > 0 && (
                    <SummaryRow
                      label="Stones"
                      value={inr(cartTotals.stones)}
                    />
                  )}
                  {cartTotals.hallmarking > 0 && (
                    <SummaryRow
                      label="Other charges"
                      value={inr(cartTotals.hallmarking)}
                    />
                  )}

                  <div className="flex justify-between pt-3 border-t border-obsidian-700/30">
                    <span className="text-obsidian-300 font-medium">
                      Subtotal
                    </span>
                    <span className="text-obsidian-50 font-medium tabular-nums">
                      {inr(baseSubtotal)}
                    </span>
                  </div>

                  {itemDiscount > 0 && (
                    <SummaryRow
                      label="Discount"
                      value={'− ' + inr(itemDiscount)}
                      valueClass="text-jade-500"
                    />
                  )}

                  {couponDisc > 0 && (
                    <SummaryRow
                      label={`Coupon${couponCode ? ` (${couponCode})` : ''}`}
                      value={'− ' + inr(couponDisc)}
                      valueClass="text-jade-500"
                    />
                  )}

                  <SummaryRow label="GST" value={inr(tax)} />

                  <SummaryRow
                    label="Shipping"
                    value={shipping === 0 ? 'Free' : inr(shipping)}
                    valueClass={
                      shipping === 0 ? 'text-jade-500' : 'text-obsidian-100'
                    }
                  />
                </div>

                <div className="my-6 divider-glow" />

                <div className="flex justify-between items-baseline">
                  <span className="text-xs uppercase tracking-[0.24em] font-semibold text-gold-500">
                    Total
                  </span>
                  <span className="font-serif text-3xl font-bold text-gradient-gold tabular-nums">
                    {inr(total)}
                  </span>
                </div>

                {cart.delivery && (
                  <p className="mt-4 text-sm text-obsidian-200" data-testid="checkout-delivery">
                    {byDate(cart.delivery.maxDays)}
                    {cart.items.length > 1 && <span className="text-xs text-obsidian-400"> · everything ships together</span>}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  disabled={isPlacingOrder}
                  className="w-full btn-liquid-gold justify-center mt-8 !py-4"
                >
                  {isPlacingOrder ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Processing...
                    </>
                  ) : !isAuthenticated ? (
                    <>
                      <Lock size={18} />
                      Continue — sign in to pay
                    </>
                  ) : paymentMethod === 'COD' ? (
                    <>
                      <CheckCircle size={18} />
                      Place Order (COD)
                    </>
                  ) : (
                    <>
                      <CreditCard size={18} />
                      Pay {inr(total)}
                    </>
                  )}
                </button>

                {!isAuthenticated && (
                  <p className="text-xs text-obsidian-400 text-center mt-4">
                    One quick sign-in (or a new account with these details), then you pay. Your bag is kept.
                  </p>
                )}

                {isAuthenticated && !selectedAddress && addresses.length > 0 && (
                  <p className="text-xs text-gold-500 text-center mt-4 font-medium">
                    Please select a shipping address
                  </p>
                )}

                {isAuthenticated && addresses.length === 0 && (
                  <p className="text-xs text-ruby-400 text-center mt-4 font-medium">
                    Add a shipping address to continue
                  </p>
                )}

                <div className="flex items-center gap-2 justify-center mt-5 text-xs text-obsidian-500">
                  <Lock size={12} />
                  {paymentMethod === 'COD'
                    ? 'You will pay when the order arrives'
                    : 'Secure payment powered by Razorpay'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================
// HELPERS
// ============================================
const StepSection = ({ number, title, icon: Icon, children }) => (
  <div>
    <div className="flex items-center gap-4 mb-5">
      <span className="font-serif text-3xl text-gradient-gold font-bold">
        {number}
      </span>
      <div className="flex items-center gap-2.5">
        {Icon && <Icon size={18} className="text-gold-400" strokeWidth={1.75} />}
        <h2 className="font-serif text-2xl text-obsidian-50">{title}</h2>
      </div>
    </div>
    {children}
  </div>
);

const PaymentOption = ({
  value,
  selected,
  onSelect,
  title,
  subtitle,
  tag,
  disabled,
}) => {
  const isSelected = selected === value;
  return (
    <label
      className={`block cursor-pointer rounded-2xl p-5 transition-all duration-300 focus-within:ring-2 focus-within:ring-gold-400/70 ${
        isSelected
          ? 'border border-gold-400/50 bg-gold-400/5 shadow-gold-glow'
          : 'border border-obsidian-700/30 bg-obsidian-700/10 hover:border-obsidian-600/50'
      } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
    >
      <div className="flex items-start gap-4">
        <span
          className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center flex-shrink-0 transition-all ${
            isSelected ? 'border-gold-400 bg-gold-400/20' : 'border-obsidian-600'
          }`}
        >
          {isSelected && (
            <Check size={11} className="text-gold-400" strokeWidth={3} />
          )}
        </span>
        <input
          type="radio"
          name="payment-method"
          checked={isSelected}
          onChange={() => onSelect(value)}
          className="sr-only"
        />
        <div className="flex-1">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="font-medium text-obsidian-50">{title}</p>
            {tag && <span className="badge-gold">{tag}</span>}
          </div>
          <p className="text-xs text-obsidian-400 mt-1.5">{subtitle}</p>
        </div>
      </div>
    </label>
  );
};

const SummaryRow = ({ label, value, valueClass = 'text-obsidian-100' }) => (
  <div className="flex justify-between">
    <span className="text-obsidian-400">{label}</span>
    <span className={`font-medium tabular-nums ${valueClass}`}>{value}</span>
  </div>
);

// Guest contact + delivery details (validated with the same rules as saved addresses)
const GuestField = ({ id, label, error, hint, className = '', children }) => (
  <div className={className}>
    <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-[0.16em] text-obsidian-300 mb-2">{label}</label>
    {children}
    {error ? <p id={`${id}-err`} className="text-xs text-ruby-600 mt-1.5 break-words" role="alert">{error}</p>
      : hint ? <p className="text-xs text-obsidian-400 mt-1.5">{hint}</p> : null}
  </div>
);

const GuestDetailsForm = ({ details: d, errors: e, onChange, disabled }) => {
  const india = String(d.country || '').trim().toLowerCase() === 'india';
  const bind = (k) => ({
    id: `co-${k}`,
    value: d[k] ?? '',
    disabled,
    onChange: (ev) => onChange(k, ev.target.value),
    className: 'input-glass',
    ...(e[k] ? { 'aria-invalid': true, 'aria-describedby': `co-${k}-err` } : {}),
  });
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-5">
      <GuestField id="co-fullName" label="Full name *" error={e.fullName} className="sm:col-span-2"><input {...bind('fullName')} autoComplete="name" /></GuestField>
      <GuestField id="co-email" label="Email *" error={e.email} hint="For your order confirmation"><input {...bind('email')} type="email" autoComplete="email" inputMode="email" /></GuestField>
      <GuestField id="co-phone" label="Mobile *" error={e.phone} hint="For delivery updates"><input {...bind('phone')} type="tel" autoComplete="tel" inputMode="tel" placeholder="98765 43210" /></GuestField>
      <GuestField id="co-addressLine1" label="Address *" error={e.addressLine1} className="sm:col-span-2"><input {...bind('addressLine1')} autoComplete="address-line1" placeholder="House / flat number, street" /></GuestField>
      <GuestField id="co-addressLine2" label="Landmark / area" className="sm:col-span-2"><input {...bind('addressLine2')} autoComplete="address-line2" placeholder="Optional" /></GuestField>
      <GuestField id="co-postalCode" label={india ? 'PIN code *' : 'Postal code *'} error={e.postalCode}>
        <input {...bind('postalCode')} autoComplete="postal-code" inputMode={india ? 'numeric' : 'text'} maxLength={india ? 6 : 12} />
      </GuestField>
      <GuestField id="co-city" label="City *" error={e.city}><input {...bind('city')} autoComplete="address-level2" /></GuestField>
      <GuestField id="co-state" label="State *" error={e.state} className="sm:col-span-2">
        {india ? (
          <select {...bind('state')} autoComplete="address-level1" className="input-glass cursor-pointer">
            <option value="">Choose a state</option>
            {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
          </select>
        ) : <input {...bind('state')} autoComplete="address-level1" />}
      </GuestField>
    </div>
  );
};

export default CheckoutPage;