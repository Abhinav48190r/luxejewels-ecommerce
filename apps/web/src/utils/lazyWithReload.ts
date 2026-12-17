// React.lazy that survives a new deploy (or a dev-server restart): when a page's code file
// can't be fetched any more, reload the page once so the browser picks up the new files.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";

const FLAG = "luxe-chunk-reload";
const CHUNK_ERROR = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;

const session = {
  get: (key: string) => { try { return sessionStorage.getItem(key); } catch { return null; } },
  set: (key: string, value: string) => { try { sessionStorage.setItem(key, value); } catch { /* storage blocked */ } },
  remove: (key: string) => { try { sessionStorage.removeItem(key); } catch { /* storage blocked */ } },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- same bound as React.lazy
export default function lazyWithReload<T extends ComponentType<any>>(load: () => Promise<{ default: T }>): LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      const mod = await load();
      session.remove(FLAG);
      return mod;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (CHUNK_ERROR.test(message) && session.get(FLAG) !== "1") {
        session.set(FLAG, "1");
        window.location.reload();
        return new Promise<never>(() => {}); // keep showing the loader until the reload happens
      }
      throw err;
    }
  });
}
