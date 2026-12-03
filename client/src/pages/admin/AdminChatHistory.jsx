import { useState, useEffect } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import {
  MessageSquare, Search, ChevronLeft, ChevronRight,
  User, Clock, Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminChatHistory = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({});
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    loadSessions();
  }, [page]);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/chat/sessions', {
        params: { page, limit: 20, search: search || undefined },
      });
      if (res.data.success) {
        setSessions(res.data.data);
        setMeta(res.data.meta || {});
      }
    } catch {
      toast.error('Failed to load chat sessions');
    } finally {
      setLoading(false);
    }
  };

  const openSession = async (id) => {
    try {
      setDetailLoading(true);
      setSelected({ id });
      const res = await api.get(`/admin/chat/sessions/${id}`);
      if (res.data.success) setSelected(res.data.data);
    } catch {
      toast.error('Failed to load session');
      setSelected(null);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      <div className="mb-10">
        <p className="eyebrow mb-3">Support</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
          Chat <span className="text-gradient-gold italic font-normal">History</span>
        </h1>
        <p className="text-obsidian-400 mt-2">
          AI concierge conversations from Tawk.to
        </p>
      </div>

      <div className="glass-panel p-5 mb-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadSessions();
          }}
          className="flex gap-3"
        >
          <div className="relative flex-1">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-obsidian-500"
              size={16}
            />
            <input
              type="text"
              placeholder="Search by visitor name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-glass pl-11"
            />
          </div>
          <button type="submit" className="btn-liquid-gold !px-6 !py-3 !text-xs">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-20 glass-panel">
          <Loader size="lg" />
        </div>
      ) : sessions.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <MessageSquare
            size={40}
            className="mx-auto text-gold-400 mb-4"
            strokeWidth={1.5}
          />
          <h2 className="font-serif text-2xl text-obsidian-50 mb-2">
            No chats yet
          </h2>
          <p className="text-obsidian-400 text-sm">
            Conversations will appear here as customers chat with the AI concierge.
          </p>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">
                    Visitor
                  </th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">
                    Email
                  </th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">
                    Messages
                  </th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">
                    Date
                  </th>
                  <th className="text-right px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {sessions.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center flex-shrink-0">
                          <User size={14} className="text-gold-400" />
                        </div>
                        <span className="text-sm text-obsidian-100 font-medium">
                          {s.visitorName || s.user?.name || 'Anonymous'}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-obsidian-300">
                      {s.visitorEmail || s.user?.email || '—'}
                    </td>
                    <td className="px-5 py-4 text-sm text-obsidian-300 tabular-nums">
                      {s._count?.messages || 0}
                    </td>
                    <td className="px-5 py-4 text-xs text-obsidian-400 tabular-nums">
                      {new Date(s.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => openSession(s.id)}
                        className="text-[10px] uppercase tracking-[0.2em] font-semibold text-gold-400 hover:text-gold-300 transition-colors"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-4 border-t border-white/5">
              <p className="text-xs text-obsidian-400 tabular-nums">
                Page {page} of {meta.totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-lg border border-white/10 hover:bg-white/5 text-obsidian-200 transition-colors disabled:opacity-30"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  onClick={() =>
                    setPage((p) => Math.min(meta.totalPages, p + 1))
                  }
                  disabled={page === meta.totalPages}
                  className="p-2 rounded-lg border border-white/10 hover:bg-white/5 text-obsidian-200 transition-colors disabled:opacity-30"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="glass-panel max-w-2xl w-full max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-obsidian-900/95 backdrop-blur-xl border-b border-white/5 p-5 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.24em] text-gold-400/80 mb-1">
                  Session
                </p>
                <p className="font-serif text-lg text-obsidian-50">
                  {selected.visitorName || 'Anonymous Visitor'}
                </p>
                <p className="text-xs text-obsidian-400 mt-0.5 flex items-center gap-1.5">
                  <Mail size={11} />
                  {selected.visitorEmail || 'no email'}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="text-obsidian-400 hover:text-obsidian-100 text-sm"
              >
                ✕
              </button>
            </div>

            {detailLoading ? (
              <div className="p-10 flex justify-center">
                <Loader size="lg" />
              </div>
            ) : (
              <div className="p-5 space-y-3">
                {selected.messages?.length === 0 && (
                  <p className="text-center text-obsidian-400 text-sm py-8">
                    No messages saved for this session yet.
                  </p>
                )}
                {selected.messages?.map((m) => {
                  const isVisitor = m.senderType === 'visitor';
                  const isAgent = m.senderType === 'agent';
                  return (
                    <div
                      key={m.id}
                      className={`flex ${
                        isVisitor ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                          isVisitor
                            ? 'bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 text-obsidian-50'
                            : isAgent
                              ? 'bg-white/[0.04] border border-white/8 text-obsidian-100'
                              : 'bg-ruby-500/10 border border-ruby-400/20 text-ruby-300 text-xs italic'
                        }`}
                      >
                        <p className="text-[10px] uppercase tracking-[0.18em] mb-1 opacity-60">
                          {isVisitor
                            ? 'Customer'
                            : m.senderName || m.senderType}
                        </p>
                        <p className="text-sm whitespace-pre-wrap break-words">
                          {m.message}
                        </p>
                        {m.sentAt && (
                          <p className="text-[9px] opacity-50 mt-1 flex items-center gap-1">
                            <Clock size={8} />
                            {new Date(m.sentAt).toLocaleString('en-IN')}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminChatHistory;