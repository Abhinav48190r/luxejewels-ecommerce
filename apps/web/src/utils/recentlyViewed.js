// "Recently viewed" — kept in this browser only (no account needed).
// Each entry is a small snapshot so the strip can render without extra API calls.
const KEY = 'luxe-recent';
const MAX = 12;
export const RECENT_EVENT = 'luxe-recent-change';

const read = () => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

const write = (list) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(RECENT_EVENT));
  } catch {
    /* storage full or blocked — the feature simply stays empty */
  }
};

/** type: 'product' | 'set' */
export const addRecent = ({ type, slug, name, image, price, label }) => {
  if (!slug || !name) return;
  const entry = { type, slug, name, image: image || null, price: Number(price) || null, label: label || '', at: Date.now() };
  write([entry, ...read().filter((x) => !(x.type === type && x.slug === slug))].slice(0, MAX));
};

export const getRecent = ({ exclude } = {}) =>
  read().filter((x) => !(exclude && x.type === exclude.type && x.slug === exclude.slug));

export const clearRecent = () => write([]);
