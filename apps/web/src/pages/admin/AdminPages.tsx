// Admin → Pages: edit the storefront's info pages (About, FAQ, Care guide…) with a live preview.
// The text uses a small markup (headings, lists, bold, links); HTML is never rendered from it.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, ExternalLink, RotateCcw, Save, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { CONTENT_BODY_MAX, contentPageSchema, type ContentPage } from '@luxe/shared/content';
import { contentService } from '../../services/contentService';
import { errorMessage } from '../../lib/api';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import Modal from '../../components/common/Modal';
import ContentBlocks from '../../components/content/ContentBlocks';

type Draft = { title: string; eyebrow: string; summary: string; body: string };
const toDraft = (p: ContentPage): Draft => ({ title: p.title, eyebrow: p.eyebrow, summary: p.summary, body: p.body });
const same = (a: Draft, b: Draft) => a.title === b.title && a.eyebrow === b.eyebrow && a.summary === b.summary && a.body === b.body;
const date = (v: string) => new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const HELP: [string, string][] = [
  ['## Heading', 'a section heading'],
  ['### Question?', 'a smaller heading; on the FAQ page, a question'],
  ['- item', 'a bullet list'],
  ['**words**', 'bold'],
  ['[text](/size-guide)', 'a link: /page, https://…, mailto:… or tel:…'],
  ['blank line', 'a new paragraph'],
];

