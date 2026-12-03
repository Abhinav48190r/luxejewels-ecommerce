import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartService } from '../services/cartService';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState({
    items: [],
    subtotal: 0,
    itemCount: 0,
    totals: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart({ items: [], subtotal: 0, itemCount: 0, totals: null });
      return;
    }

    try {
      setLoading(true);
      setError('');
      const response = await cartService.getCart();

      if (response.success && response.data) {
        setCart({
          items: response.data.items || [],
          subtotal: response.data.subtotal || 0,
          itemCount: response.data.itemCount || 0,
          totals: response.data.totals || null,
          unavailableCount: response.data.unavailableCount || 0,
        });
      }
    } catch (error) {
      setError(error.response?.data?.message || 'We could not load your bag.');
      console.error('[Cart] Failed to load:', {
        status: error.response?.status,
        message: error.response?.data?.message || error.message,
      });
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const addToCart = async (
    productId,
    variantId = null,
    quantity = 1,
    kitId = null,
    selection = null // customer's choices (metal, colour, size, stone, set parts) — priced by the server
  ) => {
    if (!isAuthenticated) {
      return { success: false, message: 'Please sign in to add items' };
    }

    try {
      const payload = { quantity };
      if (selection) payload.selection = selection;

      if (kitId) {
        payload.kitId = kitId;
      } else if (productId) {
        payload.productId = productId;
        if (variantId) payload.variantId = variantId;
      } else {
        return {
          success: false,
          message: 'Either productId or kitId is required',
        };
      }

      const response = await cartService.addToCart(payload);

      if (response.success) {
        await loadCart();
        return {
          success: true,
          message: kitId ? 'Kit added to bag' : 'Item added to cart',
        };
      }

      return { success: false, message: response.message || 'Failed to add' };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to add to cart';
      console.error('[Cart] addToCart failed:', error.response?.data || error.message);
      return { success: false, message };
    }
  };

  const updateCartItem = async (itemId, quantity) => {
    try {
      const response = await cartService.updateCartItem(itemId, { quantity });
      if (response.success) {
        await loadCart();
        return { success: true, message: 'Cart updated' };
      }
      return { success: false, message: response.message };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update cart';
      return { success: false, message };
    }
  };

  const removeCartItem = async (itemId) => {
    try {
      const response = await cartService.removeCartItem(itemId);
      if (response.success) {
        await loadCart();
        return { success: true, message: 'Item removed from cart' };
      }
      return { success: false, message: response.message };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to remove item';
      return { success: false, message };
    }
  };

  const clearCart = async () => {
    try {
      const response = await cartService.clearCart();
      if (response.success) {
        setCart({ items: [], subtotal: 0, itemCount: 0, totals: null });
        return { success: true, message: 'Cart cleared' };
      }
      return { success: false, message: response.message };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to clear cart';
      return { success: false, message };
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        error,
        addToCart,
        updateCartItem,
        removeCartItem,
        clearCart,
        loadCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};