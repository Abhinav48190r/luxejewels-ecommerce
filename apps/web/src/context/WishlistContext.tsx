// The wishlist works with or without an account:
// - signed in → the server list
// - guest     → product and set ids kept in this browser, shown with today's prices
//               (POST /wishlist/guest), and added to the account as soon as the shopper signs in.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import toast from 'react-hot-toast';
import { errorMessage } from '../lib/api';
import { wishlistService, type GuestIds, type WishlistItem, type WishlistTarget } from '../services/wishlistService';
import { useAuth } from './AuthContext';
import { useCart } from './CartContext';

const GUEST_KEY = 'luxe-guest-wishlist';
/** same cap as the API's guest endpoint */
export const GUEST_WISHLIST_MAX = 50;

const EMPTY_IDS: GuestIds = { productIds: [], kitIds: [] };
const cleanIds = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 64))] : []);
const readGuest = (): GuestIds => {
  try {
    const v = JSON.parse(localStorage.getItem(GUEST_KEY) || 'null');
    if (!v || typeof v !== 'object') return EMPTY_IDS;
    return { productIds: cleanIds(v.productIds).slice(0, GUEST_WISHLIST_MAX), kitIds: cleanIds(v.kitIds).slice(0, GUEST_WISHLIST_MAX) };
  } catch { return EMPTY_IDS; }
};
const writeGuest = (ids: GuestIds) => {
  try {
    if (!ids.productIds.length && !ids.kitIds.length) localStorage.removeItem(GUEST_KEY);
    else localStorage.setItem(GUEST_KEY, JSON.stringify(ids));
  } catch { /* private mode: the list lives for this tab only */ }
};
const guestCount = (ids: GuestIds) => ids.productIds.length + ids.kitIds.length;

type Result = { success: boolean; message?: string };

interface WishlistValue {
  wishlist: WishlistItem[];
  loading: boolean;
  /** true while the list lives in this browser only */
  isGuest: boolean;
  addToWishlist: (target: string | WishlistTarget) => Promise<Result>;
  removeFromWishlist: (id: string) => Promise<Result>;
  moveToCart: (id: string) => Promise<Result>;
  isInWishlist: (id: string) => boolean;
  loadWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistValue | null>(null);

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) throw new Error('useWishlist must be used within WishlistProvider');
  return context;
};

