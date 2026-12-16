// Admin → Abandoned bags: signed-in customers whose bag has been idle for an hour or more.
import { useEffect, useState } from 'react';
import { RefreshCw, Mail, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import { inr } from '../../utils/format';

const ago = (h) => (h < 24 ? `${h} h` : `${Math.floor(h / 24)} d ${h % 24} h`);
const when = (d) => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function AdminAbandoned() {
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try { const r = await adminService.getAbandoned(); setRows(r.data || []); setMeta(r.meta); } catch (e) { setError(e.response?.data?.message || 'Could not load abandoned bags'); setRows([]); }
  };
  useEffect(() => { load(); }, []);

  const remind = async (r) => {
    setBusy(r.userId);
    try { const res = await adminService.sendBagReminder(r.userId); toast.success(res.message); load(); }
    catch (e) { toast.error(e.response?.data?.message || 'Could not send the reminder'); }
    finally { setBusy(''); }
  };

  const total = (rows || []).reduce((s, r) => s + (r.value || 0), 0);

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1200px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-8">
        <div>
          <p className="eyebrow mb-3">Customers</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">Abandoned <span className="text-gradient-gold">bags</span></h1>
          <p className="text-obsidian-400 mt-2 max-w-2xl">
            Signed-in customers whose bag hasn&apos;t changed for an hour or more.
            {meta && ` A reminder email goes out automatically after ${meta.autoAfterHours} h, at most once every ${meta.gapHours} h per customer.`}
          </p>
        </div>
        <button type="button" onClick={load} className="group btn-glass self-start md:self-auto"><RefreshCw size={14} className="group-hover:rotate-180 transition-transform duration-500" /> Refresh</button>
      </div>

      {rows && rows.length > 0 && (
        <div className="grid grid-cols-2 gap-4 mb-6 max-w-md">
          <div className="glass-panel p-4"><p className="text-xs uppercase tracking-[0.1em] text-obsidian-400">Bags</p><p className="text-2xl font-bold tabular-nums text-obsidian-50">{rows.length}</p></div>
          <div className="glass-panel p-4"><p className="text-xs uppercase tracking-[0.1em] text-obsidian-400">Value waiting</p><p className="text-2xl font-bold tabular-nums text-obsidian-50">{inr(Math.round(total))}</p></div>
        </div>
      )}
      {error && <p className="mb-4 text-sm text-ruby-400" role="alert">{error}</p>}

      <div className="glass-panel overflow-x-auto">
        {!rows ? <div className="py-16 flex justify-center"><Loader size="lg" /></div> : rows.length === 0 ? (
          <div className="p-12 text-center text-obsidian-400"><ShoppingBag size={28} className="mx-auto mb-3 text-gold-400" />No waiting bags right now.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-[0.1em] text-obsidian-400 border-b border-white/10">
                <th className="p-4 font-semibold">Customer</th><th className="p-4 font-semibold">In the bag</th><th className="p-4 font-semibold text-right">Value</th><th className="p-4 font-semibold">Idle</th><th className="p-4 font-semibold">Last reminder</th><th className="p-4" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.userId} className="border-b border-white/5 align-top">
                  <td className="p-4"><p className="text-obsidian-50 font-medium">{r.name}</p><p className="text-obsidian-400 break-all">{r.email}</p></td>
                  <td className="p-4 text-obsidian-300 min-w-[200px]">{r.pieces} piece{r.pieces === 1 ? '' : 's'}{r.items.length ? ` — ${r.items.join(', ')}` : ''}</td>
                  <td className="p-4 text-right tabular-nums text-obsidian-50">{inr(Math.round(r.value))}</td>
                  <td className="p-4 whitespace-nowrap text-obsidian-300">{ago(r.idleHours)}</td>
                  <td className="p-4 whitespace-nowrap text-obsidian-400">{r.lastReminder ? `${when(r.lastReminder.sentAt)}${r.lastReminder.auto ? ' (auto)' : ''}` : '—'}</td>
                  <td className="p-4 text-right">
                    {r.blocked ? <span className="text-xs text-obsidian-400">{r.blocked}</span> : (
                      <button type="button" onClick={() => remind(r)} disabled={busy === r.userId} className="btn-glass !py-2 whitespace-nowrap"><Mail size={14} /> {busy === r.userId ? 'Sending…' : 'Send reminder'}</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
