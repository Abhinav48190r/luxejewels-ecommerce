import cartService from "../services/cartService.js";
import { sendSuccess } from "../utils/response.js";

class CartController {
  async getCart(req, res, next) {
    try {
      // ?coupon=CODE previews the coupon (making charges only) with server totals
      const couponCode = typeof req.query.coupon === "string" && req.query.coupon.trim() ? req.query.coupon.trim() : null;
      const cart = await cartService.getCart(req.user.id, { couponCode });
      sendSuccess(res, "Cart retrieved successfully", cart);
    } catch (error) {
      next(error);
    }
  }

  async guestQuote(req, res, next) {
    try {
      const cart = await cartService.quoteGuestBag(req.body?.items || []);
      res.json({ success: true, message: "Guest bag priced", data: cart });
    } catch (error) {
      next(error);
    }
  }

  async addToCart(req, res, next) {
    try {
      const { productId, variantId, quantity, kitId } = req.body;
      // customer's choices (metal, colour, size, stone, set components); validated by the server
      const selection = req.body.selection && typeof req.body.selection === "object" ? req.body.selection : null;

      // Must have either productId or kitId
      if (!productId && !kitId) {
        return res.status(400).json({
          success: false,
          message: "Either productId or kitId is required",
        });
      }

      const qty = quantity === undefined ? 1 : Number(quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
        return res.status(400).json({
          success: false,
          message: "Quantity must be a whole number between 1 and 100",
        });
      }

      const cart = await cartService.addToCart(
        req.user.id,
        productId || null,
        variantId || null,
        qty,
        kitId || null,
        selection,
      );
      sendSuccess(res, "Item added to cart successfully", cart, null, 201);
    } catch (error) {
      next(error);
    }
  }

  async updateCartItem(req, res, next) {
    try {
      const qty = Number(req.body.quantity);
      if (!Number.isInteger(qty) || qty < 0 || qty > 100) {
        return res.status(400).json({
          success: false,
          message: "Quantity must be a whole number between 0 and 100",
        });
      }
      const result = await cartService.updateCartItem(
        req.user.id,
        req.params.id,
        qty,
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
