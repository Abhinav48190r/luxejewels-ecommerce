import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { paymentService } from '../../services/paymentService';
import CouponInput from '../../components/checkout/CouponInput';
import Loader from '../../components/common/Loader';
import Breadcrumb from '../../components/common/Breadcrumb';
import { CreditCard, MapPin, Loader2, CheckCircle, Plus } from 'lucide-react';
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

  // ============================================
  // REDIRECT IF NOT LOGGED IN
  // ============================================
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  // ============================================
  // REDIRECT IF CART EMPTY (SAFE — inside useEffect)
  // ============================================
  useEffect(() => {
    if (!loading && !loadingAddresses && cart.items.length === 0) {
      navigate('/cart');
    }
  }, [loading, loadingAddresses, cart.items.length, navigate]);

  // ============================================
  // LOAD ADDRESSES
  // ============================================
  useEffect(() => {
    if (isAuthenticated) {
      loadAddresses();
    }
  }, [isAuthenticated]);

  const loadAddresses = async () => {
    try {
      setLoadingAddresses(true);
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/addresses`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      );
      const data = await response.json();
      if (data.success) {
        setAddresses(data.data);
        const defaultAddress = data.data.find((addr) => addr.isDefault);
        if (defaultAddress) setSelectedAddress(defaultAddress);
        else if (data.data.length > 0) setSelectedAddress(data.data[0]);
      }
    } catch (error) {
      console.error('Failed to load addresses:', error);
    } finally {
      setLoadingAddresses(false);
    }
  };

  // ============================================
  // RAZORPAY SCRIPT LOADER
  // ============================================
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // ============================================
  // CREATE ORDER
  // ============================================
  const createOrder = async () => {
    const payload = {
      shippingAddressId: selectedAddress.id,
      paymentMethod
    };
    if (couponCode) payload.couponCode = couponCode;

    console.log('📤 Creating order with payload:', payload);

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
    console.log('📥 Order response:', data);

    if (!data.success) {
      if (data.errors && data.errors.length > 0) {
        const firstError = data.errors[0];
        throw new Error(`${firstError.field}: ${firstError.message}`);
      }
      throw new Error(data.message || 'Failed to create order');
    }
    return data.data;
  };

  // ============================================
  // PLACE ORDER
  // ============================================
  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      toast.error('Please add and select a shipping address');
      return;
    }

    if (cart.items.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    setIsPlacingOrder(true);

    try {
      toast.loading('Creating order...', { id: 'place-order' });
      const order = await createOrder();
      toast.success('Order created!', { id: 'place-order' });

      // COD flow — no payment gateway
      if (paymentMethod === 'COD') {
        await clearCart();
        toast.success('Order placed successfully!');
        navigate(`/order-success/${order.id}`);
        return;
      }

      // ============================================
      // RAZORPAY FLOW
      // ============================================
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        toast.error('Failed to load payment gateway. Check your internet.');
        setIsPlacingOrder(false);
        return;
      }

      toast.loading('Initializing payment...', { id: 'payment' });
      const paymentResponse = await paymentService.createPayment(order.id);
      toast.dismiss('payment');

      if (!paymentResponse.success) {
        throw new Error(
          paymentResponse.message || 'Failed to initialize payment'
        );
      }

      const paymentData = paymentResponse.data;

      // ----- Simulated mode (Razorpay keys not configured) -----
      if (paymentData.isSimulated) {
        toast.loading('Processing payment...', { id: 'pay-sim' });

        const verifyResponse = await paymentService.verifyPayment({
          orderId: order.id,
          razorpay_order_id: paymentData.razorpayOrderId,
          razorpay_payment_id: `pay_sim_${Date.now()}`,
          razorpay_signature: 'simulated'
        });

        toast.dismiss('pay-sim');

        if (verifyResponse.success) {
          await clearCart();
          toast.success('Payment successful!');
          navigate(`/order-success/${order.id}`);
        } else {
          toast.error('Payment verification failed');
        }
        setIsPlacingOrder(false);
        return;
      }

      // ----- Live Razorpay mode -----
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
        theme: { color: '#E6B800' },
        notes: {
          orderId: order.id,
          orderNumber: paymentData.orderNumber
        },
        handler: async (response) => {
          try {
            toast.loading('Verifying payment...', { id: 'verify' });
            const verifyResponse = await paymentService.verifyPayment({
              orderId: order.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });
            toast.dismiss('verify');

            if (verifyResponse.success) {
              await clearCart();
              toast.success('Payment successful!');
              navigate(`/order-success/${order.id}`);
            } else {
              toast.error('Payment verification failed');
              setIsPlacingOrder(false);
            }
          } catch (err) {
            toast.dismiss('verify');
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

      const razorpay = new window.Razorpay(options);

      razorpay.on('payment.failed', (response) => {
        toast.error(response.error?.description || 'Payment failed');
        setIsPlacingOrder(false);
      });

      razorpay.open();
    } catch (error) {
      console.error('Place order error:', error);
      toast.dismiss('place-order');
      toast.dismiss('payment');
      toast.error(error.message || 'Failed to place order');
      setIsPlacingOrder(false);
    }
  };

  // ============================================
  // LOADING
  // ============================================
  if (loading || loadingAddresses) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader size="lg" text="Loading checkout..." />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader size="lg" text="Redirecting..." />
      </div>
    );
  }

  // ============================================
  // PRICING (matches backend logic)
  // ============================================
  const baseSubtotal = cart.subtotal;
  const makingCharges = baseSubtotal * 0.10;
  const subtotalWithMaking = baseSubtotal + makingCharges;
  const tax = (subtotalWithMaking - couponDiscount) * 0.03;
  const shipping = baseSubtotal >= 5000 ? 0 : 100;
  const total = subtotalWithMaking - couponDiscount + tax + shipping;

  return (
    <div className="container-lux py-8">
      <Breadcrumb
        items={[{ label: 'Home', link: '/' }, { label: 'Checkout' }]}
      />

      <h1 className="text-3xl font-serif font-bold text-charcoal-800 mb-8">
        Checkout
      </h1>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* ============================================
            LEFT SIDE
        ============================================ */}
        <div className="flex-1 space-y-6">
          {/* Shipping Address */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-serif font-bold text-charcoal-800 flex items-center">
                <MapPin size={20} className="mr-2 text-gold-500" />
                Shipping Address
              </h2>
              <Link
                to="/account/addresses"
                className="text-sm text-gold-600 hover:text-gold-700 font-semibold flex items-center gap-1"
              >
                <Plus size={14} /> Add New
              </Link>
            </div>

            {addresses.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded-lg">
                <MapPin size={40} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-700 font-medium mb-2">
                  No addresses found
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  Add a shipping address to continue
                </p>
                <Link
                  to="/account/addresses"
                  className="inline-flex items-center gap-1 px-5 py-2.5 bg-gold-500 text-white rounded-lg hover:bg-gold-600 transition-colors font-semibold"
                >
                  <Plus size={16} /> Add Address
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {addresses.map((address) => (
                  <label
                    key={address.id}
                    className={`flex items-start cursor-pointer p-4 border-2 rounded-lg transition-all ${
                      selectedAddress?.id === address.id
                        ? 'border-gold-500 bg-gold-50'
                        : 'border-gray-200 hover:border-gold-300'
                    } ${isPlacingOrder ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={selectedAddress?.id === address.id}
                      onChange={() => setSelectedAddress(address)}
                      disabled={isPlacingOrder}
                      className="mt-1 mr-3 text-gold-500 focus:ring-gold-500"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-charcoal-800">
                          {address.fullName}
                        </p>
                        {address.isDefault && (
                          <span className="text-xs bg-gold-100 text-gold-700 px-2 py-0.5 rounded-full font-medium">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {address.addressLine1}
                        {address.addressLine2 && `, ${address.addressLine2}`}
                      </p>
                      <p className="text-sm text-gray-600">
                        {address.city}, {address.state} {address.postalCode}
                      </p>
                      <p className="text-sm text-gray-500">{address.country}</p>
                      <p className="text-sm text-gray-500 mt-1">
                        {address.phone}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-serif font-bold text-charcoal-800 mb-4 flex items-center">
              <CreditCard size={20} className="mr-2 text-gold-500" />
              Payment Method
            </h2>

            <div className="space-y-3">
              <label
                className={`flex items-center cursor-pointer p-4 border-2 rounded-lg transition-all ${
                  paymentMethod === 'RAZORPAY'
                    ? 'border-gold-500 bg-gold-50'
                    : 'border-gray-200 hover:border-gold-300'
                } ${isPlacingOrder ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                <input
                  type="radio"
                  name="payment"
                  value="RAZORPAY"
                  checked={paymentMethod === 'RAZORPAY'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={isPlacingOrder}
                  className="mr-3 text-gold-500 focus:ring-gold-500"
                />
                <div className="flex-1">
                  <p className="font-semibold text-charcoal-800">
                    Pay Online (Razorpay)
                  </p>
                  <p className="text-sm text-gray-500">
                    Credit Card / Debit Card / UPI / Net Banking / Wallets
                  </p>
                </div>
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded font-medium">
                  Secure
                </span>
              </label>

              <label
                className={`flex items-center cursor-pointer p-4 border-2 rounded-lg transition-all ${
                  paymentMethod === 'COD'
                    ? 'border-gold-500 bg-gold-50'
                    : 'border-gray-200 hover:border-gold-300'
                } ${isPlacingOrder ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                <input
                  type="radio"
                  name="payment"
                  value="COD"
                  checked={paymentMethod === 'COD'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={isPlacingOrder}
                  className="mr-3 text-gold-500 focus:ring-gold-500"
                />
                <div>
                  <p className="font-semibold text-charcoal-800">
                    Cash on Delivery
                  </p>
                  <p className="text-sm text-gray-500">
                    Pay when you receive your order
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Coupon */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-serif font-bold text-charcoal-800 mb-4">
              Coupon Code
            </h2>
            <CouponInput
              subtotal={cart.subtotal}
              onCouponApplied={setCouponDiscount}
            />
          </div>
        </div>

        {/* ============================================
            RIGHT SIDE — ORDER SUMMARY
        ============================================ */}
        <div className="lg:w-96">
          <div className="bg-white rounded-xl shadow-lg p-6 lg:sticky lg:top-24">
            <h2 className="text-xl font-serif font-bold text-charcoal-800 mb-6">
              Order Summary
            </h2>

            {/* Items */}
            <div className="space-y-3 mb-6 max-h-64 overflow-y-auto pr-2">
              {cart.items.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-14 h-14 object-cover rounded-lg border border-gray-100"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-charcoal-800 truncate">
                      {item.product.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      Qty: {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-semibold whitespace-nowrap">
                    ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                  </p>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="space-y-2 border-t pt-4 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Base Subtotal</span>
                <span className="font-medium">
                  ₹{baseSubtotal.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">
                  Making Charges (10%)
                </span>
                <span className="font-medium">
                  ₹{Math.round(makingCharges).toLocaleString('en-IN')}
                </span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Discount</span>
                  <span className="font-medium">
                    -₹{couponDiscount.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">GST (3%)</span>
                <span className="font-medium">₹{tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Shipping</span>
                <span className="font-medium text-green-600">
                  {shipping === 0 ? 'FREE' : `₹${shipping.toFixed(2)}`}
                </span>
              </div>
            </div>

            <div className="border-t pt-4 mb-6">
              <div className="flex justify-between">
                <span className="text-lg font-bold text-charcoal-800">
                  Total
                </span>
                <span className="text-2xl font-bold text-charcoal-900">
                  ₹{total.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Place Order Button */}
            <button
              type="button"
              onClick={handlePlaceOrder}
              disabled={isPlacingOrder}
              className="w-full bg-gold-500 hover:bg-gold-600 text-white py-4 rounded-lg font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md hover:shadow-lux active:scale-[0.98]"
            >
              {isPlacingOrder ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Processing...</span>
                </>
              ) : paymentMethod === 'COD' ? (
                <>
                  <CheckCircle size={18} />
                  <span>Place Order (COD)</span>
                </>
              ) : (
                <>
                  <CreditCard size={18} />
                  <span>Pay ₹{total.toFixed(2)}</span>
                </>
              )}
            </button>

            {!selectedAddress && addresses.length > 0 && (
              <p className="text-xs text-amber-600 text-center mt-3 font-medium">
                ⚠ Please select a shipping address
              </p>
            )}

            {addresses.length === 0 && (
              <p className="text-xs text-red-500 text-center mt-3 font-medium">
                ⚠ Add a shipping address to continue
              </p>
            )}

            <p className="text-xs text-gray-500 text-center mt-4">
              {paymentMethod === 'COD'
                ? 'You will pay when the order arrives'
                : 'Secure payment powered by Razorpay'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;