export const WishlistProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [guestIds, setGuestIds] = useState<GuestIds>(readGuest);
  const [loading, setLoading] = useState(true);
  const merging = useRef(false);

  const loadAccount = useCallback(async () => {
    try {
      const r = await wishlistService.getWishlist();
      if (r.success) setWishlist(r.data);
    } catch (error) {
      console.error('Failed to load wishlist:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Shows a guest's saved ids as cards. Ids the API no longer returns (hidden or deleted pieces)
  // are dropped from the browser too, so the heart and the list always agree.
  const loadGuest = useCallback(async () => {
    const ids = readGuest();
    setGuestIds(ids);
    if (!guestCount(ids)) { setWishlist([]); setLoading(false); return; }
    try {
      const r = await wishlistService.guestItems(ids);
      if (!r.success) return;
      setWishlist(r.data);
      const live = new Set(r.data.map((i) => i.id));
      const kept = { productIds: ids.productIds.filter((id) => live.has(id)), kitIds: ids.kitIds.filter((id) => live.has(id)) };
      if (guestCount(kept) !== guestCount(ids)) { writeGuest(kept); setGuestIds(kept); }
    } catch (error) {
      console.error('Failed to load wishlist:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadWishlist = useCallback(() => (isAuthenticated ? loadAccount() : loadGuest()), [isAuthenticated, loadAccount, loadGuest]);

  // signing in moves the guest list into the account; signing out shows this browser's list
  useEffect(() => {
    if (!isAuthenticated) { loadGuest(); return; }
    const ids = readGuest();
    if (!guestCount(ids) || merging.current) { loadAccount(); return; }
    merging.current = true;
    (async () => {
      try {
        const r = await wishlistService.merge(ids);
        writeGuest(EMPTY_IDS);
        setGuestIds(EMPTY_IDS);
        if (r.success) {
          setWishlist(r.data);
          if (r.meta?.added) toast.success(r.message);
        }
      } catch (error) {
        // keep the browser list so the next sign-in tries again
        console.error('Failed to merge wishlist:', error);
        await loadAccount();
      } finally {
        merging.current = false;
        setLoading(false);
      }
    })();
  }, [isAuthenticated, loadAccount, loadGuest]);

  // another tab changed the guest list
  useEffect(() => {
    if (isAuthenticated) return undefined;
    const onStorage = (e: StorageEvent) => { if (e.key === GUEST_KEY) loadGuest(); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [isAuthenticated, loadGuest]);

  const addToWishlist = async (target: string | WishlistTarget): Promise<Result> => {
    const t: WishlistTarget = typeof target === 'string' ? { productId: target } : target;
    if (isAuthenticated) {
      try {
        const r = await wishlistService.addToWishlist(t);
        if (!r.success) return { success: false, message: r.message };
        await loadAccount();
        return { success: true, message: 'Added to wishlist' };
      } catch (error) {
        return { success: false, message: errorMessage(error, 'Failed to add to wishlist') };
      }
    }
    const ids = readGuest();
    if (guestCount(ids) >= GUEST_WISHLIST_MAX) return { success: false, message: `Your wishlist holds ${GUEST_WISHLIST_MAX} pieces. Sign in to save more.` };
    const next = 'kitId' in t
      ? { ...ids, kitIds: [t.kitId, ...ids.kitIds.filter((x) => x !== t.kitId)] }
      : { ...ids, productIds: [t.productId, ...ids.productIds.filter((x) => x !== t.productId)] };
    writeGuest(next);
    setGuestIds(next);
    loadGuest();
    return { success: true, message: 'Added to wishlist' };
  };

  // id may be the wishlist row id, or the product / set id (what a card knows)
  const removeFromWishlist = async (id: string): Promise<Result> => {
    if (isAuthenticated) {
      try {
        const r = await wishlistService.removeFromWishlist(id);
        if (!r.success) return { success: false, message: r.message };
        await loadAccount();
        return { success: true, message: 'Removed from wishlist' };
      } catch (error) {
        return { success: false, message: errorMessage(error, 'Failed to remove from wishlist') };
      }
    }
    const ids = readGuest();
    const next = { productIds: ids.productIds.filter((x) => x !== id), kitIds: ids.kitIds.filter((x) => x !== id) };
    writeGuest(next);
    setGuestIds(next);
    setWishlist((list) => list.filter((i) => i.id !== id && i.product?.id !== id && i.kit?.id !== id));
    return { success: true, message: 'Removed from wishlist' };
  };

  // adds the piece to the bag with its default options, then takes it off the wishlist
  const moveToCart = async (id: string): Promise<Result> => {
    if (isAuthenticated) {
      try {
        const r = await wishlistService.moveToCart(id);
        if (!r.success) return { success: false, message: r.message };
        await loadAccount();
        return { success: true, message: 'Moved to cart' };
      } catch (error) {
        return { success: false, message: errorMessage(error, 'Failed to move to cart') };
      }
    }
    const item = wishlist.find((i) => i.id === id || i.product?.id === id || i.kit?.id === id);
    if (!item) return { success: false, message: 'Wishlist item not found' };
    const added = await addToCart(item.product?.id ?? null, null, 1, item.kit?.id ?? null);
    if (added?.success === false) return { success: false, message: added.message };
    return removeFromWishlist(item.id).then(() => ({ success: true, message: 'Moved to cart' }));
  };

  // works for a product id or a set id
  const isInWishlist = (id: string) => (isAuthenticated
    ? wishlist.some((item) => item.product?.id === id || item.kit?.id === id)
    : guestIds.productIds.includes(id) || guestIds.kitIds.includes(id));

  return (
    <WishlistContext.Provider value={{ wishlist, loading, isGuest: !isAuthenticated, addToWishlist, removeFromWishlist, moveToCart, isInWishlist, loadWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
};
