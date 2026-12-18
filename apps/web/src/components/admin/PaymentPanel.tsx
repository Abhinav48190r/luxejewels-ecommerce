// Admin order page: the online payment's attempts and refunds, and sending a refund
// (the whole amount left, or part of it) for a cancelled, paid order.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CreditCard, RotateCcw, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiGet, apiPost, errorMessage } from '../../lib/api';
import Modal from '../common/Modal';
import { inr, formatDateTime, refundOwed } from '../../utils/format';

interface Attempt { id: string; razorpayOrderId: string; amount: string | number; status: 'CREATED' | 'PAID' | 'FAILED'; razorpayPaymentId: string | null; failureReason: string | null; createdAt: string }
interface Refund { id: string; amount: string | number; status: 'PENDING' | 'PROCESSED' | 'FAILED'; reason: string; razorpayPaymentId: string | null; razorpayRefundId: string | null; failureReason: string | null; createdAt: string; processedAt: string | null }
interface Payment { id: string; amount: string | number; amountRefunded: string | number; status: string; razorpayPaymentId: string | null; attempts: Attempt[]; refunds: Refund[] }
interface OrderLike { id: string; status: string; paymentStatus: string; paymentMethod: string }

const ATTEMPT_LABEL = { CREATED: 'Started', PAID: 'Paid', FAILED: 'Failed' } as const;
const REFUND_LABEL = { PENDING: 'Sent, waiting for the bank', PROCESSED: 'Refunded', FAILED: 'Failed' } as const;
const TONE: Record<string, string> = { PAID: 'text-jade-400', PROCESSED: 'text-jade-400', FAILED: 'text-ruby-400', PENDING: 'text-amber-500', CREATED: 'text-obsidian-400' };

export default function PaymentPanel({ order, canRefund, onChanged }: { order: OrderLike; canRefund: boolean; onChanged: () => void }) {
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await apiGet<Payment | null>(`/admin/orders/${order.id}/payment`);
      setPayment(r.data);
    } catch {
      setPayment(null);
    } finally {
      setLoading(false);
    }
  }, [order.id]);
  useEffect(() => { load(); }, [load]);

  if (order.paymentMethod === 'COD' || (!loading && !payment)) return null;
  if (loading) return <div className="glass-panel p-6 mb-8 flex justify-center"><Loader2 className="animate-spin text-gold-500" size={20} /></div>;
  if (!payment) return null;

  // money of the order's own payment still not refunded or on its way
  const committed = payment.refunds
    .filter((r) => r.status !== 'FAILED' && r.razorpayPaymentId === payment.razorpayPaymentId)
    .reduce((a, r) => a + Number(r.amount), 0);
  const left = Math.max(0, Math.round((Number(payment.amount) - committed) * 100) / 100);
  const owed = refundOwed(order) && left > 0;

  const openRefund = () => { setAmount(String(left)); setOpen(true); };
  const send = async (e: FormEvent) => {
    e.preventDefault();
    const n = Number(amount);
    if (!(n > 0) || n > left) { toast.error(`Enter an amount from ₹1 to ${inr(left)}`); return; }
    setSending(true);
    try {
      await apiPost(`/payments/refund/${order.id}`, { amount: n });
      toast.success(n < left ? `Partial refund of ${inr(n)} sent` : `Refund of ${inr(n)} sent`);
      setOpen(false);
      await load();
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, 'Refund failed'));
      load();
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="glass-panel p-6 mb-8" aria-labelledby="pay-heading" data-testid="payment-panel">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 id="pay-heading" className="font-serif text-xl text-obsidian-50 flex items-center gap-2"><CreditCard size={18} className="text-gold-500" aria-hidden="true" /> Online payment</h2>
        <p className="text-sm text-obsidian-300 tabular-nums">
          {inr(payment.amount)} paid{Number(payment.amountRefunded) > 0 && <> · {inr(payment.amountRefunded)} refunded</>}
        </p>
      </div>

      {owed && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 mb-5 rounded-lg border border-amber-500/40 text-sm text-amber-500" role="status">
          <span>{inr(left)} is waiting to go back to the customer.</span>
          {canRefund && (
            <button type="button" onClick={openRefund} className="btn-liquid-gold !py-2.5 !px-5 !text-xs" data-testid="approve-refund">
              <RotateCcw size={14} /> Approve refund
            </button>
          )}
        </div>
      )}

      <h3 className="text-xs uppercase tracking-[0.2em] text-obsidian-400 font-semibold mb-2">Attempts</h3>
      <ul className="text-sm divide-y divide-obsidian-700/30 mb-5">
        {payment.attempts.map((a) => (
          <li key={a.id} className="py-2 flex flex-wrap justify-between gap-2">
            <span className="font-mono text-xs text-obsidian-300">{a.razorpayOrderId}{a.razorpayPaymentId ? ` · ${a.razorpayPaymentId}` : ''}</span>
            <span className="text-xs"><span className={TONE[a.status]}>{ATTEMPT_LABEL[a.status]}</span>{a.failureReason ? ` — ${a.failureReason}` : ''} · {formatDateTime(a.createdAt)}</span>
          </li>
        ))}
      </ul>

      {payment.refunds.length > 0 && (
        <>
          <h3 className="text-xs uppercase tracking-[0.2em] text-obsidian-400 font-semibold mb-2">Refunds</h3>
          <ul className="text-sm divide-y divide-obsidian-700/30" data-testid="refund-list">
            {payment.refunds.map((r) => (
              <li key={r.id} className="py-2 flex flex-wrap justify-between gap-2">
                <span className="tabular-nums text-obsidian-100">{inr(r.amount)} <span className="text-obsidian-400">· {r.reason}</span></span>
                <span className="text-xs"><span className={TONE[r.status]}>{REFUND_LABEL[r.status]}</span>{r.failureReason ? ` — ${r.failureReason}` : ''} · {formatDateTime(r.processedAt || r.createdAt)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Send a refund" size="sm">
        <form onSubmit={send} className="space-y-4">
          <p className="text-sm text-obsidian-300">The money goes back to the customer's original payment method through Razorpay. This can't be undone.</p>
          <div>
            <label htmlFor="refund-amount" className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-500 mb-2">Amount (₹)</label>
            <input id="refund-amount" type="number" min="1" max={left} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="input-glass tabular-nums" aria-describedby="refund-hint" />
            <p id="refund-hint" className="text-xs text-obsidian-400 mt-1">Up to {inr(left)}. A smaller amount sends a partial refund.</p>
          </div>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={() => setOpen(false)} className="btn-glass">Cancel</button>
            <button type="submit" disabled={sending} className="btn-liquid-gold">{sending ? 'Sending…' : 'Send refund'}</button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
