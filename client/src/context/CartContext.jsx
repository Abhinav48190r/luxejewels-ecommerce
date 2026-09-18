import { createContext, useContext, useState, useEffect } from 'react';
import { cartService } from '../services/cartService';
import { useAuth } from './AuthContext';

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
  const [cart, setCart] = useState({ items: [], subtotal: 0, itemCount: 0 });
  const [loading, setLoading] = useState(false);

  // Load cart when user is authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadCart();
    } else {
      setCart({ items: [], subtotal: 0, itemCount: 0 });
    }
  }, [isAuthenticated]);

  // Load cart
  const loadCart = async () => {
    try {
      setLoading(true);
      const response = await cartService.getCart();
      if (response.success) {
        setCart(response.data);
      }
    } catch (error) {
      console.error('Failed to load cart:', error);
    } finally {
      setLoading(false);
    }
  };

  // Add to cart
  const addToCart = async (productId, variantId = null, quantity = 1) => {
    try {
      const response = await cartService.addToCart({
        productId,
        variantId,
        quantity
      });
      
      if (response.success) {
        await loadCart();
        return { success: true, message: 'Item added to cart' };
      }
      
      return { success: false, message: response.message };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to add to cart';
      return { success: false, message };
    }
  };

  // Update cart item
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

  // Remove cart item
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

  // Clear cart
  const clearCart = async () => {
    try {
      const response = await cartService.clearCart();
      
      if (response.success) {
        setCart({ items: [], subtotal: 0, itemCount: 0 });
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
        addToCart,
        updateCartItem,
        removeCartItem,
        clearCart,
        loadCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
};