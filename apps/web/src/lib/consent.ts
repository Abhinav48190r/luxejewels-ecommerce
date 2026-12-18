// Cookie consent and Google Tag Manager.
// - Nothing optional loads until the shopper chooses. "Necessary" (sign-in, bag, wishlist,
//   support chat) is always on and needs no consent.
// - Tag Manager is loaded only when Admin → Settings → Analytics has a container ID AND the
//   shopper allowed analytics or marketing. Google Consent Mode v2 starts every tag at "denied"
//   and is updated to what the shopper chose.
// - Taking consent back reloads the page, so tags that already ran are gone.

export interface Consent { v: 1; analytics: boolean; marketing: boolean; at: string }

const KEY = 'luxe-consent';
export const CONSENT_OPEN_EVENT = 'luxe-consent-open';
const GTM_ID = /^GTM-[A-Z0-9]{4,12}$/;

declare global {
  interface Window { dataLayer?: unknown[] }
}

export function readConsent(): Consent | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && v.v === 1 && typeof v.analytics === 'boolean' && typeof v.marketing === 'boolean') return v as Consent;
  } catch { /* blocked storage: ask again */ }
  return null;
}

export function saveConsent(choice: { analytics: boolean; marketing: boolean }): Consent {
  const c: Consent = { v: 1, analytics: choice.analytics, marketing: choice.marketing, at: new Date().toISOString() };
  try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* the choice lasts for this visit */ }
  return c;
}

/** Opens the cookie choices again (footer link). */
export const openConsentSettings = () => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));

// gtag() must push the real `arguments` object, which is what Tag Manager reads
function gtag(..._args: unknown[]) {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer = window.dataLayer || []).push(arguments);
}

let defaultsSet = false;
let loadedId: string | null = null;

/** Apply a choice: update Consent Mode, and load Tag Manager once when something optional is allowed. */
export function applyConsent(gtmId: string, c: Consent | null) {
  const id = gtmId.trim().toUpperCase();
  if (!GTM_ID.test(id)) return;
  if (!defaultsSet) {
    gtag('consent', 'default', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied',
      functionality_storage: 'granted', security_storage: 'granted', wait_for_update: 500,
    });
    defaultsSet = true;
  }
  if (!c) return;
  const ads = c.marketing ? 'granted' : 'denied';
  gtag('consent', 'update', { analytics_storage: c.analytics ? 'granted' : 'denied', ad_storage: ads, ad_user_data: ads, ad_personalization: ads });
  if ((c.analytics || c.marketing) && loadedId !== id) {
    loadedId = id;
    (window.dataLayer = window.dataLayer || []).push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
    s.dataset.consent = 'gtm';
    document.head.appendChild(s);
  }
}

/** Whether Tag Manager has been loaded on this page (taking consent back then needs a reload). */
export const tagsLoaded = () => loadedId !== null;
