import { useEffect, useState } from 'react';
import { settingsService, DEFAULT_STORE_SETTINGS } from '../services/settingsService';

// Public store settings (contact, shipping, payment options) for any component
export function useStoreSettings() {
  const [settings, setSettings] = useState(DEFAULT_STORE_SETTINGS);
  useEffect(() => {
    let alive = true;
    settingsService.getPublic().then((s) => { if (alive) setSettings(s); });
    return () => { alive = false; };
  }, []);
  return settings;
}
