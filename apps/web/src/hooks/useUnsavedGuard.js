import { useEffect } from 'react';

// Warn before leaving a page with unsaved edits — both when the tab is closed/reloaded
// and when an in-app link (sidebar, breadcrumb…) is clicked. Works with <BrowserRouter>
// (no data router needed): a capture-phase click listener stops the router's navigation.
// samePageOk: links to the same page with another ?query (its own sections) keep the edits, so don't ask.
export function useUnsavedGuard(dirty, { message = 'You have unsaved changes. Leave without saving?', samePageOk = false } = {}) {
  useEffect(() => {
    if (!dirty) return undefined;

    const onBeforeUnload = (e) => { e.preventDefault(); e.returnValue = ''; };
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && (samePageOk || url.search === window.location.search)) return;
      if (!window.confirm(message)) { e.preventDefault(); e.stopPropagation(); }
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, [dirty, message, samePageOk]);
}
