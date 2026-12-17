import { createContext, useContext, useState, useEffect } from 'react';
import { wishlistService } from '../services/wishlistService';
import { useAuth } from './AuthContext';

const WishlistContext = createContext();

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within WishlistProvider');
  }
  return context;
};

export const WishlistProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(false);

  // Load wishlist when user is authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadWishlist();
    } else {
      setWishlist([]);
    }
  }, [isAuthenticated]);

  // Load wishlist
  const loadWishlist = async () => {
    try {
      setLoading(true);
      const response = await wishlistService.getWishlist();
      if (response.success) {
        setWishlist(response.data);
      }
    } catch (error) {
      console.error('Failed to load wishlist:', error);
    } finally {
      setLoading(false);
    }
  };

  // Add to wishlist
  // addToWishlist(productId) or addToWishlist({ productId } | { kitId })
  const addToWishlist = async (target) => {
    try {
      const body = typeof target === 'object' && target ? { productId: target.productId || undefined, kitId: target.kitId || undefined } : { productId: target };
      const response = await wishlistService.addToWishlist(body);
      
      if (response.success) {
        await loadWishlist();
        return { success: true, message: 'Added to wishlist' };
      }
      
      return { success: false, message: response.message };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to add to wishlist';
      return { success: false, message };
    }
  };

  // Remove from wishlist
  const removeFromWishlist = async (itemId) => {
    try {
      const response = await wishlistService.removeFromWishlist(itemId);
      
      if (response.success) {
        await loadWishlist();
        return { success: true, message: 'Removed from wishlist' };
      }
      
      return { success: false, message: response.message };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to remove from wishlist';
      return { success: false, message };
    }
  };

  // Move to cart
  const moveToCart = async (itemId) => {
    try {
      const response = await wishlistService.moveToCart(itemId);
      
      if (response.success) {
        await loadWishlist();
        return { success: true, message: 'Moved to cart' };
      }
      
      return { success: false, message: response.message };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to move to cart';
      return { success: false, message };
    }
  };

  // Check if product is in wishlist
  // works for a product id or a set id
  const isInWishlist = (id) => wishlist.some((item) => item.product?.id === id || item.kit?.id === id);

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        loading,
        addToWishlist,
        removeFromWishlist,
        moveToCart,
        isInWishlist,
        loadWishlist
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};