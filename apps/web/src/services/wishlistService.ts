// Wishlist: the account's list on the server, or a guest's list kept in this browser.
import { apiDelete, apiGet, apiPost } from "../lib/api";
import type { CardProduct } from "../components/product/ProductCard";

/** A set as the wishlist returns it (enough for a set card). */
export interface WishlistKit {
  id: string;
  name: string;
  slug: string;
  kitType?: string;
  image?: string | null;
  images?: { url?: string; altText?: string | null }[];
  basePrice?: number | string | null;
  displayPrice?: number | string | null;
}

export interface WishlistItem {
  /** row id for an account; the product or set id for a guest */
  id: string;
  type: "PRODUCT" | "KIT";
  product: CardProduct | null;
  kit: WishlistKit | null;
}

/** What a guest's browser keeps: just the ids, newest first. */
export interface GuestIds {
  productIds: string[];
  kitIds: string[];
}

export type WishlistTarget = { productId: string } | { kitId: string };

export const wishlistService = {
  getWishlist: () => apiGet<WishlistItem[]>("/wishlist"),
  addToWishlist: (target: WishlistTarget) => apiPost<unknown>("/wishlist/add", target),
  removeFromWishlist: (id: string) => apiDelete(`/wishlist/${encodeURIComponent(id)}`),
  moveToCart: (id: string) => apiPost<unknown>(`/wishlist/${encodeURIComponent(id)}/move-to-cart`),
  /** today's cards for a guest's saved ids (hidden pieces are left out) */
  guestItems: (ids: GuestIds) => apiPost<WishlistItem[]>("/wishlist/guest", ids),
  /** on sign-in: add the guest's ids to the account */
  merge: (ids: GuestIds) => apiPost<WishlistItem[], { added: number; skipped: number }>("/wishlist/merge", ids),
};
