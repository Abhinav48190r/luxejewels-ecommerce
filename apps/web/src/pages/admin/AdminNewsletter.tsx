// Admin → Newsletter: everyone who signed up in the footer, with a CSV export for the
// mailing tool. Unsubscribed rows stay, so the store can show when consent was withdrawn.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Mail, Download, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { apiGet, errorMessage } from '../../lib/api';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';

interface Subscriber {
  id: string;
  email: string;
  source: string;
  createdAt: string;
  unsubscribedAt: string | null;
}
interface Meta {
  total: number;
  page: number;
  totalPages: number;
  stats: { active: number; unsubscribed: number };
}
type Status = 'all' | 'active' | 'unsubscribed';

const FILTERS: [Status, string][] = [['all', 'All'], ['active', 'Subscribed'], ['unsubscribed', 'Unsubscribed']];
const date = (v: string) => new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function AdminNewsletter() {
  const [rows, setRows] = useState<Subscriber[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [status, setStatus] = useState<Status>('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const params = useCallback(
    () => ({ status: status === 'all' ? undefined : status, search: query || undefined }),
    [status, query],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const r = await apiGet<Subscriber[], Meta>('/admin/newsletter', { params: { ...params(), page, limit: 25 } });
      setRows(r.data);
      setMeta(r.meta ?? null);
    } catch (e) {
      setError(errorMessage(e, 'Could not load the newsletter list'));
    } finally {
      setLoading(false);
    }
  }, [params, page]);

  useEffect(() => { load(); }, [load]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setQuery(search.trim());
  };

  const exportCsv = async () => {
    try {
      const r = await api.get('/admin/newsletter/export', { params: params(), responseType: 'blob' });
      const url = URL.createObjectURL(r.data as Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      toast.error('Could not export the list');
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1200px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <p className="eyebrow mb-3">Customers</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">Newsletter</h1>
          {meta && (
            <p className="text-obsidian-400 mt-2">
              {meta.stats.active} subscribed · {meta.stats.unsubscribed} unsubscribed
            </p>
          )}
        </div>
        <button type="button" onClick={exportCsv} className="btn-glass !py-2.5"><Download size={14} /> Export CSV</button>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex gap-2" role="group" aria-label="Show">
          {FILTERS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={status === key} onClick={() => { setStatus(key); setPage(1); }}
              className={`px-4 py-2 text-xs uppercase tracking-[0.18em] font-semibold rounded-full border transition-all ${status === key ? 'bg-gold-400/15 text-gold-600 border-gold-400/50' : 'text-obsidian-400 border-obsidian-700/40 hover:text-obsidian-100'}`}>
              {label}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="relative ml-auto w-full sm:w-72" role="search">
          <label htmlFor="nl-search" className="sr-only">Search by email</label>
          <input id="nl-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by email" className="input-glass pr-10" />
          <button type="submit" aria-label="Search" className="absolute right-3 top-1/2 -translate-y-1/2 text-obsidian-400 hover:text-gold-400"><Search size={16} /></button>
        </form>
      </div>

      {error ? (
        <ErrorState title="Couldn't load the list" message={error} onRetry={load} />
      ) : loading && !rows.length ? (
        <div className="flex justify-center py-20"><Loader size="lg" /></div>
      ) : rows.length === 0 ? (
        <div className="glass-panel p-12 text-center">
          <Mail size={28} className="mx-auto text-gold-400 mb-3" aria-hidden="true" />
          <p className="text-obsidian-200">{query || status !== 'all' ? 'No one matches this filter.' : 'No one has signed up yet. The form is in the store footer.'}</p>
        </div>
      ) : (
        <div className="glass-panel overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-[0.16em] text-obsidian-400 border-b border-obsidian-700/40">
                <th scope="col" className="px-5 py-3 font-semibold">Email</th>
                <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                <th scope="col" className="px-5 py-3 font-semibold">Signed up</th>
                <th scope="col" className="px-5 py-3 font-semibold">From</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-obsidian-700/20 last:border-0">
                  <td className="px-5 py-3 text-obsidian-100 break-all">{r.email}</td>
                  <td className="px-5 py-3">
                    {r.unsubscribedAt
                      ? <span className="text-obsidian-400">Unsubscribed {date(r.unsubscribedAt)}</span>
                      : <span className="text-emerald-500">Subscribed</span>}
                  </td>
                  <td className="px-5 py-3 text-obsidian-300 tabular-nums">{date(r.createdAt)}</td>
                  <td className="px-5 py-3 text-obsidian-400 capitalize">{r.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <nav className="flex items-center justify-center gap-3 mt-6" aria-label="Pages">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-glass !py-2 disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={16} /></button>
          <span className="text-sm text-obsidian-300 tabular-nums">Page {meta.page} of {meta.totalPages}</span>
          <button type="button" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)} className="btn-glass !py-2 disabled:opacity-40" aria-label="Next page"><ChevronRight size={16} /></button>
        </nav>
      )}
    </div>
  );
}
