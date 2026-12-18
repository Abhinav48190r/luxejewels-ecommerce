// Admin → Messages: what shoppers sent from the /contact form. Staff answer by email,
// then mark the message answered or closed; the note is for the team only.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Inbox, Search, ChevronLeft, ChevronRight, Reply, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import type { ContactStatus } from '@luxe/shared/contact';
import { contentService, type ContactMessage, type MessageMeta } from '../../services/contentService';
import { errorMessage } from '../../lib/api';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';

type Filter = 'all' | ContactStatus;
const FILTERS: [Filter, string][] = [['NEW', 'New'], ['ANSWERED', 'Answered'], ['CLOSED', 'Closed'], ['all', 'All']];
const LABEL: Record<ContactStatus, string> = { NEW: 'New', ANSWERED: 'Answered', CLOSED: 'Closed' };
const TONE: Record<ContactStatus, string> = { NEW: 'text-gold-600 bg-gold-400/15', ANSWERED: 'text-emerald-600 bg-emerald-500/10', CLOSED: 'text-obsidian-400 bg-obsidian-700/20' };
const when = (v: string) => new Date(v).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

function MessageCard({ m, onSaved }: { m: ContactMessage; onSaved: (m: ContactMessage) => void }) {
  const [note, setNote] = useState(m.note || '');
  const [busy, setBusy] = useState(false);
  const update = async (body: { status?: ContactStatus; note?: string }) => {
    setBusy(true);
    try {
      const r = await contentService.updateMessage(m.id, body);
      onSaved(r.data);
      toast.success(body.status ? `Marked ${LABEL[body.status].toLowerCase()}` : 'Note saved');
    } catch (e) {
      toast.error(errorMessage(e, 'Could not update the message'));
    } finally {
      setBusy(false);
    }
  };
  const subject = encodeURIComponent('Re: your message to LuxeJewels');
  return (
    <li className="glass-panel p-5" data-testid="message">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <p className="font-medium text-obsidian-50">{m.name}</p>
          <p className="text-sm text-obsidian-400 break-all">{m.email}{m.phone ? ` · ${m.phone}` : ''}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${TONE[m.status]}`}>{LABEL[m.status]}</span>
          <time className="text-xs text-obsidian-400" dateTime={m.createdAt}>{when(m.createdAt)}</time>
        </div>
      </div>
      <p className="text-obsidian-200 whitespace-pre-line break-words mb-4">{m.message}</p>
      <div className="flex flex-wrap items-end gap-3">
        <a href={`mailto:${m.email}?subject=${subject}`} className="btn-glass !py-2 !px-4 !text-xs"><Reply size={14} /> Reply by email</a>
        {m.status !== 'ANSWERED' && <button type="button" disabled={busy} onClick={() => update({ status: 'ANSWERED' })} className="btn-glass !py-2 !px-4 !text-xs">Mark answered</button>}
        {m.status !== 'CLOSED' && <button type="button" disabled={busy} onClick={() => update({ status: 'CLOSED' })} className="btn-glass !py-2 !px-4 !text-xs">Close</button>}
        {m.status !== 'NEW' && <button type="button" disabled={busy} onClick={() => update({ status: 'NEW' })} className="btn-glass !py-2 !px-4 !text-xs">Reopen</button>}
        {busy && <Loader2 size={16} className="animate-spin text-gold-500" />}
      </div>
      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); update({ note }); }}>
        <label htmlFor={`note-${m.id}`} className="sr-only">Note for the team</label>
        <input id={`note-${m.id}`} value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} placeholder="Note for the team (customers never see it)" className="input-glass !py-2 text-sm" />
        <button type="submit" disabled={busy || note === (m.note || '')} className="btn-glass !py-2 !px-4 !text-xs shrink-0">Save note</button>
      </form>
    </li>
  );
}

export default function AdminMessages() {
  const [rows, setRows] = useState<ContactMessage[]>([]);
  const [meta, setMeta] = useState<MessageMeta | null>(null);
  const [status, setStatus] = useState<Filter>('NEW');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const r = await contentService.messages({ status: status === 'all' ? undefined : status, search: query || undefined, page });
      setRows(r.data);
      setMeta(r.meta ?? null);
    } catch (e) {
      setError(errorMessage(e, 'Could not load the messages'));
    } finally {
      setLoading(false);
    }
  }, [status, query, page]);
  useEffect(() => { load(); }, [load]);

  const submit = (e: FormEvent) => { e.preventDefault(); setPage(1); setQuery(search.trim()); };
  const saved = (m: ContactMessage) => {
    // a message that no longer matches the filter leaves the list
    setRows((list) => (status === 'all' || m.status === status ? list.map((x) => (x.id === m.id ? m : x)) : list.filter((x) => x.id !== m.id)));
    if (meta) {
      const old = rows.find((x) => x.id === m.id);
      if (old && old.status !== m.status) setMeta({ ...meta, counts: { ...meta.counts, [old.status]: meta.counts[old.status] - 1, [m.status]: meta.counts[m.status] + 1 } });
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1100px] mx-auto">
      <div className="mb-8">
        <p className="eyebrow mb-3">Customers</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">Messages</h1>
        <p className="text-obsidian-400 mt-2">Sent from the contact page. Each one is also emailed to the store address in Settings.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
          {FILTERS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={status === key} onClick={() => { setStatus(key); setPage(1); }}
              className={`px-4 py-2 text-xs uppercase tracking-[0.18em] font-semibold rounded-full border transition-all ${status === key ? 'bg-gold-400/15 text-gold-600 border-gold-400/50' : 'text-obsidian-400 border-obsidian-700/40 hover:text-obsidian-100'}`}>
              {label}{key !== 'all' && meta ? ` (${meta.counts[key]})` : ''}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="relative ml-auto w-full sm:w-72" role="search">
          <label htmlFor="msg-search" className="sr-only">Search messages</label>
          <input id="msg-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, email or words" className="input-glass pr-10" />
          <button type="submit" aria-label="Search" className="absolute right-3 top-1/2 -translate-y-1/2 text-obsidian-400 hover:text-gold-400"><Search size={16} /></button>
        </form>
      </div>

      {error ? (
        <ErrorState title="Couldn't load the messages" message={error} onRetry={load} />
      ) : loading && !rows.length ? (
        <div className="flex justify-center py-20"><Loader size="lg" /></div>
      ) : rows.length === 0 ? (
        <div className="glass-panel p-12 text-center">
          <Inbox size={28} className="mx-auto text-gold-400 mb-3" aria-hidden="true" />
          <p className="text-obsidian-200">{query || status !== 'NEW' ? 'No messages match this filter.' : 'No new messages. You are all caught up.'}</p>
        </div>
      ) : (
        <ul className="space-y-4">{rows.map((m) => <MessageCard key={m.id} m={m} onSaved={saved} />)}</ul>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-8">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-glass !py-2 !px-3" aria-label="Previous page"><ChevronLeft size={16} /></button>
          <span className="text-sm text-obsidian-300 tabular-nums">Page {meta.page} of {meta.totalPages}</span>
          <button type="button" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)} className="btn-glass !py-2 !px-3" aria-label="Next page"><ChevronRight size={16} /></button>
        </div>
      )}
    </div>
  );
}
