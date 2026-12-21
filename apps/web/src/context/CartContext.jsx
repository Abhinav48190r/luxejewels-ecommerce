import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { cartService } from '../services/cartService';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

// The bag works with or without an account:
// - signed in → the server cart
// - guest     → kept in this browser and priced by the server (POST /cart/guest-quote),
//               then moved into the account's cart as soon as the shopper signs in.
const GUEST_KEY = 'luxe-guest-bag';
const MAX_QTY = 10;

const readGuest = () => {
  try {
    const v = JSON.parse(localStorage.getItem(GUEST_KEY) || '[]');
    if (!Array.isArray(v)) return [];
    // re-key every line (older bags used long keys) and merge any duplicates
    const out = [];
    for (const it of v) {
      if (!it || (!it.productId && !it.kitId)) continue;
      const key = lineKey(it);
      const same = out.find((x) => x.key === key);
      if (same) same.quantity = Math.min(MAX_QTY, same.quantity + (Number(it.quantity) || 1));
      else out.push({ ...it, key });
    }
    return out;
  } catch { return []; }
};
const writeGuest = (items) => {
  try { localStorage.setItem(GUEST_KEY, JSON.stringify(items)); } catch { /* private mode: bag lives for this tab only */ }
};
// same choices → same line (keys sorted so {a,b} and {b,a} match)
const stable = (v) => (v && typeof v === 'object'
  ? Array.isArray(v) ? `[${v.map(stable).join(',')}]` : `{${Object.keys(v).sort().map((k) => `${k}:${stable(v[k])}`).join(',')}}`
  : String(v ?? ''));
// short, fixed-length key: a set's choices (parts, counts, sizes) can be hundreds of characters long
const hash = (str) => {
  let h1 = 5381, h2 = 52711;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = (h1 * 33) ^ c; h2 = (h2 * 33) ^ c; }
  return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
};
const lineKey = ({ productId, kitId, selection }) => `${kitId ? `k:${kitId}` : `p:${productId}`}:${hash(stable(selection || {}))}`;

