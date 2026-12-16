import wishlistService from "../services/wishlistService.js";
import { sendSuccess } from "../utils/response.js";

class WishlistController {
  async getWishlist(req, res, next) {
    try {
      const wishlist = await wishlistService.getWishlist(req.user.id);
      sendSuccess(res, "Wishlist retrieved successfully", wishlist);
    } catch (error) {
      next(error);
    }
  }

  async addToWishlist(req, res, next) {
    try {
      const { productId, kitId } = req.body;
      const item = await wishlistService.addToWishlist(req.user.id, { productId, kitId });
      sendSuccess(res, "Item added to wishlist successfully", item, null, 201);
    } catch (error) {
      next(error);
    }
  }

  async removeFromWishlist(req, res, next) {
    try {
      const result = await wishlistService.removeFromWishlist(
        req.user.id,
        req.params.id,
      );
      sendSuccess(res, "Item removed from wishlist successfully", result);
    } catch (error) {
      next(error);
    }
  }

  async moveToCart(req, res, next) {
    try {
      const cartItem = await wishlistService.moveToCart(
        req.user.id,
        req.params.id,
      );
      sendSuccess(res, "Item moved to cart successfully", cartItem, null, 201);
    } catch (error) {
      next(error);
    }
  }
}

export default new WishlistController();
