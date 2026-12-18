// Navbar search with live suggestions: categories, products and sets as you type
// (from 2 characters, 200 ms after the last key), plus this browser's recent searches.
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Layers, Tag, ArrowRight, Loader2, History, X } from 'lucide-react';
import { productService } from '../../services/productService';
import { kitService } from '../../services/kitService';
import { recentSearches, rememberSearch, clearSearches } from '../../lib/storefront';

const POPULAR = ['Rings', 'Diamond studs', 'Hathphool', 'Gold chain', 'Mangalsutra', 'Bangles'];
const DEBOUNCE_MS = 200;
const MIN_CHARS = 2;
const inr = (v: unknown) => '₹' + Math.round(Number(v) || 0).toLocaleString('en-IN');

interface Image { url?: string }
interface Category { id: string; name: string; slug: string }
interface ProductHit { id: string; name: string; slug: string; displayPrice?: number; images?: Image[]; category?: { name?: string } }
interface KitHit { id: string; name: string; slug: string; displayPrice?: number; images?: Image[] }

let categoriesCache: Category[] | null = null;
const searchHref = (t: string) => `/products?search=${encodeURIComponent(t)}`;

function Highlight({ text, q }: { text: string; q: string }) {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (!q || i < 0) return text;
  return <>{text.slice(0, i)}<mark className="bg-transparent text-gold-400 font-semibold">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

export default function SearchSuggest({ onClose, autoFocus = true }: { onClose?: () => void; autoFocus?: boolean }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [products, setProducts] = useState<ProductHit[]>([]);
  const [kits, setKits] = useState<KitHit[]>([]);
  const [categories, setCategories] = useState<Category[]>(categoriesCache || []);
  const [recent, setRecent] = useState<string[]>(recentSearches);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  // the list shows while the search has focus (in the mobile drawer it would cover the menu otherwise)
  const [focused, setFocused] = useState(autoFocus);
  const req = useRef(0);
  const term = q.trim();

  useEffect(() => {
    if (categoriesCache) return;
    productService.getCategories().then((r: { success?: boolean; data?: Category[] }) => {
      if (r.success && r.data) { categoriesCache = r.data; setCategories(r.data); }
    }).catch(() => {});
  }, []);

  // debounced live search
  useEffect(() => {
    if (term.length < MIN_CHARS) { setProducts([]); setKits([]); setLoading(false); return undefined; }
    const my = ++req.current;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const [p, k] = await Promise.all([
          productService.getProducts({ search: term, limit: 5 }).catch(() => null),
          kitService.getAllKits({ search: term, limit: 3 }).catch(() => null),
        ]);
        if (my !== req.current) return;
        setProducts(p?.data || []);
        const kd = k?.data;
        setKits((kd?.kits || kd || []).slice(0, 3));
      } finally {
        if (my === req.current) setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [term]);

  const catMatches = useMemo(() => (term.length < 1 ? [] : categories.filter((c) => c.name.toLowerCase().includes(term.toLowerCase())).slice(0, 3)), [categories, term]);

  // flat list for keyboard navigation
  const items = useMemo(() => [
    ...catMatches.map((c) => ({ key: 'c' + c.id, to: `/products?category=${c.slug}` })),
    ...products.map((p) => ({ key: 'p' + p.id, to: `/products/${p.slug}` })),
    ...kits.map((k) => ({ key: 'k' + k.id, to: `/kits/${k.slug}` })),
    ...(term ? [{ key: 'all', to: searchHref(term) }] : []),
  ], [catMatches, products, kits, term]);
  useEffect(() => setActive(-1), [term]);

  const go = (to: string) => { navigate(to); onClose?.(); };
  // a search that leads to results or a product is worth remembering
  const goSearch = (to: string) => { if (term.length >= MIN_CHARS) rememberSearch(term); go(to); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (active >= 0 && items[active]) return goSearch(items[active].to);
    if (term) goSearch(searchHref(term));
  };
  const forget = () => { clearSearches(); setRecent([]); };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') { onClose?.(); return; }
    if (!items.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % items.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a <= 0 ? items.length - 1 : a - 1)); }
  };
  const idx = (key: string) => items.findIndex((x) => x.key === key);
  const rowCls = (key: string) => `w-full flex items-center gap-3 px-4 py-2.5 text-left rounded-xl transition ${idx(key) === active ? 'bg-gold-400/10' : 'hover:bg-white/5'}`;
  const nothing = term.length >= MIN_CHARS && !loading && !products.length && !kits.length && !catMatches.length;

  return (
    <div
      className="relative max-w-2xl mx-auto"
      onFocus={() => setFocused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false); }}
    >
      <form onSubmit={submit} role="search">
        <label htmlFor="site-search" className="sr-only">Search the store</label>
        <input
          id="site-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKey}
          placeholder="Search for rings, necklaces, earrings..."
          autoFocus={autoFocus}
          autoComplete="off"
          role="combobox"
          aria-expanded={focused}
          aria-controls="search-suggestions"
          aria-activedescendant={active >= 0 ? `sugg-${items[active]?.key}` : undefined}
          className="input-glass text-lg py-4 pr-12"
        />
        <button type="submit" className="absolute right-3 top-[30px] -translate-y-1/2 p-2 text-obsidian-300 hover:text-gold-400" aria-label="Search">
          {loading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
        </button>
      </form>

      <div id="search-suggestions" role="listbox" hidden={!focused} className="absolute left-0 right-0 mt-2 glass-panel p-2 max-h-[70vh] overflow-y-auto shadow-2xl z-50">
        {!term && recent.length > 0 && (
          <div className="p-3 pb-1">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-400/80">Recent searches</p>
              <button type="button" onClick={forget} className="inline-flex items-center gap-1 text-xs text-obsidian-400 hover:text-gold-400">
                <X size={12} aria-hidden="true" /> Clear
              </button>
            </div>
            {recent.map((r) => (
              <button key={r} type="button" onClick={() => { rememberSearch(r); go(searchHref(r)); }} className="w-full flex items-center gap-3 px-1 py-2 text-left text-sm text-obsidian-200 hover:text-gold-400">
                <History size={14} className="text-obsidian-500 shrink-0" aria-hidden="true" /> {r}
              </button>
            ))}
          </div>
        )}

        {!term && (
          <div className="p-3">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-400/80 mb-3">Popular searches</p>
            <div className="flex flex-wrap gap-2">
              {POPULAR.map((p) => (
                <button key={p} type="button" onClick={() => setQ(p)} className="px-3 py-1.5 rounded-full border border-white/10 text-sm text-obsidian-200 hover:border-gold-400/60 hover:text-gold-400 transition">{p}</button>
              ))}
            </div>
          </div>
        )}

        {catMatches.length > 0 && (
          <div className="pb-1">
            <p className="px-4 pt-2 pb-1 text-xs font-semibold uppercase tracking-[0.22em] text-gold-400/80">Categories</p>
            {catMatches.map((c) => (
              <button key={c.id} id={`sugg-c${c.id}`} role="option" aria-selected={idx('c' + c.id) === active} type="button" onClick={() => goSearch(`/products?category=${c.slug}`)} className={rowCls('c' + c.id)}>
                <Tag size={15} className="text-gold-400 shrink-0" />
                <span className="text-obsidian-100"><Highlight text={c.name} q={term} /></span>
              </button>
            ))}
          </div>
        )}

        {products.length > 0 && (
          <div className="pb-1">
            <p className="px-4 pt-2 pb-1 text-xs font-semibold uppercase tracking-[0.22em] text-gold-400/80">Products</p>
            {products.map((p) => (
              <button key={p.id} id={`sugg-p${p.id}`} role="option" aria-selected={idx('p' + p.id) === active} type="button" onClick={() => goSearch(`/products/${p.slug}`)} className={rowCls('p' + p.id)}>
                <span className="w-11 h-11 rounded-lg overflow-hidden bg-white/5 shrink-0">
                  {p.images?.[0]?.url && <img src={p.images[0].url.includes('unsplash') ? p.images[0].url.replace(/w=\d+/, 'w=120') : p.images[0].url} alt="" className="w-full h-full object-cover" loading="lazy" />}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm text-obsidian-50 truncate"><Highlight text={p.name} q={term} /></span>
                  <span className="block text-xs text-obsidian-400">{p.category?.name}</span>
                </span>
                <span className="text-sm text-gold-400 tabular-nums shrink-0"><span className="text-xs text-obsidian-400 mr-1">From</span>{inr(p.displayPrice)}</span>
              </button>
            ))}
          </div>
        )}

        {kits.length > 0 && (
          <div className="pb-1">
            <p className="px-4 pt-2 pb-1 text-xs font-semibold uppercase tracking-[0.22em] text-gold-400/80">Sets</p>
            {kits.map((k) => (
              <button key={k.id} id={`sugg-k${k.id}`} role="option" aria-selected={idx('k' + k.id) === active} type="button" onClick={() => goSearch(`/kits/${k.slug}`)} className={rowCls('k' + k.id)}>
                <span className="w-11 h-11 rounded-lg overflow-hidden bg-white/5 shrink-0 flex items-center justify-center">
                  {k.images?.[0]?.url ? <img src={k.images[0].url} alt="" className="w-full h-full object-cover" loading="lazy" /> : <Layers size={16} className="text-gold-400" />}
                </span>
                <span className="flex-1 min-w-0 text-sm text-obsidian-50 truncate"><Highlight text={k.name} q={term} /></span>
                <span className="text-sm text-gold-400 tabular-nums shrink-0"><span className="text-xs text-obsidian-400 mr-1">From</span>{inr(k.displayPrice)}</span>
              </button>
            ))}
          </div>
        )}

        {nothing && <p className="px-4 py-5 text-sm text-obsidian-300">Nothing found for “{term}”. Try “ring”, “gold” or “diamond”.</p>}

        {term && (
          <button id="sugg-all" role="option" aria-selected={idx('all') === active} type="button" onClick={() => goSearch(searchHref(term))} className={`${rowCls('all')} border-t border-white/5 mt-1 justify-between`}>
            <span className="text-sm text-obsidian-200">See all results for “<span className="text-gold-400">{term}</span>”</span>
            <ArrowRight size={14} className="text-gold-400" />
          </button>
        )}
      </div>
    </div>
  );
}
