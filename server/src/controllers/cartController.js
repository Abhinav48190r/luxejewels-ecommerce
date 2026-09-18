import cartService from "../services/cartService.js";
import { sendSuccess } from "../utils/response.js";

class CartController {
  async getCart(req, res, next) {
    try {
      const cart = await cartService.getCart(req.user.id);
      sendSuccess(res, "Cart retrieved successfully", cart);
    } catch (error) {
      next(error);
    }
  }

  async addToCart(req, res, next) {
    try {
      const { productId, variantId, quantity } = req.body;
      const cart = await cartService.addToCart(
        req.user.id,
        productId,
        variantId,
        quantity,
      );
      sendSuccess(res, "Item added to cart successfully", cart, null, 201);
    } catch (error) {
      next(error);
    }
  }

  async updateCartItem(req, res, next) {
    try {
      const { quantity } = req.body;
      const result = await cartService.updateCartItem(
        req.user.id,
        req.params.id,
        quantity,
      );
      sendSuccess(res, "Cart item updated successfully", result);
    } catch (error) {
      next(error);
    }
  }

  async removeCartItem(req, res, next) {
    try {
      const result = await cartService.removeCartItem(
        req.user.id,
        req.params.id,
      );
      sendSuccess(res, "Item removed from cart successfully", result);
    } catch (error) {
      next(error);
    }
  }

  async clearCart(req, res, next) {
    try {
      const result = await cartService.clearCart(req.user.id);
      sendSuccess(res, "Cart cleared successfully", result);
    } catch (error) {
      next(error);
    }
  }
}

export default new CartController();
