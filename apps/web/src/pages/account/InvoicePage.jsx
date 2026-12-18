// Printable GST tax invoice (and a price-free gift slip with ?slip=1).
// Customers open their own orders; admins open any order. "Download PDF" uses the
// browser's print dialog (Save as PDF) — the page has its own print styles.
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';
import { orderService } from '../../services/orderService';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { useStoreSettings } from '../../hooks/useStoreSettings';
import Loader from '../../components/common/Loader';
import { splitGst, JEWELLERY_GST_PCT, JEWELLERY_HSN } from '@luxe/shared/tax';

const GST_RATE = JEWELLERY_GST_PCT;
const HSN = JEWELLERY_HSN;
const n2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const money = (v) => '₹' + n2(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const parse = (v) => { if (!v) return null; if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch { return null; } };

// Indian-style number to words: "Twelve Thousand Four Hundred Rupees and Fifty Paise Only"
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const two = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}`);
const three = (n) => `${n >= 100 ? ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' : '') : ''}${n % 100 ? two(n % 100) : ''}`;
export const inWords = (amount) => {
  let r = Math.floor(amount);
  const paise = Math.round((amount - r) * 100);
  if (r === 0 && paise === 0) return 'Zero Rupees Only';
  const parts = [];
  for (const [div, name] of [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand']]) {
    if (r >= div) { const q = Math.floor(r / div); parts.push(`${q < 100 ? two(q) : three(q)} ${name}`); r %= div; }
  }
  if (r) parts.push(three(r));
  if (!parts.length) parts.push('Zero');
  return `${parts.join(' ')} Rupees${paise ? ` and ${two(paise)} Paise` : ''} Only`.trim();
};

export default function InvoicePage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const slip = params.get('slip') === '1';
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const { store } = useStoreSettings();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (isAdmin ? adminService.getOrderById(id) : orderService.getOrderById(id))
      .then((r) => { if (alive) setOrder(r.data?.order || r.data); })
      .catch((e) => { if (alive) setError(e.response?.data?.message || 'We could not open this order.'); });
    return () => { alive = false; };
  }, [id, isAdmin]);

  useEffect(() => {
    if (order) document.title = `${slip ? 'Gift slip' : 'Invoice'} ${order.orderNumber} · ${store.storeName}`;
  }, [order, slip, store.storeName]);

  const back = isAdmin ? `/admin/orders/${id}` : `/account/orders/${id}`;
  if (error) return <div className="min-h-screen grid place-items-center p-6 text-center"><div><p className="text-ruby-400 mb-4">{error}</p><Link to={back} className="btn-glass">Back to the order</Link></div></div>;
  if (!order) return <div className="min-h-screen grid place-items-center"><Loader size="lg" /></div>;

  const ship = parse(order.shippingAddress) || {};
  const bill = parse(order.billingAddress) || ship;
  const items = (order.orderItems || []).filter((it) => !it.parentItemId);
  const tax = n2(order.tax);
  const gst = splitGst(tax, ship.state, store.state, GST_RATE);
  const sameState = gst.intraState;
  // split the order's taxable value over the lines by their share, so the lines add up exactly
  const linesSum = items.reduce((s, it) => s + n2(it.total), 0) || 1;
  let allocated = 0;
  const taxableOf = items.map((it, i) => {
    if (i === items.length - 1) return n2(n2(order.taxableValue) - allocated);
    const v = n2((n2(order.taxableValue) * n2(it.total)) / linesSum); allocated += v; return v;
  });
  const roundOff = n2(n2(order.total) - n2(order.taxableValue) - tax - n2(order.shippingFee));
  const cancelled = order.status === 'CANCELLED';
  // the slip hides prices, unless the customer sending a gift chose to show them
  const hidePrices = slip && !(order.isGift && order.giftHidePrices === false);
  const invNo = `INV-${order.orderNumber.replace(/^ORD-/, '')}`;
  const date = new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div className="invoice-page min-h-screen bg-[var(--color-page)] py-8 px-4 print:p-0 print:bg-white">
      <style>{`
        @media print {
          @page { size: A4; margin: 14mm; }
          body { background: #fff !important; }
          .no-print { display: none !important; }
          .invoice-sheet { box-shadow: none !important; border: 0 !important; max-width: none !important; padding: 0 !important; color: #000 !important; background: #fff !important; }
          .invoice-sheet * { color: #000 !important; border-color: #999 !important; }
          #tawk-bubble-container, iframe[title*="chat" i] { display: none !important; }
        }
      `}</style>

      <div className="no-print max-w-[820px] mx-auto mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link to={back} className="inline-flex items-center gap-2 min-h-[44px] text-sm text-obsidian-300 hover:text-gold-500"><ArrowLeft size={16} /> Back to the order</Link>
        <div className="flex gap-2">
          <Link to={slip ? `?` : `?slip=1`} className="btn-glass !py-2.5">{slip ? 'Show tax invoice' : order.isGift && order.giftHidePrices === false ? 'Gift slip (with prices)' : 'Gift slip (no prices)'}</Link>
          <button type="button" onClick={() => window.print()} className="btn-liquid-gold !py-2.5"><Printer size={16} /> Print / Save PDF</button>
        </div>
      </div>

      <article className="invoice-sheet max-w-[820px] mx-auto bg-[var(--color-surface)] border border-[var(--color-border)] p-6 sm:p-10 text-[var(--color-text)] text-sm" style={{ borderRadius: 'var(--radius-lg)' }}>
        <header className="flex flex-wrap justify-between gap-6 pb-6 border-b border-[var(--color-border-strong)]">
          <div>
            <p className="text-2xl font-bold tracking-tight">{store.storeName}</p>
            <p className="text-obsidian-400 mt-1 max-w-xs whitespace-pre-line">{store.address}</p>
            <p className="text-obsidian-400">{store.phone} · {store.email}</p>
            {!slip && store.gstin && <p className="mt-1"><span className="text-obsidian-400">GSTIN</span> <span className="font-mono">{store.gstin}</span></p>}
          </div>
          <div className="text-right">
            <h1 className="text-xl font-bold uppercase tracking-[0.12em]">{slip ? 'Gift slip' : 'Tax invoice'}</h1>
            {!slip && <p className="mt-2"><span className="text-obsidian-400">Invoice no.</span> <span className="font-mono">{invNo}</span></p>}
            <p><span className="text-obsidian-400">Order</span> <span className="font-mono">{order.orderNumber}</span></p>
            <p><span className="text-obsidian-400">Date</span> {date}</p>
            {cancelled && <p className="mt-2 inline-block px-2 py-0.5 border border-ruby-400 text-ruby-400 font-semibold uppercase text-xs">Cancelled</p>}
          </div>
        </header>

        <section className="grid sm:grid-cols-2 gap-6 py-6 border-b border-[var(--color-border)]">
          {!slip && (
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-obsidian-400 mb-2">Billed to</p>
              <Address a={bill} />
            </div>
          )}
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-obsidian-400 mb-2">{slip ? 'For' : 'Shipped to'}</p>
            <Address a={ship} />
            {!slip && <p className="mt-2 text-obsidian-400">Place of supply: {ship.state || '—'}</p>}
          </div>
        </section>

        {slip && order.giftMessage && (
          <blockquote className="my-6 p-5 border-l-2 border-gold-400 text-base italic whitespace-pre-line break-words">“{order.giftMessage}”</blockquote>
        )}

        <div className="overflow-x-auto my-6">
          <table className="w-full border-collapse">
            <thead>
              <tr className="text-left text-xs uppercase tracking-[0.08em] text-obsidian-400 border-b border-[var(--color-border-strong)]">
                <th className="py-2 pr-3 font-semibold">#</th>
                <th className="py-2 pr-3 font-semibold">Item</th>
                {!slip && <th className="py-2 pr-3 font-semibold">HSN</th>}
                <th className="py-2 pr-3 font-semibold text-right">Qty</th>
                {!hidePrices && <th className="py-2 pr-3 font-semibold text-right">Taxable value</th>}
                {!hidePrices && <th className="py-2 font-semibold text-right">Amount (incl. GST)</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => {
                const line = n2(it.total);
                const taxable = taxableOf[i];
                const opts = it.priceBreakdown?.selectionLabel || it.priceBreakdown?.label || it.variantSku || '';
                return (
                  <tr key={it.id} className="border-b border-[var(--color-border)] align-top">
                    <td className="py-3 pr-3 tabular-nums">{i + 1}</td>
                    <td className="py-3 pr-3">
                      <p className="font-medium">{it.productName}{it.itemType === 'KIT_PARENT' ? ' (set)' : ''}</p>
                      {opts && <p className="text-xs text-obsidian-400 mt-0.5">{opts}</p>}
                    </td>
                    {!slip && <td className="py-3 pr-3 font-mono">{HSN}</td>}
                    <td className="py-3 pr-3 text-right tabular-nums">{it.quantity}</td>
                    {!hidePrices && <td className="py-3 pr-3 text-right tabular-nums">{money(taxable)}</td>}
                    {!hidePrices && <td className="py-3 text-right tabular-nums">{money(line)}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!hidePrices && (
          <section className="flex flex-col sm:flex-row justify-between gap-6">
            <div className="sm:max-w-sm">
              <p className="text-xs uppercase tracking-[0.12em] text-obsidian-400 mb-1">Amount in words</p>
              <p className="font-medium">{inWords(n2(order.total))}</p>
              <p className="text-xs text-obsidian-400 mt-3">Payment: {order.paymentMethod === 'COD' ? 'Cash on delivery' : 'Online (Razorpay)'} · {String(order.paymentStatus || '').toLowerCase()}</p>
            </div>
            <dl className="w-full sm:w-72 space-y-1.5 tabular-nums">
              {n2(order.discount) > 0 && <Line k={`Discount${order.couponCode ? ` (${order.couponCode})` : ''}`} v={`− ${money(order.discount)}`} />}
              <Line k="Taxable value" v={money(order.taxableValue)} />
              {sameState ? (
                <>
                  <Line k={`CGST ${GST_RATE / 2}%`} v={money(gst.cgst)} />
                  <Line k={`SGST ${GST_RATE / 2}%`} v={money(gst.sgst)} />
                </>
              ) : (
                <Line k={`IGST ${GST_RATE}%`} v={money(tax)} />
              )}
              <Line k="Shipping" v={n2(order.shippingFee) ? money(order.shippingFee) : 'Free'} />
              {Math.abs(roundOff) >= 0.01 && <Line k="Round off" v={(roundOff < 0 ? '− ' : '+ ') + money(Math.abs(roundOff))} />}
              <div className="flex justify-between pt-2 mt-2 border-t border-[var(--color-border-strong)] text-base font-bold">
                <dt>Total</dt><dd>{money(order.total)}</dd>
              </div>
            </dl>
          </section>
        )}

        <footer className="mt-10 pt-6 border-t border-[var(--color-border)] text-xs text-obsidian-400 space-y-1">
          {slip ? (
            <p>A gift from someone who thinks of you. Exchanges within 15 days with this slip — no prices shown.</p>
          ) : (
            <>
              <p>Prices are based on the metal rate on the order date. Hallmarked as per BIS. This is a computer-generated invoice and needs no signature.</p>
              <p>Demo store — GSTIN and invoice are samples for showcase purposes.</p>
            </>
          )}
        </footer>
      </article>
    </div>
  );
}

const Address = ({ a }) => (
  <div className="leading-relaxed">
    <p className="font-medium">{a.fullName || '—'}</p>
    {a.addressLine1 && <p>{a.addressLine1}</p>}
    {a.addressLine2 && <p>{a.addressLine2}</p>}
    <p>{[a.city, a.state, a.postalCode].filter(Boolean).join(', ')}</p>
    {a.phone && <p className="text-obsidian-400">{a.phone}</p>}
  </div>
);

const Line = ({ k, v }) => (
  <div className="flex justify-between gap-4"><dt className="text-obsidian-400">{k}</dt><dd>{v}</dd></div>
);
