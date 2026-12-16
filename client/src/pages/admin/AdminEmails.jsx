// Admin → Email Log: every mail the store sent (password codes, order mails, reminders).
// The mail body is shown in a sandboxed iframe, so nothing in it can run.
import { useEffect, useState } from 'react';
import { RefreshCw, ExternalLink, X } from 'lucide-react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';

const KINDS = [['', 'All'], ['password-reset', 'Password codes'], ['order', 'Orders'], ['abandoned-cart', 'Bag reminders'], ['price-alert', 'Price alerts'], ['low-stock', 'Low stock']];
const when = (d) => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function AdminEmails() {
  const [kind, setKind] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const r = await adminService.getEmails({ kind: kind || undefined, page, limit: 20 });
      setRows(r.data || []); setMeta(r.meta || null);
    } catch (e) {
      setError(e.response?.data?.message || 'Could not load the email log');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [kind, page]);

  const view = async (id) => {
    try { const r = await adminService.getEmail(id); setOpen(r.data); } catch { setError('Could not open that email'); }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1200px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-8">
        <div>
          <p className="eyebrow mb-3">System</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">Email <span className="text-gradient-gold">Log</span></h1>
          <p className="text-obsidian-400 mt-2">Everything the store has emailed. Without SMTP settings, mails go to a free test inbox (preview link).</p>
        </div>
        <button type="button" onClick={load} className="group btn-glass self-start md:self-auto">
          <RefreshCw size={14} className="group-hover:rotate-180 transition-transform duration-500" /> Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Email type">
        {KINDS.map(([k, label]) => (
          <button key={k || 'all'} type="button" role="tab" aria-selected={kind === k} onClick={() => { setKind(k); setPage(1); }}
            className={`min-h-[44px] px-4 rounded-full border text-sm ${kind === k ? 'border-gold-400 text-gold-500 bg-gold-400/10' : 'border-obsidian-700/50 text-obsidian-300 hover:border-gold-400/60'}`}>
            {label}
          </button>
        ))}
      </div>

      {error && <p className="mb-4 text-sm text-ruby-400" role="alert">{error}</p>}

      <div className="glass-panel overflow-x-auto">
        {loading ? (
          <div className="py-16 flex justify-center"><Loader size="lg" /></div>
        ) : rows.length === 0 ? (
          <p className="p-10 text-center text-obsidian-400">No emails yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-[0.1em] text-obsidian-400 border-b border-white/10">
                <th className="p-4 font-semibold">When</th><th className="p-4 font-semibold">To</th><th className="p-4 font-semibold">Subject</th><th className="p-4 font-semibold">Type</th><th className="p-4 font-semibold">Status</th><th className="p-4" />
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id} className="border-b border-white/5 align-top">
                  <td className="p-4 whitespace-nowrap text-obsidian-400">{when(m.createdAt)}</td>
                  <td className="p-4 text-obsidian-100 break-all">{m.to}</td>
                  <td className="p-4 text-obsidian-50 min-w-[220px]">{m.subject}</td>
                  <td className="p-4 text-obsidian-300 whitespace-nowrap">{m.kind}</td>
                  <td className="p-4"><span className={m.status === 'sent' ? 'text-jade-400' : 'text-ruby-400'} title={m.error || ''}>{m.status}</span></td>
                  <td className="p-4 whitespace-nowrap text-right">
                    <button type="button" onClick={() => view(m.id)} className="min-h-[44px] px-3 text-gold-500 hover:underline">View</button>
                    {m.previewUrl && <a href={m.previewUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 min-h-[44px] px-3 text-obsidian-300 hover:text-gold-500">Inbox <ExternalLink size={13} /></a>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {meta?.pages > 1 && (
        <div className="flex justify-center gap-3 mt-6">
          <button type="button" className="btn-glass !py-2" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span className="self-center text-sm text-obsidian-400">Page {page} of {meta.pages}</span>
          <button type="button" className="btn-glass !py-2" disabled={page >= meta.pages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={open.subject} onClick={() => setOpen(null)}>
          <div className="bg-[var(--color-surface)] w-full max-w-2xl max-h-[90vh] flex flex-col" style={{ borderRadius: 'var(--radius-lg)' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 p-4 border-b border-[var(--color-border)]">
              <div className="min-w-0"><p className="font-medium text-obsidian-50 truncate">{open.subject}</p><p className="text-xs text-obsidian-400">To {open.to} · {when(open.createdAt)}</p></div>
              <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="w-11 h-11 shrink-0 inline-flex items-center justify-center text-obsidian-400 hover:text-gold-500"><X size={18} /></button>
            </div>
            <iframe title="Email preview" sandbox="" srcDoc={open.html} className="w-full flex-1 min-h-[60vh] bg-white" />
          </div>
        </div>
      )}
    </div>
  );
}