const EMPTY = { items: [], subtotal: 0, itemCount: 0, totals: null, unavailableCount: 0, delivery: null };
const toCart = (d) => ({
  items: d?.items || [],
  subtotal: d?.subtotal || 0,
  itemCount: d?.itemCount || 0,
  totals: d?.totals || null,
  unavailableCount: d?.unavailableCount || 0,
  delivery: d?.delivery || null, // { minDays, maxDays } for the whole bag
});

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState(EMPTY);
  // true until the first load finishes, so pages don't mistake "not loaded yet" for "empty bag"
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bagOpen, setBagOpen] = useState(false);
  const [adding, setAdding] = useState(false); // drawer shows "Adding…" while the server confirms
  const openBag = useCallback(() => setBagOpen(true), []);
  const closeBag = useCallback(() => setBagOpen(false), []);
  const merging = useRef(false);

  // ---------- guest pricing ----------
  const priceGuest = useCallback(async (items = readGuest()) => {
    if (items.length === 0) { setCart(EMPTY); return EMPTY; }
    const r = await cartService.guestQuote(items);
    const next = toCart(r.data);
    setCart(next);
    return next;
  }, []);

  const loadCart = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      if (!isAuthenticated) { await priceGuest(); return; }
      const response = await cartService.getCart();
      if (response.success && response.data) setCart(toCart(response.data));
    } catch (err) {
      setError(err.response?.data?.message || 'We could not load your bag.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, priceGuest]);

  // ---------- signing in: move the guest bag into the account ----------
  useEffect(() => {
    if (!isAuthenticated) { loadCart(); return; }
    const guest = readGuest();
    if (guest.length === 0 || merging.current) { loadCart(); return; }
    merging.current = true;
    (async () => {
      try {
        const r = await cartService.mergeGuestBag(guest.map((it) => ({ key: it.key, quantity: it.quantity, ...(it.kitId ? { kitId: it.kitId } : { productId: it.productId }), ...(it.selection ? { selection: it.selection } : {}) })));
        writeGuest([]);
        const failed = r.meta?.failed || [];
        if (failed.length) toast.error(`${failed.length} item(s) from your bag are no longer available and were left out.`);
        if (r.success) { setCart(toCart(r.data)); setLoading(false); }
        else await loadCart();
      } catch {
        // keep the browser bag so the next sign-in tries again
        await loadCart();
      } finally {
        merging.current = false;
      }
    })();
  }, [isAuthenticated, loadCart]);

  // ---------- actions (same API for guests and accounts) ----------
  const addToCart = async (productId, variantId = null, quantity = 1, kitId = null, selection = null, { openBag = false } = {}) => {
    if (!productId && !kitId) return { success: false, message: 'Either productId or kitId is required' };
    const qty = Math.min(MAX_QTY, Math.max(1, Number(quantity) || 1));
    // open the bag straight away so the click feels instant; the line appears when confirmed
    if (openBag) setBagOpen(true);
    setAdding(true);
    try {
      if (isAuthenticated) {
        const payload = { quantity: qty, ...(kitId ? { kitId } : { productId, ...(variantId ? { variantId } : {}) }), ...(selection ? { selection } : {}) };
        const response = await cartService.addToCart(payload);
        if (!response.success) { setBagOpen(false); return { success: false, message: response.message || 'Failed to add' }; }
        await loadCart();
      } else {
        const prev = readGuest();
        const entry = { productId: kitId ? null : productId, kitId: kitId || null, selection: selection || {}, quantity: qty };
        const key = lineKey(entry);
        const found = prev.find((x) => x.key === key);
        const next = found
          ? prev.map((x) => (x.key === key ? { ...x, quantity: Math.min(MAX_QTY, x.quantity + qty) } : x))
          : [...prev, { ...entry, key }];
        const priced = await priceGuest(next);
        // the server refuses options that don't exist — don't keep a line nobody can buy
        const line = priced.items.find((i) => i.id === key);
        if (!line || line.available === false) {
          writeGuest(prev);
          await priceGuest(prev);
          setBagOpen(false);
          return { success: false, message: line?.problem || 'These options are not available right now' };
        }
        writeGuest(next);
      }
      return { success: true, message: kitId ? 'Set added to your bag' : 'Added to your bag' };
    } catch (err) {
      setBagOpen(false);
      return { success: false, message: err.response?.data?.message || 'Could not add to your bag' };
    } finally {
      setAdding(false);
    }
  };

  const updateCartItem = async (itemId, quantity) => {
    try {
      if (isAuthenticated) {
        const response = await cartService.updateCartItem(itemId, { quantity });
        if (!response.success) return { success: false, message: response.message };
        await loadCart();
      } else {
        const next = readGuest().map((x) => (x.key === itemId ? { ...x, quantity: Math.min(MAX_QTY, Math.max(1, quantity)) } : x));
        writeGuest(next);
        await priceGuest(next);
      }
      return { success: true, message: 'Bag updated' };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to update your bag' };
    }
  };

  const removeCartItem = async (itemId) => {
    try {
      if (isAuthenticated) {
        const response = await cartService.removeCartItem(itemId);
        if (!response.success) return { success: false, message: response.message };
        await loadCart();
      } else {
        const next = readGuest().filter((x) => x.key !== itemId);
        writeGuest(next);
        await priceGuest(next);
      }
      return { success: true, message: 'Removed from your bag' };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to remove item' };
    }
  };

  const clearCart = async () => {
    try {
      if (isAuthenticated) await cartService.clearCart();
      writeGuest([]);
      setCart(EMPTY);
      return { success: true, message: 'Bag cleared' };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to clear your bag' };
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        error,
        isGuest: !isAuthenticated,
        addToCart,
        updateCartItem,
        removeCartItem,
        clearCart,
        loadCart,
        bagOpen,
        adding,
        openBag,
        closeBag,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
