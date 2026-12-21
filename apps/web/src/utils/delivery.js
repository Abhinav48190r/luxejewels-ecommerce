// Words for how and when a piece reaches the customer. The facts (`delivery`) come from the server:
// { state, left, canMake, makeDays, minDays, maxDays }.
import { CART_MAX_QTY } from '@luxe/shared/catalogue';

const dateIn = (days) => new Date(Date.now() + days * 86400000).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

/** "Get it by Fri, 26 Dec" */
export const byDate = (maxDays) => (maxDays == null ? '' : `Get it by ${dateIn(maxDays)}`);

const makingTime = (days) => (days > 0 ? `about ${days} ${days === 1 ? 'day' : 'days'} to make` : '');

/** The same piece for `qty`: ready stock covers all of it, or it is made, or it can't be bought. */
export function deliveryFor(delivery, qty = 1) {
  if (!delivery) return null;
  const { left, canMake, makeDays, maxDays } = delivery;
  const state = left >= qty ? 'ready' : canMake ? 'made-to-order' : 'out';
  const shipDays = maxDays == null ? null : maxDays - (delivery.state === 'made-to-order' ? makeDays : 0);
  const days = state === 'out' || shipDays == null ? null : shipDays + (state === 'made-to-order' ? makeDays : 0);
  const title = state === 'ready' ? 'Ready to ship' : state === 'made-to-order' ? 'Made to order' : left > 0 ? `Only ${left} left` : 'Sold out';
  const detail = state === 'out'
    ? (left > 0 ? `Choose ${left} or fewer.` : 'Try another size or metal.')
    : [
      state === 'ready' && !canMake && left <= 5 ? `Only ${left} left` : '',
      state === 'made-to-order' && left > 0 ? `Only ${left} ready, so all ${qty} are made for you` : '',
      state === 'made-to-order' ? makingTime(makeDays) : '',
      byDate(days),
    ].filter(Boolean).join(' · ');
  return { state, title, detail };
}

/** Most of this piece one bag line can hold. */
export const maxQty = (delivery) => (!delivery || delivery.canMake ? CART_MAX_QTY : Math.min(CART_MAX_QTY, Math.max(1, delivery.left)));

/** One line for a bag item; its facts are already for the quantity in the bag. */
export function bagDelivery(delivery) {
  if (!delivery || delivery.state === 'out') return '';
  return delivery.state === 'ready' ? 'Ready to ship' : ['Made to order', makingTime(delivery.makeDays)].filter(Boolean).join(' · ');
}
