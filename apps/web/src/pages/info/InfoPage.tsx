// About, FAQ, Contact, Size guide, Care, Sustainability, Certifications, Press — one template.
// The text is edited in Admin → Pages; the built-in text shows until the page loads (or if it can't).
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Mail, Phone, MapPin, Clock, Send, Loader2, type LucideIcon } from 'lucide-react';
import { DEFAULT_PAGES, extractFaq, isContentSlug, parseContent, type ContentSlug } from '@luxe/shared/content';
import { contactMessageSchema } from '@luxe/shared/contact';
import Breadcrumb from '../../components/common/Breadcrumb';
import SizeGuideContent from '../../components/common/SizeGuideContent';
import ContentBlocks from '../../components/content/ContentBlocks';
import { useStoreSettings } from '../../hooks/useStoreSettings';
import { useSeo } from '../../hooks/useSeo';
import { contentService } from '../../services/contentService';
import { errorMessage } from '../../lib/api';

// contact details come from Admin → Settings → Store
function ContactDetails() {
  const { store } = useStoreSettings();
  const rows: [LucideIcon, string, string?][] = [
    [Mail, store.email, store.email ? `mailto:${store.email}` : undefined],
    [Phone, store.phone, store.phone ? `tel:${String(store.phone).replace(/[^+0-9]/g, '')}` : undefined],
    [MapPin, store.address],
    [Clock, store.hours],
  ];
  return (
    <>
      {rows.filter(([, t]) => t).map(([I, t, href]) => (
        <div key={t} className="flex items-center gap-3 text-obsidian-200">
          <I size={18} className="text-gold-400 shrink-0" aria-hidden="true" />
          {href ? <a href={href} className="hover:text-gold-400 break-all">{t}</a> : <span>{t}</span>}
        </div>
      ))}
    </>
  );
}

type Field = 'name' | 'email' | 'phone' | 'message';
const EMPTY = { name: '', email: '', phone: '', message: '', website: '' };

// Messages are kept for the team (Admin → Messages) and mailed to the store.
function ContactForm() {
  const [f, setF] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<{ name: string; email: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const check = contactMessageSchema.safeParse(f);
    if (!check.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of check.error.issues) { const k = issue.path[0] as Field; next[k] ??= issue.message; }
      setErrors(next);
      return;
    }
    setErrors({});
    setSending(true);
    try {
      await contentService.sendMessage({ ...check.data, website: f.website });
      setSent({ name: check.data.name, email: check.data.email });
    } catch (err) {
      setErrors({ message: errorMessage(err, 'Could not send your message. Please try again, or email us.') });
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="glass-card p-6 text-obsidian-200" role="status" data-testid="contact-sent">
        Thanks, {sent.name.split(' ')[0]}! Your message has reached our concierge team. We will write back to <b>{sent.email}</b> within one working day.
      </div>
    );
  }

  const input = (k: Exclude<Field, 'message'>, label: string, type: string, autoComplete: string, optional = false) => (
    <div>
      <label htmlFor={`c-${k}`} className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80 mb-2">
        {label}{optional && <span className="normal-case tracking-normal text-obsidian-400 font-normal"> (optional)</span>}
      </label>
      <input id={`c-${k}`} type={type} autoComplete={autoComplete} className="input-glass" value={f[k]}
        aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `c-${k}-err` : undefined}
        onChange={(e) => setF({ ...f, [k]: e.target.value })} />
      {errors[k] && <p id={`c-${k}-err`} className="text-sm text-ruby-400 mt-1">{errors[k]}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} className="glass-card p-6 space-y-4" noValidate data-testid="contact-form">
      {input('name', 'Your name', 'text', 'name')}
      {input('email', 'Email', 'email', 'email')}
      {input('phone', 'Phone', 'tel', 'tel', true)}
      <div>
        <label htmlFor="c-message" className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80 mb-2">How can we help?</label>
        <textarea id="c-message" rows={5} maxLength={3000} className="input-glass" value={f.message}
          aria-invalid={!!errors.message} aria-describedby={errors.message ? 'c-message-err' : undefined}
          onChange={(e) => setF({ ...f, message: e.target.value })} />
        {errors.message && <p id="c-message-err" className="text-sm text-ruby-400 mt-1" role="alert">{errors.message}</p>}
      </div>
      {/* hidden from people; bots that fill it in are ignored */}
      <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <label htmlFor="c-website">Website</label>
        <input id="c-website" tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
      </div>
      <p className="text-xs text-obsidian-400">We use your details only to answer this message. See our <Link to="/privacy" className="underline underline-offset-2">privacy policy</Link>.</p>
      <button type="submit" disabled={sending} className="btn-liquid-gold w-full justify-center">
        {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} {sending ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}

export default function InfoPage() {
  const { pathname } = useLocation();
  const raw = pathname.replace(/^\//, '').split('/')[0];
  const slug: ContentSlug = isContentSlug(raw) ? raw : 'about';
  const [page, setPage] = useState(() => ({ ...DEFAULT_PAGES[slug], slug }));

  useEffect(() => {
    let alive = true;
    setPage({ ...DEFAULT_PAGES[slug], slug });
    contentService.getPage(slug)
      .then((r) => { if (alive && r.success) setPage({ ...r.data, slug }); })
      .catch(() => { /* the built-in text stays */ });
    return () => { alive = false; };
  }, [slug]);

  const faq = useMemo(() => (slug === 'faq' ? extractFaq(parseContent(page.body)) : []), [slug, page.body]);
  useSeo({
    title: page.title,
    description: page.summary || `${page.eyebrow} — LuxeJewels`,
    jsonLd: faq.length
      ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((q) => ({ '@type': 'Question', name: q.question, acceptedAnswer: { '@type': 'Answer', text: q.answer } })) }
      : null,
  });

  // the last word of the title in gold
  const words = page.title.trim().split(/\s+/);
  const last = words.length > 1 ? words.pop() : null;

  return (
    <div className="container-lux py-12 lg:py-20 max-w-4xl mx-auto">
      <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: page.title }]} />
      {page.eyebrow && <p className="eyebrow mt-8 mb-3">{page.eyebrow}</p>}
      <h1 className={`font-serif text-4xl md:text-6xl font-bold text-obsidian-50 mb-8 ${page.eyebrow ? '' : 'mt-8'}`}>
        {words.join(' ')}{last && <> <span className="text-gradient-gold">{last}</span></>}
      </h1>
      {slug === 'contact' ? (
        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-5">
            <ContentBlocks body={page.body} />
            <ContactDetails />
          </div>
          <ContactForm />
        </div>
      ) : (
        <>
          <ContentBlocks body={page.body} />
          {slug === 'size-guide' && <div className="mt-8"><SizeGuideContent /></div>}
        </>
      )}
      <div className="mt-14 pt-8 border-t border-white/5 flex flex-wrap gap-3">
        <Link to="/products" className="btn-liquid-gold">Shop the collection</Link>
        {slug !== 'contact' && <Link to="/contact" className="btn-glass">Contact us</Link>}
      </div>
    </div>
  );
}
