import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import Breadcrumb from '../../components/common/Breadcrumb';
import { Minus, Plus, Trash2, ArrowRight, ShoppingBag, Lock } from 'lucide-react';
import toast from 'react-hot-toast';

const CartPage = () => {
  const { cart, loading, updateCartItem, removeCartItem, clearCart } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [updating, setUpdating] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) navigate('/login');
  }, [isAuthenticated, navigate]);

  const handleQuantityChange = async (itemId, newQty) => {
    if (newQty < 1) return;
    setUpdating(itemId);
    try {
      const result = await updateCartItem(itemId, newQty);
      if (!result.success) toast.error(result.message);
    } finally {
      setUpdating(null);
    }
  };

  const handleRemove = async (itemId) => {
    setUpdating(itemId);
    try {
      const result = await removeCartItem(itemId);
      if (result.success) toast.success('Removed from bag');
    } finally {
      setUpdating(null);
    }
  };

  const handleClearCart = async () => {
    if (!window.confirm('Empty your shopping bag?')) return;
    const result = await clearCart();
    if (result.success) toast.success('Bag emptied');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  // ============================================
  // EMPTY STATE
  // ============================================
  if (cart.items.length === 0) {
    return (
      <div className="bg-ivory-100 min-h-screen">
        <div className="container-lux py-12">
          <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'Shopping Bag' }]} />
        </div>
        <div className="container-lux py-16">
          <div className="max-w-md mx-auto text-center">
            <div className="w-20 h-20 mx-auto bg-ivory-200 flex items-center justify-center mb-8">
              <ShoppingBag size={32} className="text-taupe-400" strokeWidth={1.5} />
            </div>
            <h1 className="font-serif text-3xl md:text-4xl text-ink-900 mb-4">
              Your bag is empty
            </h1>
            <p className="text-taupe-500 mb-10 leading-relaxed">
              Start adding your favorite pieces and they'll appear here.
            </p>
            <Link to="/products" className="btn btn-primary group inline-flex">
              Explore Collection
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ============================================
  // PRICING (matches backend)
  // ============================================
  const baseSubtotal = cart.subtotal;
  const makingCharges = baseSubtotal * 0.10;
  const subtotalWithMaking = baseSubtotal + makingCharges;
  const tax = subtotalWithMaking * 0.03;
  const shipping = baseSubtotal >= 5000 ? 0 : 100;
  const total = subtotalWithMaking + tax + shipping;

  return (
    <div className="bg-ivory-100 min-h-screen">
      <div className="container-lux py-8 lg:py-12">
        <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'Shopping Bag' }]} />

        <div className="mt-6 mb-10">
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-ink-900">
            Shopping Bag
          </h1>
          <p className="text-taupe-500 mt-2">
            {cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'} in your bag
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-12">
          {/* ==========================================
              CART ITEMS
          ========================================== */}
          <div className="flex-1">
            <div className="divide-y divide-taupe-200 border-t border-b border-taupe-200">
              {cart.items.map((item) => (
                <div key={item.id} className="py-6 flex gap-5">
                  {/* Image */}
                  <Link to={`/products/${item.product.slug}`} className="flex-shrink-0">
                    <div className="w-24 h-32 lg:w-28 lg:h-36 bg-ivory-200 overflow-hidden">
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                  </Link>

                  {/* Info */}
                  <div className="flex-1 flex flex-col">
                    <div className="flex justify-between gap-4">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-400 mb-1.5">
                          {item.product.category?.name || 'Jewelry'}
                        </p>
                        <Link to={`/products/${item.product.slug}`}>
                          <h3 className="font-serif text-lg text-ink-900 hover:text-gold-600 transition-colors">
                            {item.product.name}
                          </h3>
                        </Link>
                        {item.variant?.size && (
                          <p className="text-xs text-taupe-500 mt-1">
                            Size: <span className="text-ink-700">{item.variant.size}</span>
                          </p>
                        )}
                      </div>

                      <button
                        onClick={() => handleRemove(item.id)}
                        disabled={updating === item.id}
                        className="text-taupe-400 hover:text-blush-500 transition-colors disabled:opacity-40"
                        aria-label="Remove"
                      >
                        <Trash2 size={16} strokeWidth={1.75} />
                      </button>
                    </div>

                    <div className="mt-auto pt-4 flex items-end justify-between">
                      {/* Quantity */}
                      <div className="flex items-center border border-taupe-300">
                        <button
                          onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                          disabled={updating === item.id || item.quantity <= 1}
                          className="w-9 h-9 flex items-center justify-center hover:bg-ivory-200 transition-colors disabled:opacity-30"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="w-10 text-center text-sm font-medium">{item.quantity}</span>
                        <button
                          onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                          disabled={updating === item.id}
                          className="w-9 h-9 flex items-center justify-center hover:bg-ivory-200 transition-colors disabled:opacity-30"
                        >
                          <Plus size={13} />
                        </button>
                      </div>

                      {/* Price */}
                      <div className="text-right">
                        <p className="font-serif text-lg text-ink-900">
                          ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                        </p>
                        <p className="text-xs text-taupe-400 mt-0.5">
                          ₹{item.price.toLocaleString('en-IN')} each
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <Link
                to="/products"
                className="group inline-flex items-center gap-3 text-sm font-medium uppercase tracking-[0.2em] text-ink-900 hover:text-gold-500 transition-colors"
              >
                <span className="w-8 h-px bg-ink-900 group-hover:w-14 group-hover:bg-gold-500 transition-all duration-500" />
                Continue Shopping
              </Link>

              <button
                onClick={handleClearCart}
                className="text-xs uppercase tracking-[0.15em] text-taupe-500 hover:text-blush-500 transition-colors"
              >
                Empty Bag
              </button>
            </div>
          </div>

          {/* ==========================================
              ORDER SUMMARY
          ========================================== */}
          <div className="lg:w-96">
            <div className="lg:sticky lg:top-28">
              <div className="bg-ivory-200 p-8">
                <h2 className="font-serif text-2xl text-ink-900 mb-6">
                  Order Summary
                </h2>

                <div className="space-y-3 text-sm">
                  <SummaryRow label="Subtotal" value={`₹${baseSubtotal.toLocaleString('en-IN')}`} />
                  <SummaryRow label="Making Charges (10%)" value={`₹${Math.round(makingCharges).toLocaleString('en-IN')}`} />
                  <SummaryRow label="GST (3%)" value={`₹${Math.round(tax).toLocaleString('en-IN')}`} />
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
                  onClick={() => navigate('/checkout')}
                  className="w-full btn btn-primary justify-center mt-8"
                >
                  Proceed to Checkout
                  <ArrowRight size={16} />
                </button>

                <div className="flex items-center gap-2 justify-center mt-5 text-xs text-taupe-500">
                  <Lock size={12} />
                  Secure checkout · SSL encrypted
                </div>

                {baseSubtotal < 5000 && (
                  <div className="mt-6 p-4 bg-white/60 border-l-2 border-gold-500">
                    <p className="text-xs text-taupe-600">
                      Add <span className="font-semibold text-ink-900">
                        ₹{(5000 - baseSubtotal).toLocaleString('en-IN')}
                      </span> more for complimentary shipping.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const SummaryRow = ({ label, value, valueClass = 'text-ink-900' }) => (
  <div className="flex justify-between items-center">
    <span className="text-taupe-500">{label}</span>
    <span className={`font-medium ${valueClass}`}>{value}</span>
  </div>
);

export default CartPage;