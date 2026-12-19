// Cash on delivery: who may pay in cash, and the hook for the M6 OTP check.

// Income Tax Act s.269ST: a business may not take ₹2,00,000 or more in cash for one transaction.
export const COD_LEGAL_MAX = 199999;

/** Cash-on-delivery limit for an order total, from settings, never at or above ₹2,00,000. */
export const codLimit = (settingsLimit) => Math.min(Number(settingsLimit) || COD_LEGAL_MAX, COD_LEGAL_MAX);

/**
 * Runs before a cash-on-delivery order is placed. M6 will send an OTP to the customer's phone here
 * and refuse the order until it is confirmed; for now every COD order is allowed.
 * @returns {Promise<{ ok: true } | { ok: false, message: string }>}
 */
export async function beforeCodOrder(/* { userId, total, phone } */) {
  return { ok: true };
}
