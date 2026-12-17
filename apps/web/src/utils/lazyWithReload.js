// React.lazy that survives a new deploy (or a dev-server restart): when a page's code file
// can't be fetched any more, reload the page once so the browser picks up the new files.
import { lazy } from 'react';

const FLAG = 'luxe-chunk-reload';

export default function lazyWithReload(load) {
  return lazy(async () => {
    try {
      const mod = await load();
      try { sessionStorage.removeItem(FLAG); } catch { /* storage blocked */ }
      return mod;
    } catch (err) {
      const isChunkError = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(String(err?.message || err));
      let reloaded = false;
      try { reloaded = sessionStorage.getItem(FLAG) === '1'; } catch { /* storage blocked */ }
      if (isChunkError && !reloaded) {
        try { sessionStorage.setItem(FLAG, '1'); } catch { /* storage blocked */ }
        window.location.reload();
        return new Promise(() => {}); // keep showing the loader until the reload happens
      }
      throw err;
    }
  });
}
