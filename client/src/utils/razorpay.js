// Opens Razorpay for an existing order and verifies the payment on our server.
// Used by checkout (first try) and by the order page ("Complete payment"), so a
// closed or failed payment never forces the customer to place a second order.
import { paymentService } from '../services/paymentService';

const loadScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

/**
 * Resolves with { status: 'paid' | 'dismissed' | 'failed', message? }.
 * Never rejects — callers just branch on status.
 */
export async function payForOrder({ orderId, user, address }) {
  try {
    const res = await paymentService.createPayment(orderId);
    if (!res.success) return { status: 'failed', message: res.message || 'Could not start the payment' };
    const p = res.data;

    const verify = async (r) => {
      const v = await paymentService.verifyPayment({
        orderId,
        razorpay_order_id: r.razorpay_order_id,
        razorpay_payment_id: r.razorpay_payment_id,
        razorpay_signature: r.razorpay_signature,
      });
      return v.success ? { status: 'paid' } : { status: 'failed', message: v.message || 'We could not verify the payment' };
    };

    // Dev without Razorpay keys: the server simulates the gateway
    if (p.isSimulated) {
      return verify({ razorpay_order_id: p.razorpayOrderId, razorpay_payment_id: `pay_sim_${Date.now()}`, razorpay_signature: 'simulated' });
    }

    if (!(await loadScript())) return { status: 'failed', message: 'Could not load the payment window. Check your internet and try again.' };

    return await new Promise((resolve) => {
      let settled = false;
      let lastError = '';
      const done = (r) => { if (!settled) { settled = true; resolve(r); } };
      const rzp = new window.Razorpay({
        key: p.key,
        amount: p.amount,
        currency: p.currency,
        name: 'LuxeJewels',
        description: `Order ${p.orderNumber}`,
        order_id: p.razorpayOrderId,
        prefill: {
          name: address?.fullName || user?.name || '',
          email: user?.email || '',
          contact: address?.phone || '',
        },
        theme: { color: '#A16207' }, // brand accent (Razorpay needs a literal colour)
        notes: { orderId, orderNumber: p.orderNumber },
        handler: async (r) => {
          try { done(await verify(r)); } catch (e) { done({ status: 'failed', message: e.response?.data?.message || 'We could not verify the payment' }); }
        },
        modal: { ondismiss: () => done(lastError ? { status: 'failed', message: lastError } : { status: 'dismissed' }) },
      });
      // Razorpay lets the customer retry inside the same window, so only note the error here;
      // the promise settles when the window is closed or a payment succeeds.
      rzp.on('payment.failed', (r) => { lastError = r.error?.description || 'Payment failed'; });
      rzp.open();
    });
  } catch (e) {
    return { status: 'failed', message: e.response?.data?.message || e.message || 'Payment could not be started' };
  }
}
