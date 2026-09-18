import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { paymentService } from '../../services/paymentService';
import CouponInput from '../../components/checkout/CouponInput';
import Loader from '../../components/common/Loader';
import Breadcrumb from '../../components/common/Breadcrumb';
import {
  CreditCard, MapPin, Loader2, Check, Plus, Lock, CheckCircle2
} from 'lucide-react';
import toast from 'react-hot-toast';

const CheckoutPage = () => {
  const { cart, loading, clearCart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY');
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    loadAddresses();
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!loading && !loadingAddresses && cart.items.length === 0) {
      navigate('/cart');
    }
  }, [loading, loadingAddresses, cart.items.length, navigate]);

  const loadAddresses = async () => {
    try {
      setLoadingAddresses(true);
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/addresses`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      const data = await response.json();
      if (data.success) {
        setAddresses(data.data);
        const def = data.data.find(a => a.isDefault);
        if (def) setSelectedAddress(def);
        else if (data.data[0]) setSelectedAddress(data.data[0]);
      }
    } catch (error) {
      console.error('Failed to load addresses:', error);
    } finally {
      setLoadingAddresses(false);
    }
  };

  const loadRazorpayScript = () => new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

  const createOrder = async () => {
    const payload = {
      shippingAddressId: selectedAddress.id,
      paymentMethod
    };
    if (couponCode) payload.couponCode = couponCode;

    const response = await fetch(
      `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(payload)
      }
    );
    const data = await response.json();
    if (!data.success) {
      if (data.errors && data.errors[0]) {
        throw new Error(`${data.errors[0].field}: ${data.errors[0].message}`);
      }
      throw new Error(data.message || 'Failed to create order');
    }
    return data.data;
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      toast.error('Please select a shipping address');
      return;
    }
    if (cart.items.length === 0) {
      toast.error('Your bag is empty');
      return;
    }

    setIsPlacingOrder(true);
    try {
      toast.loading('Creating order...', { id: 'po' });
      const order = await createOrder();
      toast.success('Order created', { id: 'po' });

      if (paymentMethod === 'COD') {
        await clearCart();
        toast.success('Order placed');
        navigate(`/order-success/${order.id}`);
        return;
      }

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        toast.error('Failed to load payment gateway');
        setIsPlacingOrder(false);
        return;
      }

      toast.loading('Initializing payment...', { id: 'pay' });
      const paymentResponse = await paymentService.createPayment(order.id);
      toast.dismiss('pay');

      if (!paymentResponse.success) {
        throw new Error(paymentResponse.message || 'Payment init failed');
      }

      const paymentData = paymentResponse.data;

      if (paymentData.isSimulated) {
        toast.loading('Processing payment...', { id: 'sim' });
        const verify = await paymentService.verifyPayment({
          orderId: order.id,
          razorpay_order_id: paymentData.razorpayOrderId,
          razorpay_payment_id: `pay_sim_${Date.now()}`,
          razorpay_signature: 'simulated'
        });
        toast.dismiss('sim');

        if (verify.success) {
          await clearCart();
          toast.success('Payment successful');
          navigate(`/order-success/${order.id}`);
        } else {
          toast.error('Verification failed');
        }
        setIsPlacingOrder(false);
        return;
      }

      const options = {
        key: paymentData.key,
        amount: paymentData.amount,
        currency: paymentData.currency,
        name: 'LuxeJewels',
        description: `Order ${paymentData.orderNumber}`,
        order_id: paymentData.razorpayOrderId,
        prefill: {
          name: selectedAddress?.fullName || user?.name || '',
          email: user?.email || '',
          contact: selectedAddress?.phone || ''
        },
        theme: { color: '#B8860B' },
        handler: async (response) => {
          try {
            toast.loading('Verifying...', { id: 'v' });
            const verify = await paymentService.verifyPayment({
              orderId: order.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });
            toast.dismiss('v');

            if (verify.success) {
              await clearCart();
              toast.success('Payment successful');
              navigate(`/order-success/${order.id}`);
            } else {
              toast.error('Verification failed');
              setIsPlacingOrder(false);
            }
          } catch (e) {
            toast.dismiss('v');
            toast.error('Payment verification failed');
            setIsPlacingOrder(false);
          }
        },
        modal: {
          ondismiss: () => {
            toast.error('Payment cancelled');
            setIsPlacingOrder(false);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (res) => {
        toast.error(res.error?.description || 'Payment failed');
        setIsPlacingOrder(false);
      });
      rzp.open();
    } catch (error) {
      toast.dismiss('po');
      toast.dismiss('pay');
      toast.error(error.message || 'Failed to place order');
      setIsPlacingOrder(false);
    }
  };

  if (loading || loadingAddresses) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  // Pricing
  const baseSubtotal = cart.subtotal;
  const makingCharges = baseSubtotal * 0.10;
  const subtotalWithMaking = baseSubtotal + makingCharges;
  const tax = (subtotalWithMaking - couponDiscount) * 0.03;
  const shipping = baseSubtotal >= 5000 ? 0 : 100;
  const total = subtotalWithMaking - couponDiscount + tax + shipping;

  return (
    <div className="bg-ivory-100 min-h-screen">
      <div className="container-lux py-8 lg:py-12">
        <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'Checkout' }]} />

        <div className="mt-6 mb-10">
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-ink-900">
            Checkout
          </h1>
          <p className="text-taupe-500 mt-2">Complete your order in a few steps</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-12">
          {/* ==========================================
              LEFT — FORMS
          ========================================== */}
          <div className="flex-1 space-y-8">
            {/* STEP 1: Shipping */}
            <Section number="01" title="Shipping Address" icon={MapPin}>
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-taupe-500">Where should we deliver?</p>
                <Link
                  to="/account/addresses"
                  className="text-[11px] uppercase tracking-[0.15em] text-gold-600 hover:text-gold-700 font-semibold flex items-center gap-1"
                >
                  <Plus size={12} /> Add New
                </Link>
              </div>

              {addresses.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-taupe-300">
                  <MapPin size={32} className="text-taupe-300 mx-auto mb-3" strokeWidth={1.5} />
                  <p className="text-sm text-taupe-500 mb-4">No addresses yet</p>
                  <Link
                    to="/account/addresses"
                    className="btn btn-outline inline-flex text-xs px-6 py-3"
                  >
                    Add Address
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {addresses.map((addr) => {
                    const isSelected = selectedAddress?.id === addr.id;
                    return (
                      <label
                        key={addr.id}
                        className={`block cursor-pointer border p-5 transition-all ${
                          isSelected
                            ? 'border-gold-500 bg-gold-50/40'
                            : 'border-taupe-200 hover:border-taupe-400'
                        } ${isPlacingOrder ? 'opacity-60 pointer-events-none' : ''}`}
                      >
                        <div className="flex items-start gap-4">
                          <span className={`w-4 h-4 border mt-0.5 flex items-center justify-center flex-shrink-0 transition-colors ${
                            isSelected ? 'border-gold-500 bg-gold-500' : 'border-taupe-300'
                          }`}>
                            {isSelected && <Check size={12} className="text-white" />}
                          </span>
                          <input
                            type="radio"
                            checked={isSelected}
                            onChange={() => setSelectedAddress(addr)}
                            className="hidden"
                          />
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-ink-900">{addr.fullName}</p>
                              {addr.isDefault && (
                                <span className="text-[10px] bg-gold-100 text-gold-700 px-2 py-0.5 uppercase tracking-wider font-semibold">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-taupe-500 mt-1.5 leading-relaxed">
                              {addr.addressLine1}
                              {addr.addressLine2 && `, ${addr.addressLine2}`}
                              <br />
                              {addr.city}, {addr.state} {addr.postalCode}
                              <br />
                              {addr.country} · {addr.phone}
                            </p>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </Section>

            {/* STEP 2: Payment */}
            <Section number="02" title="Payment Method" icon={CreditCard}>
              <div className="space-y-3">
                <PaymentOption
                  value="RAZORPAY"
                  selected={paymentMethod}
                  onSelect={setPaymentMethod}
                  title="Pay Online"
                  subtitle="Credit Card · Debit Card · UPI · Net Banking · Wallets"
                  tag="Recommended"
                />
                <PaymentOption
                  value="COD"
                  selected={paymentMethod}
                  onSelect={setPaymentMethod}
                  title="Cash on Delivery"
                  subtitle="Pay in cash when your order arrives"
                />
              </div>
            </Section>

            {/* STEP 3: Coupon */}
            <Section number="03" title="Coupon Code" icon={Check}>
              <CouponInput subtotal={cart.subtotal} onCouponApplied={setCouponDiscount} />
            </Section>
          </div>

          {/* ==========================================
              RIGHT — ORDER SUMMARY
          ========================================== */}
          <div className="lg:w-96">
            <div className="lg:sticky lg:top-28">
              <div className="bg-ivory-200 p-8">
                <h2 className="font-serif text-2xl text-ink-900 mb-6">
                  Your Order
                </h2>

                {/* Items */}
                <div className="space-y-4 pb-6 mb-6 border-b border-taupe-300 max-h-72 overflow-y-auto pr-1">
                  {cart.items.map((item) => (
                    <div key={item.id} className="flex gap-3">
                      <div className="w-14 h-16 bg-white overflow-hidden flex-shrink-0">
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-ink-900 truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-taupe-500 mt-1">
                          Qty {item.quantity} · ₹{item.price.toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="space-y-2.5 text-sm">
                  <SummaryRow label="Subtotal" value={`₹${baseSubtotal.toLocaleString('en-IN')}`} />
                  <SummaryRow
                    label="Making Charges (10%)"
                    value={`₹${Math.round(makingCharges).toLocaleString('en-IN')}`}
                  />
                  {couponDiscount > 0 && (
                    <SummaryRow
                      label="Discount"
                      value={`−₹${Math.round(couponDiscount).toLocaleString('en-IN')}`}
                      valueClass="text-sage-600"
                    />
                  )}
                  <SummaryRow
                    label="GST (3%)"
                    value={`₹${Math.round(tax).toLocaleString('en-IN')}`}
                  />
                  <SummaryRow
                    label="Shipping"
                    value={shipping === 0 ? 'Complimentary' : `₹${shipping}`}
                    valueClass={shipping === 0 ? 'text-sage-600' : 'text-ink-900'}
                  />
                </div>

                <div className="mt-6 pt-6 border-t border-taupe-300">
                  <div className="flex justify-between items-baseline">
                    <span className="text-[11px] uppercase tracking-[0.2em] font-semibold text-taupe-500">
                      Total
                    </span>
                    <span className="font-serif text-3xl font-bold text-ink-900">
                      ₹{Math.round(total).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  disabled={isPlacingOrder || !selectedAddress}
                  className="w-full btn btn-gold justify-center mt-8 disabled:opacity-40"
                >
                  {isPlacingOrder ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Processing...
                    </>
                  ) : paymentMethod === 'COD' ? (
                    'Place Order'
                  ) : (
                    `Pay ₹${Math.round(total).toLocaleString('en-IN')}`
                  )}
                </button>

                <div className="flex items-center gap-2 justify-center mt-5 text-xs text-taupe-500">
                  <Lock size={12} />
                  Secure checkout · 256-bit SSL encrypted
                </div>

                <div className="mt-6 pt-6 border-t border-taupe-300 space-y-2">
                  {[
                    'Certified authentic jewelry',
                    'Complimentary gift packaging',
                    '30-day easy returns'
                  ].map((text) => (
                    <div key={text} className="flex items-center gap-2 text-xs text-taupe-500">
                      <CheckCircle2 size={13} className="text-sage-500" />
                      {text}
                    </div>
                  ))}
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
const Section = ({ number, title, children }) => (
  <div>
    <div className="flex items-baseline gap-4 mb-6">
      <span className="font-serif text-2xl text-gold-400">{number}</span>
      <h2 className="font-serif text-2xl text-ink-900">{title}</h2>
    </div>
    {children}
  </div>
);

const PaymentOption = ({ value, selected, onSelect, title, subtitle, tag }) => {
  const isSelected = selected === value;
  return (
    <label
      className={`block cursor-pointer border p-5 transition-all ${
        isSelected
          ? 'border-gold-500 bg-gold-50/40'
          : 'border-taupe-200 hover:border-taupe-400'
      }`}
    >
      <div className="flex items-start gap-4">
        <span className={`w-4 h-4 border mt-0.5 flex items-center justify-center flex-shrink-0 transition-colors ${
          isSelected ? 'border-gold-500 bg-gold-500' : 'border-taupe-300'
        }`}>
          {isSelected && <Check size={12} className="text-white" />}
        </span>
        <input
          type="radio"
          checked={isSelected}
          onChange={() => onSelect(value)}
          className="hidden"
        />
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <p className="font-medium text-ink-900">{title}</p>
            {tag && (
              <span className="text-[10px] bg-gold-100 text-gold-700 px-2 py-0.5 uppercase tracking-wider font-semibold">
                {tag}
              </span>
            )}
          </div>
          <p className="text-xs text-taupe-500 mt-1">{subtitle}</p>
        </div>
      </div>
    </label>
  );
};

const SummaryRow = ({ label, value, valueClass = 'text-ink-900' }) => (
  <div className="flex justify-between">
    <span className="text-taupe-500">{label}</span>
    <span className={`font-medium ${valueClass}`}>{value}</span>
  </div>
);

export default CheckoutPage;