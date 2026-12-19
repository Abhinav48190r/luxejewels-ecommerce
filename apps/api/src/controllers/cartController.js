import { CART_MAX_QTY } from "@luxe/shared/catalogue";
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
      if (!Number.isInteger(qty) || qty < 1 || qty > CART_MAX_QTY) {
        return res.status(400).json({
          success: false,
          message: `Quantity must be a whole number from 1 to ${CART_MAX_QTY}`,
        });
      }

      await cartService.addToCart(
        req.user.id,
        productId || null,
        variantId || null,
        qty,
        kitId || null,
        selection,
      );
      // every change answers with the whole bag, priced again
      sendSuccess(res, "Item added to cart successfully", await cartService.getCart(req.user.id), null, 201);
    } catch (error) {
      next(error);
    }
  }

  async updateCartItem(req, res, next) {
    try {
      const qty = Number(req.body.quantity);
      if (!Number.isInteger(qty) || qty < 0 || qty > CART_MAX_QTY) {
        return res.status(400).json({
          success: false,
          message: `Quantity must be a whole number from 0 to ${CART_MAX_QTY}`,
        });
      }
      await cartService.updateCartItem(req.user.id, req.params.id, qty);
      sendSuccess(res, "Cart item updated successfully", await cartService.getCart(req.user.id));
    } catch (error) {
      next(error);
    }
  }

  async removeCartItem(req, res, next) {
    try {
      await cartService.removeCartItem(req.user.id, req.params.id);
      sendSuccess(res, "Item removed from cart successfully", await cartService.getCart(req.user.id));
    } catch (error) {
      next(error);
    }
  }

  // on sign-in: the browser's bag joins the account's
  async mergeGuestBag(req, res, next) {
    try {
      const { added, failed } = await cartService.mergeGuestBag(req.user.id, req.body?.items);
      sendSuccess(res, added ? `${added} item(s) added to your bag` : "Bag up to date", await cartService.getCart(req.user.id), { added, failed });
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
