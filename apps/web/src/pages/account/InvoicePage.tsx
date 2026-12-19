// Printable GST tax invoice (and a gift slip with ?slip=1), shown exactly as the server issued it.
// Before the order is packed there is no invoice yet: the page is an order summary without a number.
// Customers open their own orders; staff open any order. "Save PDF" uses the browser's print dialog.
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';
import type { InvoiceDoc, Party } from '@luxe/shared/invoice';
import { apiGet, errorMessage } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { PAYMENT_STATUS } from '../../utils/format';
import Loader from '../../components/common/Loader';

interface Data {
  invoice: { number: string; issuedAt: string; cancelledAt: string | null } | null;
  document: InvoiceDoc;
  order: { id: string; status: string; paymentStatus: string };
  gift: { isGift: boolean; message: string | null; hidePrices: boolean };
}

const money = (v: number) => `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (v: string) => new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

export default function InvoicePage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const slip = params.get('slip') === '1';
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    apiGet<Data>(`${isAdmin ? '/admin' : ''}/orders/${id}/invoice`)
      .then((r) => { if (alive) setData(r.data); })
      .catch((e) => { if (alive) setError(errorMessage(e, 'We could not open this order.')); });
    return () => { alive = false; };
  }, [id, isAdmin]);

  const heading = slip ? 'Gift slip' : data?.invoice ? 'Tax invoice' : 'Order summary';
  useEffect(() => {
    if (data) document.title = `${heading} ${data.invoice && !slip ? data.invoice.number : data.document.orderNumber} · ${data.document.seller.name}`;
  }, [data, heading, slip]);

  const back = isAdmin ? `/admin/orders/${id}` : `/account/orders/${id}`;
  if (error) return <div className="min-h-screen grid place-items-center p-6 text-center"><div><p className="text-ruby-400 mb-4">{error}</p><Link to={back} className="btn-glass">Back to the order</Link></div></div>;
  if (!data) return <div className="min-h-screen grid place-items-center"><Loader size="lg" /></div>;

  const { invoice, document: doc, gift, order } = data;
  const { seller, gst } = doc;
  const cancelled = !!invoice?.cancelledAt || order.status === 'CANCELLED';
  // the slip hides prices, unless the customer sending a gift chose to show them
  const showsPrices = gift.isGift && !gift.hidePrices;
  const hidePrices = slip && !showsPrices;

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
          <Link to={slip ? '?' : '?slip=1'} className="btn-glass !py-2.5">{slip ? (invoice ? 'Show tax invoice' : 'Show order summary') : showsPrices ? 'Gift slip (with prices)' : 'Gift slip (no prices)'}</Link>
          <button type="button" onClick={() => window.print()} className="btn-liquid-gold !py-2.5"><Printer size={16} /> Print / Save PDF</button>
        </div>
      </div>

      <article data-testid="invoice" className="invoice-sheet max-w-[820px] mx-auto bg-[var(--color-surface)] border border-[var(--color-border)] p-6 sm:p-10 text-[var(--color-text)] text-sm" style={{ borderRadius: 'var(--radius-lg)' }}>
        <header className="flex flex-wrap justify-between gap-6 pb-6 border-b border-[var(--color-border-strong)]">
          <div>
            <p className="text-2xl font-bold tracking-tight">{seller.name}</p>
            <p className="text-obsidian-400 mt-1 max-w-xs whitespace-pre-line">{seller.address}</p>
            <p className="text-obsidian-400">{[seller.phone, seller.email].filter(Boolean).join(' · ')}</p>
            {!slip && seller.gstin && <p className="mt-1"><span className="text-obsidian-400">GSTIN</span> <span className="font-mono">{seller.gstin}</span></p>}
          </div>
          <div className="text-right">
            <h1 className="text-xl font-bold uppercase tracking-[0.12em]">{heading}</h1>
            {!slip && invoice && (
              <>
                <p className="mt-2"><span className="text-obsidian-400">Invoice no.</span> <span className="font-mono" data-testid="invoice-number">{invoice.number}</span></p>
                <p><span className="text-obsidian-400">Invoice date</span> {day(invoice.issuedAt)}</p>
              </>
            )}
            <p><span className="text-obsidian-400">Order</span> <span className="font-mono">{doc.orderNumber}</span></p>
            <p><span className="text-obsidian-400">Order date</span> {day(doc.orderDate)}</p>
            {cancelled && <p className="mt-2 inline-block px-2 py-0.5 border border-ruby-400 text-ruby-400 font-semibold uppercase text-xs">Cancelled</p>}
          </div>
        </header>

        {!slip && !invoice && !cancelled && (
          <p className="mt-6 p-3 border border-[var(--color-border-strong)] text-obsidian-300">This is not a tax invoice. Your GST invoice will be here once the order is packed.</p>
        )}

        <section className="grid sm:grid-cols-2 gap-6 py-6 border-b border-[var(--color-border)]">
          {!slip && (
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-obsidian-400 mb-2">Billed to</p>
              <Address a={doc.billTo} />
            </div>
          )}
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-obsidian-400 mb-2">{slip ? 'For' : 'Shipped to'}</p>
            <Address a={doc.shipTo} />
            {!slip && <p className="mt-2 text-obsidian-400">Place of supply: {doc.placeOfSupply || '—'}</p>}
          </div>
        </section>

        {slip && gift.message && (
          <blockquote className="my-6 p-5 border-l-2 border-gold-400 text-base italic whitespace-pre-line break-words">“{gift.message}”</blockquote>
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
              {doc.lines.map((l, i) => (
                <tr key={i} className="border-b border-[var(--color-border)] align-top">
                  <td className="py-3 pr-3 tabular-nums">{i + 1}</td>
                  <td className="py-3 pr-3">
                    <p className="font-medium">{l.name}</p>
                    {l.options && <p className="text-xs text-obsidian-400 mt-0.5">{l.options}</p>}
                  </td>
                  {!slip && <td className="py-3 pr-3 font-mono">{l.hsn}</td>}
                  <td className="py-3 pr-3 text-right tabular-nums">{l.quantity}</td>
                  {!hidePrices && <td className="py-3 pr-3 text-right tabular-nums">{money(l.taxable)}</td>}
                  {!hidePrices && <td className="py-3 text-right tabular-nums">{money(l.total)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!hidePrices && (
          <section className="flex flex-col sm:flex-row justify-between gap-6">
            <div className="sm:max-w-sm">
              <p className="text-xs uppercase tracking-[0.12em] text-obsidian-400 mb-1">Amount in words</p>
              <p className="font-medium">{doc.inWords}</p>
              <p className="text-xs text-obsidian-400 mt-3">Payment: {doc.paymentMethod === 'COD' ? 'Cash on delivery' : 'Online (Razorpay)'} · {(PAYMENT_STATUS as Record<string, string>)[order.paymentStatus] || order.paymentStatus}</p>
            </div>
            <dl className="w-full sm:w-72 space-y-1.5 tabular-nums">
              {doc.discount > 0 && <Line k={`Discount${doc.couponCode ? ` (${doc.couponCode})` : ''}`} v={`− ${money(doc.discount)}`} />}
              <Line k="Taxable value" v={money(doc.taxable)} />
              {gst.intraState ? (
                <>
                  <Line k={`CGST ${gst.ratePct / 2}%`} v={money(gst.cgst)} />
                  <Line k={`SGST ${gst.ratePct / 2}%`} v={money(gst.sgst)} />
                </>
              ) : <Line k={`IGST ${gst.ratePct}%`} v={money(gst.igst)} />}
              <Line k="Shipping" v={doc.shipping ? money(doc.shipping) : 'Free'} />
              {Math.abs(doc.roundOff) >= 0.01 && <Line k="Round off" v={(doc.roundOff < 0 ? '− ' : '+ ') + money(Math.abs(doc.roundOff))} />}
              <div className="flex justify-between pt-2 mt-2 border-t border-[var(--color-border-strong)] text-base font-bold">
                <dt>Total</dt><dd>{money(doc.total)}</dd>
              </div>
            </dl>
          </section>
        )}

        <footer className="mt-10 pt-6 border-t border-[var(--color-border)] text-xs text-obsidian-400 space-y-1">
          {slip ? (
            <p>A gift from someone who thinks of you. Exchanges within 15 days with this slip{hidePrices ? ' — no prices shown' : ''}.</p>
          ) : (
            <>
              <p>Prices are based on the metal rate on the order date. Hallmarked as per BIS.{invoice ? ' This is a computer-generated invoice and needs no signature.' : ''}</p>
              <p>Demo store — GSTIN and invoice are samples for showcase purposes.</p>
            </>
          )}
        </footer>
      </article>
    </div>
  );
}

const Address = ({ a }: { a: Party }) => (
  <div className="leading-relaxed">
    <p className="font-medium">{a.name || '—'}</p>
    {a.line1 && <p>{a.line1}</p>}
    {a.line2 && <p>{a.line2}</p>}
    <p>{[a.city, a.state, a.pin].filter(Boolean).join(', ')}</p>
    {a.phone && <p className="text-obsidian-400">{a.phone}</p>}
  </div>
);

const Line = ({ k, v }: { k: ReactNode; v: ReactNode }) => (
  <div className="flex justify-between gap-4"><dt className="text-obsidian-400">{k}</dt><dd>{v}</dd></div>
);