export default function AdminPages() {
  const [pages, setPages] = useState<ContentPage[]>([]);
  const [active, setActive] = useState<string>('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [problems, setProblems] = useState<Partial<Record<keyof Draft, string>>>({});

  const current = pages.find((p) => p.slug === active) || null;
  const dirty = !!(current && draft && !same(toDraft(current), draft));

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const r = await contentService.adminPages();
      setPages(r.data);
      const first = r.data[0];
      if (first) { setActive((a) => a || first.slug); }
    } catch (e) {
      setError(errorMessage(e, 'Could not load the pages'));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  // a fresh draft whenever another page is picked
  useEffect(() => {
    const p = pages.find((x) => x.slug === active);
    if (p) { setDraft(toDraft(p)); setProblems({}); }
  }, [active, pages]);

  // don't lose edits when leaving the admin tab
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const pick = (slug: string) => {
    if (slug === active) return;
    if (dirty && !window.confirm('You have unsaved changes on this page. Leave without saving?')) return;
    setActive(slug);
  };

  const replace = (p: ContentPage) => setPages((list) => list.map((x) => (x.slug === p.slug ? p : x)));

  const save = async () => {
    if (!draft || !current) return;
    const check = contentPageSchema.safeParse(draft);
    if (!check.success) {
      const next: Partial<Record<keyof Draft, string>> = {};
      for (const i of check.error.issues) { const k = i.path[0] as keyof Draft; next[k] ??= i.message; }
      setProblems(next);
      return;
    }
    setProblems({});
    setSaving(true);
    try {
      const r = await contentService.savePage(current.slug, draft);
      replace(r.data);
      toast.success('Page saved — it is live now');
    } catch (e) {
      toast.error(errorMessage(e, 'Could not save the page'));
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    if (!current) return;
    try {
      const r = await contentService.resetPage(current.slug);
      replace(r.data);
      setDraft(toDraft(r.data));
      setConfirmReset(false);
      toast.success('Back to the built-in text');
    } catch (e) {
      toast.error(errorMessage(e, 'Could not reset the page'));
    }
  };

  const field = (k: Exclude<keyof Draft, 'body'>, label: string, max: number, hint: string) => (
    <div>
      <div className="flex justify-between items-baseline mb-2">
        <label htmlFor={`pg-${k}`} className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80">{label}</label>
        <span className="text-xs text-obsidian-400 tabular-nums">{draft?.[k].length ?? 0}/{max}</span>
      </div>
      <input id={`pg-${k}`} className="input-glass" maxLength={max} value={draft?.[k] ?? ''} aria-invalid={!!problems[k]}
        onChange={(e) => setDraft((d) => (d ? { ...d, [k]: e.target.value } : d))} />
      <p className={`text-xs mt-1 ${problems[k] ? 'text-ruby-400' : 'text-obsidian-400'}`}>{problems[k] || hint}</p>
    </div>
  );

  if (loading) return <div className="flex justify-center py-24"><Loader size="lg" /></div>;
  if (error) return <div className="p-6"><ErrorState title="Couldn't load the pages" message={error} onRetry={load} /></div>;

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1400px] mx-auto">
      <div className="mb-8">
        <p className="eyebrow mb-3">Content</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">Pages</h1>
        <p className="text-obsidian-400 mt-2">The text of the store's info pages. Changes are live as soon as you save.</p>
      </div>

      <div className="grid lg:grid-cols-[240px_1fr] gap-6">
        <nav aria-label="Pages" className="glass-panel p-2 h-fit">
          <ul>
            {pages.map((p) => (
              <li key={p.slug}>
                <button type="button" onClick={() => pick(p.slug)} aria-current={p.slug === active ? 'page' : undefined}
                  className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center gap-3 ${p.slug === active ? 'bg-gold-400/15 text-gold-600' : 'text-obsidian-200 hover:bg-obsidian-700/20'}`}>
                  <FileText size={16} className="shrink-0" aria-hidden="true" />
                  <span className="flex-1 min-w-0">
                    <span className="block truncate text-sm font-medium">{p.title}</span>
                    <span className="block text-xs text-obsidian-400">{p.customised && p.updatedAt ? `Edited ${date(p.updatedAt)}` : 'Built-in text'}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {current && draft && (
          <section className="glass-panel p-5 md:p-6" aria-labelledby="pg-heading">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <h2 id="pg-heading" className="font-serif text-2xl text-obsidian-50">/{current.slug}</h2>
              <div className="flex flex-wrap gap-2">
                <Link to={`/${current.slug}`} target="_blank" rel="noopener" className="btn-glass !py-2.5 !px-4 !text-xs"><ExternalLink size={14} /> View page</Link>
                {current.customised && (
                  <button type="button" onClick={() => setConfirmReset(true)} className="btn-glass !py-2.5 !px-4 !text-xs"><RotateCcw size={14} /> Reset</button>
                )}
                <button type="button" onClick={save} disabled={!dirty || saving} className="btn-liquid-gold !py-2.5 !px-5 !text-xs" data-testid="page-save">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} {dirty ? 'Save changes' : 'Saved'}
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4 mb-6">
              {field('title', 'Title', 80, 'The page heading and browser tab')}
              {field('eyebrow', 'Small heading', 60, 'Shown above the title')}
              {field('summary', 'Search summary', 160, 'Shown by Google and in link previews')}
            </div>

            <div className="grid xl:grid-cols-2 gap-6">
              <div>
                <div className="flex justify-between items-baseline mb-2">
                  <label htmlFor="pg-body" className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80">Text</label>
                  <span className="text-xs text-obsidian-400 tabular-nums">{draft.body.length}/{CONTENT_BODY_MAX}</span>
                </div>
                <textarea id="pg-body" rows={22} maxLength={CONTENT_BODY_MAX} spellCheck value={draft.body} aria-invalid={!!problems.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                  className="input-glass font-mono text-sm leading-relaxed resize-y" />
                {problems.body && <p className="text-xs text-ruby-400 mt-1">{problems.body}</p>}
                <details className="mt-3 text-sm text-obsidian-300">
                  <summary className="cursor-pointer text-gold-500">How to format the text</summary>
                  <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                    {HELP.map(([code, what]) => (
                      <div key={code} className="contents">
                        <dt><code className="text-xs bg-obsidian-700/30 px-1.5 py-0.5 rounded">{code}</code></dt>
                        <dd className="text-obsidian-400">{what}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80 mb-2">Preview</p>
                <div className="border border-[var(--color-border)] rounded-lg p-5 max-h-[640px] overflow-y-auto" data-testid="page-preview">
                  {draft.eyebrow && <p className="eyebrow mb-2">{draft.eyebrow}</p>}
                  <p className="font-serif text-3xl font-bold text-obsidian-50 mb-5">{draft.title}</p>
                  <ContentBlocks body={draft.body} />
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      <Modal isOpen={confirmReset} onClose={() => setConfirmReset(false)} title="Reset this page?" size="sm">
        <p className="text-obsidian-300 mb-6">The page goes back to the built-in text. Your edited version is removed.</p>
        <div className="flex gap-3 justify-end">
          <button type="button" onClick={() => setConfirmReset(false)} className="btn-glass">Keep my text</button>
          <button type="button" onClick={reset} className="btn-liquid-gold">Reset page</button>
        </div>
      </Modal>
    </div>
  );
}
