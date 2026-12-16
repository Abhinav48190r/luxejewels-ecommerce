// Printable sales report (admin). Opened from Analytics → PDF; "Print / Save PDF" uses the browser.
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';

const money = (v) => '₹' + (Math.round((Number(v) || 0) * 100) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function SalesReportPage() {
  const [params] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminService.getSalesReport(Object.fromEntries(params))
      .then((r) => { setData(r.data); document.title = `Sales report ${r.data.summary.from} to ${r.data.summary.to}`; })
      .catch((e) => setError(e.response?.data?.message || 'Could not build the report'));
  }, [params]);

  if (error) return <div className="min-h-screen grid place-items-center p-6 text-center"><div><p className="text-ruby-400 mb-4">{error}</p><Link to="/admin/analytics" className="btn-glass">Back to analytics</Link></div></div>;
  if (!data) return <div className="min-h-screen grid place-items-center"><Loader size="lg" /></div>;
  const s = data.summary;

  return (
    <div className="min-h-screen bg-[var(--color-page)] py-8 px-4 print:p-0 print:bg-white">
      <style>{`@media print { @page { size: A4 landscape; margin: 10mm; } .no-print { display: none !important; } .invoice-sheet { border: 0 !important; padding: 0 !important; max-width: none !important; } .invoice-sheet * { color: #000 !important; } tr { break-inside: avoid; } }`}</style>
      <div className="no-print max-w-[1100px] mx-auto mb-4 flex justify-between gap-3">
        <Link to="/admin/analytics" className="inline-flex items-center gap-2 min-h-[44px] text-sm text-obsidian-300 hover:text-gold-500"><ArrowLeft size={16} /> Analytics</Link>
        <button type="button" onClick={() => window.print()} className="btn-liquid-gold !py-2.5"><Printer size={16} /> Print / Save PDF</button>
      </div>

      <article className="invoice-sheet max-w-[1100px] mx-auto bg-[var(--color-surface)] border border-[var(--color-border)] p-6 sm:p-10 text-sm text-[var(--color-text)]" style={{ borderRadius: 'var(--radius-lg)' }}>
        <header className="flex flex-wrap justify-between gap-4 pb-6 border-b border-[var(--color-border-strong)]">
          <div>
            <p className="text-2xl font-bold">{s.store}</p>
            {s.gstin && <p className="text-obsidian-400">GSTIN <span className="font-mono">{s.gstin}</span></p>}
          </div>
          <div className="text-right">
            <h1 className="text-xl font-bold uppercase tracking-[0.12em]">Sales report</h1>
            <p>{s.from} to {s.to}</p>
            <p className="text-obsidian-400">Generated {new Date().toLocaleString('en-IN')}</p>
          </div>
        </header>

        <section className="grid grid-cols-2 md:grid-cols-4 gap-4 py-6 border-b border-[var(--color-border)]">
          {[['Orders', s.orders], ['Cancelled', s.cancelled], ['Gross sales', money(s.grossSales)], ['Paid so far', money(s.paidRevenue)],
            ['Taxable value', money(s.taxable)], ['GST (CGST+SGST+IGST)', money(s.cgst + s.sgst + s.igst)], ['Discounts', money(s.discount)], ['Average order', money(s.avgOrder)]]
            .map(([k, v]) => (
              <div key={k}><p className="text-xs uppercase tracking-[0.1em] text-obsidian-400">{k}</p><p className="text-lg font-semibold tabular-nums">{v}</p></div>
            ))}
        </section>

        <section className="grid md:grid-cols-2 gap-8 py-6 border-b border-[var(--color-border)]">
          <div>
            <h2 className="font-semibold mb-2">Tax split</h2>
            <dl className="space-y-1 tabular-nums">
              {[['CGST', s.cgst], ['SGST', s.sgst], ['IGST', s.igst], ['Shipping charged', s.shipping]].map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-obsidian-400">{k}</dt><dd>{money(v)}</dd></div>)}
              {Object.entries(s.byPayment).map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-obsidian-400">Sales by {k}</dt><dd>{money(v)}</dd></div>)}
            </dl>
          </div>
          <div>
            <h2 className="font-semibold mb-2">Top pieces</h2>
            <ol className="space-y-1 tabular-nums">
              {s.topPieces.length ? s.topPieces.slice(0, 6).map((p) => <li key={p.piece} className="flex justify-between gap-4"><span className="truncate">{p.piece} ×{p.qty}</span><span>{money(p.sales)}</span></li>) : <li className="text-obsidian-400">No sales in this period</li>}
            </ol>
          </div>
        </section>

        <div className="overflow-x-auto py-6">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="text-left uppercase tracking-[0.06em] text-obsidian-400 border-b border-[var(--color-border-strong)]">
                {['Order', 'Date', 'Customer', 'State', 'Status', 'Pay', 'Taxable', 'GST', 'Total'].map((h) => <th key={h} className={`py-2 pr-3 font-semibold ${['Taxable', 'GST', 'Total'].includes(h) ? 'text-right' : ''}`}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.order} className={`border-b border-[var(--color-border)] ${r.status === 'CANCELLED' ? 'text-obsidian-400 line-through' : ''}`}>
                  <td className="py-2 pr-3 font-mono whitespace-nowrap">{r.order}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{r.date}</td>
                  <td className="py-2 pr-3">{r.customer}</td>
                  <td className="py-2 pr-3">{r.state}</td>
                  <td className="py-2 pr-3">{r.status.toLowerCase()}</td>
                  <td className="py-2 pr-3">{r.payment}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{money(r.taxable)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{money(r.cgst + r.sgst + r.igst)}</td>
                  <td className="py-2 text-right tabular-nums">{money(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <footer className="pt-4 border-t border-[var(--color-border)] text-xs text-obsidian-400">Cancelled orders are listed (struck through) but not counted in the totals.</footer>
      </article>
    </div>
  );
}
