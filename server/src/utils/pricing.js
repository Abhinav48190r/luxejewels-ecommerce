// Pricing calculation utility (Silverstone Jewelz style)
export const calculatePricing = (basePrice, options = {}) => {
  const {
    makingChargesPercent = 10, // 10% making charges
    gstPercent = 3, // 3% GST on jewelry
    discountPercent = 0,
    discountAmount = 0,
    shippingFee = 0,
  } = options;

  // Calculate making charges
  const makingCharges = (basePrice * makingChargesPercent) / 100;

  // Subtotal = Base Price + Making Charges
  const subtotal = basePrice + makingCharges;

  // Apply discount
  let discount = 0;
  if (discountPercent > 0) {
    discount = (subtotal * discountPercent) / 100;
  } else if (discountAmount > 0) {
    discount = discountAmount;
  }

  // After discount
  const afterDiscount = subtotal - discount;

  // GST
  const gst = (afterDiscount * gstPercent) / 100;

  // Total
  const total = afterDiscount + gst + shippingFee;

  return {
    basePrice: parseFloat(basePrice.toFixed(2)),
    makingCharges: parseFloat(makingCharges.toFixed(2)),
    subtotal: parseFloat(subtotal.toFixed(2)),
    discount: parseFloat(discount.toFixed(2)),
    afterDiscount: parseFloat(afterDiscount.toFixed(2)),
    gst: parseFloat(gst.toFixed(2)),
    shippingFee: parseFloat(shippingFee.toFixed(2)),
    total: parseFloat(total.toFixed(2)),
  };
};
