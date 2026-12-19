// Format currency in INR
export const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

// Format currency in INR without decimals
export const formatCurrencyINR = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

// Format date
export const formatDate = (date) => {
  return new Date(date).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

// Format date with time
export const formatDateTime = (date) => {
  return new Date(date).toLocaleString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Calculate discount percentage
export const calculateDiscount = (price, comparePrice) => {
  if (!comparePrice || comparePrice <= price) return 0;
  return Math.round(((comparePrice - price) / comparePrice) * 100);
};

// Truncate text
export const truncateText = (text, length = 100) => {
  if (!text || text.length <= length) return text;
  return text.substring(0, length) + "...";
};

// One rupee formatter for the whole shop: whole rupees, paise only when there are any
export const inr = (amount) => {
  const n = Number(amount) || 0;
  const paise = Math.round(n * 100) % 100 !== 0;
  return '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: paise ? 2 : 0, maximumFractionDigits: 2 });
};

// Customer-friendly order + payment status labels and badge styles
export const ORDER_STATUS = {
  PENDING: { label: 'Awaiting payment', tone: 'amber' },
  CONFIRMED: { label: 'Order confirmed', tone: 'gold' },
  PROCESSING: { label: 'Being crafted', tone: 'gold' },
  PACKED: { label: 'Packed', tone: 'gold' },
  SHIPPED: { label: 'On its way', tone: 'blue' },
  DELIVERED: { label: 'Delivered', tone: 'jade' },
  CANCELLED: { label: 'Cancelled', tone: 'ruby' },
  REFUNDED: { label: 'Refunded', tone: 'muted' },
};
export const PAYMENT_STATUS = {
  PENDING: 'Payment pending',
  PAID: 'Paid',
  FAILED: 'Payment failed',
  REFUNDED: 'Refunded',
  REFUND_PENDING: 'Refund pending',
  PARTIALLY_REFUNDED: 'Partly refunded',
};
// a cancelled order whose money still has to go back (PAID: cancelled before refunds were tracked)
export const refundOwed = (o) =>
  ['REFUND_PENDING', 'PARTIALLY_REFUNDED'].includes(o.paymentStatus) || (o.status === 'CANCELLED' && o.paymentStatus === 'PAID');
export const statusBadgeClass = (tone) => ({
  amber: 'bg-amber-500/10 text-amber-500 border-amber-500/30',
  gold: 'bg-gold-400/10 text-gold-500 border-gold-400/30',
  blue: 'bg-sky-500/10 text-sky-500 border-sky-500/30',
  jade: 'bg-jade-500/10 text-jade-400 border-jade-500/30',
  ruby: 'bg-ruby-500/10 text-ruby-400 border-ruby-500/30',
  muted: 'bg-white/5 text-obsidian-300 border-white/10',
}[tone] || 'bg-white/5 text-obsidian-300 border-white/10');

// Admin wording for order statuses (shorter, operational)
export const ADMIN_ORDER_STATUS = {
  PENDING: 'Pending', CONFIRMED: 'Confirmed', PROCESSING: 'Processing', PACKED: 'Packed',
  SHIPPED: 'Shipped', DELIVERED: 'Delivered', CANCELLED: 'Cancelled', REFUNDED: 'Refunded',
};
export const PAYMENT_METHOD = { COD: 'Cash on delivery', RAZORPAY: 'Online (Razorpay)', CARD: 'Card', UPI: 'UPI', NET_BANKING: 'Net banking', WALLET: 'Wallet' };
// one badge for an order, telling the admin what needs doing
export const adminOrderBadge = (o) => {
  if (refundOwed(o)) return { label: o.paymentStatus === 'PARTIALLY_REFUNDED' ? 'Partly refunded' : 'Refund pending', tone: 'amber' };
  if (o.status === 'PENDING' && o.paymentMethod !== 'COD' && o.paymentStatus !== 'PAID') return { label: 'Awaiting payment', tone: 'amber' };
  return { label: ADMIN_ORDER_STATUS[o.status] || o.status, tone: (ORDER_STATUS[o.status] || {}).tone || 'muted' };
};
