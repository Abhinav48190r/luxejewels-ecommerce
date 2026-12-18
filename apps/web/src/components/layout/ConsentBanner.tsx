// Cookie choices: shown when the store uses Tag Manager and the shopper hasn't chosen yet,
// and again from "Cookie settings" in the footer. Reject is as easy as accept.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie } from 'lucide-react';
import { useStoreSettings } from '../../hooks/useStoreSettings';
import { applyConsent, CONSENT_OPEN_EVENT, readConsent, saveConsent, tagsLoaded, type Consent } from '../../lib/consent';

const CATEGORIES = [
  { key: 'necessary', title: 'Necessary', text: 'Sign-in, your bag and wishlist, and support chat. Always on.' },
  { key: 'analytics', title: 'Analytics', text: 'Counts visits and how pages are used, so we can improve the store.' },
  { key: 'marketing', title: 'Marketing', text: 'Measures our ads and shows you relevant ones on other sites.' },
] as const;

export default function ConsentBanner() {
  const settings = useStoreSettings() as { analytics?: { gtmId?: string } };
  const gtmId = settings.analytics?.gtmId || '';
  const [consent, setConsent] = useState<Consent | null>(() => readConsent());
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState(false);
  const [choice, setChoice] = useState({ analytics: consent?.analytics ?? false, marketing: consent?.marketing ?? false });

  // load tags for a choice made on an earlier visit
  useEffect(() => { if (gtmId) applyConsent(gtmId, consent); }, [gtmId, consent]);

  useEffect(() => {
    const reopen = () => {
      const c = readConsent();
      setChoice({ analytics: c?.analytics ?? false, marketing: c?.marketing ?? false });
      setDetails(true);
      setOpen(true);
    };
    window.addEventListener(CONSENT_OPEN_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, reopen);
  }, []);

  const decide = (c: { analytics: boolean; marketing: boolean }) => {
    const before = readConsent();
    const saved = saveConsent(c);
    setOpen(false);
    setDetails(false);
    // taking consent back: tags that already ran can only be removed by a fresh page
    if (tagsLoaded() && before && ((before.analytics && !c.analytics) || (before.marketing && !c.marketing))) {
      window.location.reload();
      return;
    }
    setConsent(saved);
  };

  // nothing optional to ask about until Tag Manager is set up
  const show = open || (!!gtmId && !consent);
  if (!show) return null;

  return (
    <div role="region" aria-label="Cookie choices" data-testid="consent-banner"
      className="fixed inset-x-0 bottom-0 z-[60] p-3 sm:p-4 pointer-events-none">
      <div className="pointer-events-auto mx-auto max-w-3xl glass-panel shadow-2xl p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <Cookie size={20} className="text-gold-500 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-obsidian-50 mb-1">Cookies on LuxeJewels</h2>
            <p className="text-sm text-obsidian-300">
              We use necessary storage to run the store. With your permission we also use analytics and marketing cookies.
              You can change your mind at any time from "Cookie settings" at the bottom of every page. <Link to="/privacy" className="underline underline-offset-2">Privacy policy</Link>
            </p>
          </div>
        </div>

        {details && (
          <fieldset className="mt-4 space-y-2">
            <legend className="sr-only">Choose cookies</legend>
            {CATEGORIES.map((c) => {
              const fixed = c.key === 'necessary';
              const checked = fixed ? true : choice[c.key];
              return (
                <label key={c.key} className={`flex items-start gap-3 p-3 rounded-lg border border-obsidian-700/40 ${fixed ? 'opacity-80' : 'cursor-pointer'}`}>
                  <input type="checkbox" className="mt-1 accent-[var(--color-accent)]" checked={checked} disabled={fixed}
                    onChange={(e) => !fixed && setChoice({ ...choice, [c.key]: e.target.checked })} />
                  <span>
                    <span className="block text-sm font-medium text-obsidian-50">{c.title}</span>
                    <span className="block text-xs text-obsidian-400">{c.text}</span>
                  </span>
                </label>
              );
            })}
          </fieldset>
        )}

        <div className="mt-4 flex flex-wrap gap-2 justify-end">
          {details ? (
            <button type="button" onClick={() => decide(choice)} className="btn-glass !py-2.5 !px-4 !text-xs">Save choices</button>
          ) : (
            <button type="button" onClick={() => setDetails(true)} className="btn-glass !py-2.5 !px-4 !text-xs">Choose</button>
          )}
          {/* rejecting is as easy and as visible as accepting */}
          <button type="button" onClick={() => decide({ analytics: false, marketing: false })} className="btn-liquid-gold !py-2.5 !px-4 !text-xs">Reject optional</button>
          <button type="button" onClick={() => decide({ analytics: true, marketing: true })} className="btn-liquid-gold !py-2.5 !px-4 !text-xs">Accept all</button>
        </div>
      </div>
    </div>
  );
}
