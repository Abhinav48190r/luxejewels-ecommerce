// "Install app" — shown only when the browser offers it (Chrome/Edge/Android after the
// service worker is active). Hidden once installed or when the app is already open as an app.
import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

let deferred = null; // the prompt can fire before this component mounts
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; window.dispatchEvent(new Event('luxe-install-ready')); });
}

export default function InstallAppButton({ className = '' }) {
  const [ready, setReady] = useState(!!deferred);
  useEffect(() => {
    const on = () => setReady(true);
    const off = () => { deferred = null; setReady(false); };
    window.addEventListener('luxe-install-ready', on);
    window.addEventListener('appinstalled', off);
    return () => { window.removeEventListener('luxe-install-ready', on); window.removeEventListener('appinstalled', off); };
  }, []);
  const standalone = typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches;
  if (!ready || standalone) return null;
  return (
    <button
      type="button"
      className={`btn-glass !py-2.5 ${className}`}
      onClick={async () => {
        if (!deferred) return;
        deferred.prompt();
        try { await deferred.userChoice; } finally { deferred = null; setReady(false); }
      }}
    >
      <Download size={15} /> Install the LuxeJewels app
    </button>
  );
}
