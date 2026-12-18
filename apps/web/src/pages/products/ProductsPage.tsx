import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { productService } from '../../services/productService';
import ProductCard, { type CardProduct } from '../../components/product/ProductCard';
import EmptyState from '../../components/common/EmptyState';
import Breadcrumb from '../../components/common/Breadcrumb';
import { inr } from '../../utils/format';
import { SlidersHorizontal, ChevronDown, ChevronLeft, ChevronRight, X, Search, Check } from 'lucide-react';
import { useSeo } from '../../hooks/useSeo';

const PAGE_SIZE = 24;

// URL param → API param. Every list filter takes several values ("rings,earrings").
type FilterKey = 'category' | 'metal' | 'purity' | 'colour' | 'stone' | 'occasion' | 'gender';
interface FacetOption { value: string; label?: string; count: number }
type Facets = Partial<Record<string, FacetOption[]>> & { price?: { min: number; max: number }; readyToShip?: number };
interface ListMeta { total?: number; totalPages?: number }
interface Chip { key: FilterKey | 'price' | 'ready'; value?: string; label: string }

const LIST_FILTERS: { key: FilterKey; api: string; title: string; facet: string }[] = [
  { key: 'category', api: 'category', title: 'Category', facet: 'categories' },
  { key: 'metal', api: 'metalType', title: 'Metal', facet: 'metals' },
  { key: 'purity', api: 'metalPurity', title: 'Purity', facet: 'purities' },
  { key: 'colour', api: 'metalColor', title: 'Colour', facet: 'colours' },
  { key: 'stone', api: 'stone', title: 'Stone', facet: 'stones' },
  { key: 'occasion', api: 'occasion', title: 'Occasion', facet: 'occasions' },
  { key: 'gender', api: 'gender', title: 'For', facet: 'genders' },
];
const PRICE_RANGES: [number, number | '', string][] = [[0, 10000, 'Under ₹10k'], [10000, 25000, '₹10k – 25k'], [25000, 75000, '₹25k – 75k'], [75000, '', '₹75k +']];
const SORTS = [['newest', 'Newest'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low'], ['popularity', 'Popularity'], ['rating', 'Top rated']];

const splitList = (v: string | null) => (v ? v.split(',').filter(Boolean) : []);

const ProductsPage = () => {
  // The URL is the single source of truth, so links, search, sharing and the back button all work.
  const [searchParams, setSearchParams] = useSearchParams();
  const sort = searchParams.get('sort') || 'newest';
  const search = searchParams.get('search') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const page = Math.max(1, parseInt(searchParams.get('page') || '') || 1);
  const ready = searchParams.get('ready') === '1';
  const selected = useMemo(
    () => Object.fromEntries(LIST_FILTERS.map((f) => [f.key, splitList(searchParams.get(f.key))])) as Record<FilterKey, string[]>,
    [searchParams],
  );

  const [products, setProducts] = useState<CardProduct[]>([]);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [meta, setMeta] = useState<ListMeta>({});
  const [price, setPrice] = useState({ min: minPrice, max: maxPrice });
  const [reload, setReload] = useState(0);

  const setParams = (patch: Record<string, string | number | string[] | null | undefined>) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      const val = Array.isArray(v) ? v.join(',') : v;
      if (val === '' || val === null || val === undefined) next.delete(k); else next.set(k, String(val));
    }
    if (!('page' in patch)) next.delete('page'); // new filters start again from page 1
    setSearchParams(next);
  };
  const toggle = (key: FilterKey, value: string) => {
    const cur = selected[key];
    setParams({ [key]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] });
  };

  useEffect(() => {
    productService.getFacets().then((r: { success?: boolean; data?: Facets }) => { if (r.success && r.data) setFacets(r.data); }).catch(() => setFacets({}));
  }, []);

  // price boxes follow the URL (e.g. after "Clear all"), and typing is debounced into the URL
  useEffect(() => { setPrice({ min: minPrice, max: maxPrice }); }, [minPrice, maxPrice]);
  useEffect(() => {
    if (price.min === minPrice && price.max === maxPrice) return undefined;
    const timer = setTimeout(() => setParams({ minPrice: price.min, maxPrice: price.max }), 500);
    return () => clearTimeout(timer);
  }, [price.min, price.max]); // eslint-disable-line react-hooks/exhaustive-deps

  const query = searchParams.toString();
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError('');
        const params: Record<string, string | number | undefined> = { sort, search: search || undefined, minPrice: minPrice || undefined, maxPrice: maxPrice || undefined, readyToShip: ready ? 'true' : undefined, page, limit: PAGE_SIZE };
        for (const f of LIST_FILTERS) if (selected[f.key].length) params[f.api] = selected[f.key].join(',');
        const response = await productService.getProducts(params);
        if (!cancelled && response.success) { setProducts(response.data); setMeta(response.meta || {}); }
      } catch {
        if (!cancelled) setError('We could not load the collection. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [query, reload]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [page]);
  // the mobile drawer locks the page behind it
  useEffect(() => {
    if (!showFilters) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setShowFilters(false); };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); };
  }, [showFilters]);

  const labelOf = (key: FilterKey, value: string) => {
    const f = LIST_FILTERS.find((x) => x.key === key);
    return (f && facets?.[f.facet]?.find((o) => o.value === value)?.label) || value;
  };
  const chips: Chip[] = [
    ...(ready ? [{ key: 'ready' as const, label: 'Ready to ship' }] : []),
    ...LIST_FILTERS.flatMap((f) => selected[f.key].map((v): Chip => ({ key: f.key, value: v, label: labelOf(f.key, v) }))),
    ...(minPrice || maxPrice ? [{ key: 'price' as const, label: `${minPrice ? inr(minPrice) : '₹0'} – ${maxPrice ? inr(maxPrice) : 'any'}` }] : []),
  ];
  const clearAll = () => setSearchParams(search ? { search } : {});
  const totalPages = meta.totalPages || 1;
  const oneCategory = selected.category.length === 1 ? labelOf('category', selected.category[0] ?? '') : null;
  const title = search ? `Results for “${search}”` : oneCategory || 'All jewellery';
  // search results aren't indexed; category and full listings are
  useSeo({ title, description: search ? undefined : `${title} — handcrafted, priced live at today's metal rate.`, noindex: !!search });

  const filtersPanel = (
    <div className="space-y-8">
      {(facets?.readyToShip ?? 0) > 0 || ready ? (
        <fieldset>
          <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-obsidian-300 mb-3">Availability</legend>
          <FilterCheck label="Ready to ship" count={facets?.readyToShip} checked={ready} onChange={() => setParams({ ready: ready ? '' : '1' })} />
        </fieldset>
      ) : null}
      {LIST_FILTERS.map((f) => {
        const options = facets?.[f.facet] || [];
        if (facets && options.length === 0) return null;
        return (
          <fieldset key={f.key}>
            <legend className="w-full flex items-center justify-between text-xs font-semibold uppercase tracking-[0.18em] text-obsidian-300 mb-3">
              {f.title}
              {selected[f.key].length > 0 && (
                <button type="button" onClick={() => setParams({ [f.key]: '' })} className="normal-case tracking-normal text-xs font-medium text-obsidian-400 hover:text-obsidian-50 underline underline-offset-4">Clear</button>
              )}
            </legend>
            {!facets ? (
              <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-6 bg-obsidian-800 animate-pulse rounded" />)}</div>
            ) : (
              <div className="space-y-1">
                {options.map((o) => (
                  <FilterCheck key={o.value} label={o.label || o.value} count={o.count}
                    checked={selected[f.key].includes(o.value)} onChange={() => toggle(f.key, o.value)} />
                ))}
              </div>
            )}
          </fieldset>
        );
      })}

      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-obsidian-300 mb-3">Price</legend>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="price-min">Minimum price</label>
          <input id="price-min" type="number" inputMode="numeric" min="0" placeholder={facets?.price ? `${inr(facets.price.min)}` : 'Min'} value={price.min}
            onChange={(e) => setPrice({ ...price, min: e.target.value })} className="input-glass !min-h-[40px] !py-2 text-sm" />
          <span className="text-obsidian-400 text-xs" aria-hidden="true">–</span>
          <label className="sr-only" htmlFor="price-max">Maximum price</label>
          <input id="price-max" type="number" inputMode="numeric" min="0" placeholder={facets?.price ? `${inr(facets.price.max)}` : 'Max'} value={price.max}
            onChange={(e) => setPrice({ ...price, max: e.target.value })} className="input-glass !min-h-[40px] !py-2 text-sm" />
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {PRICE_RANGES.map(([lo, hi, l]) => {
            const on = String(minPrice) === String(lo || '') && String(maxPrice) === String(hi);
            return (
              <button key={l} type="button" aria-pressed={on} onClick={() => setParams(on ? { minPrice: '', maxPrice: '' } : { minPrice: lo || '', maxPrice: hi })}
                className={`px-3 py-1.5 rounded-full border text-xs transition ${on ? 'border-obsidian-50 bg-obsidian-50 text-obsidian-950' : 'border-obsidian-700 text-obsidian-200 hover:border-obsidian-400'}`}>{l}</button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );

  return (
    <div className="min-h-screen">
      {/* PAGE HEADER */}
      <div className="border-b border-obsidian-700">
        <div className="container-lux py-10 md:py-14">
          <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'Shop', link: search || oneCategory ? '/products' : undefined }, ...(search || oneCategory ? [{ label: search ? `Search: ${search}` : oneCategory }] : [])]} />
          <h1 className="text-4xl md:text-6xl font-bold text-obsidian-50 mt-5 tracking-[-0.04em]">{title}</h1>
          <p className="text-obsidian-400 mt-3">
            {(meta.total ?? 0) > 0 ? `${meta.total} ${meta.total === 1 ? 'piece' : 'pieces'} · handcrafted, priced at today's metal rate` : 'Handcrafted, priced at today’s metal rate'}
          </p>
          {search && (
            <button type="button" onClick={() => setParams({ search: '' })} className="mt-4 inline-flex items-center gap-2 text-sm text-obsidian-300 hover:text-obsidian-50 underline underline-offset-4">
              <X size={14} /> Clear search
            </button>
          )}
        </div>
      </div>

      <div className="container-lux py-8 md:py-10">
        <div className="flex gap-10">
          {/* DESKTOP SIDEBAR — sticks below the navbar and scrolls on its own (no visible bar) */}
          <aside className="hidden lg:block w-64 shrink-0" aria-label="Filters">
            <div className="sticky top-[96px] max-h-[calc(100vh-112px)] overflow-y-auto overscroll-contain no-scrollbar pb-8 pr-1">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-obsidian-50">Filters</h2>
                {chips.length > 0 && <button type="button" onClick={clearAll} className="text-sm text-obsidian-300 hover:text-obsidian-50 underline underline-offset-4">Clear all</button>}
              </div>
              {filtersPanel}
            </div>
          </aside>

          {/* RESULTS */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-4 mb-4">
              <button type="button" onClick={() => setShowFilters(true)} aria-expanded={showFilters} aria-controls="filters-drawer"
                className="lg:hidden btn-glass !py-2.5 !px-4 text-sm">
                <SlidersHorizontal size={16} /> Filters{chips.length > 0 ? ` (${chips.length})` : ''}
              </button>
              <p className="hidden lg:block text-sm text-obsidian-400" aria-live="polite">
                {loading ? 'Loading…' : (meta.total ?? 0) > 0 ? <>Showing <b className="text-obsidian-100">{(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, meta.total ?? 0)}</b> of {meta.total}</> : 'No pieces'}
              </p>
              <div className="relative">
                <label htmlFor="sort" className="sr-only">Sort by</label>
                <select id="sort" value={sort} onChange={(e) => setParams({ sort: e.target.value })}
                  className="input-glass !w-auto !min-h-[40px] !py-2 pr-9 text-sm cursor-pointer appearance-none">
                  {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-obsidian-400" aria-hidden="true" />
              </div>
            </div>

            {/* active filters, each removable */}
            {chips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mb-6">
                {chips.map((c) => (
                  <button key={`${c.key}:${c.value || ''}`} type="button"
                    onClick={() => (c.key === 'price' ? setParams({ minPrice: '', maxPrice: '' }) : c.key === 'ready' ? setParams({ ready: '' }) : toggle(c.key, c.value || ''))}
                    className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-full border border-obsidian-600 text-xs text-obsidian-100 hover:border-obsidian-50"
                    aria-label={`Remove filter ${c.label}`}>
                    {c.label} <X size={12} />
                  </button>
                ))}
                <button type="button" onClick={clearAll} className="text-xs text-obsidian-400 hover:text-obsidian-50 underline underline-offset-4 ml-1">Clear all</button>
              </div>
            )}

            {loading && products.length === 0 ? (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6" aria-busy="true" aria-label="Loading products">
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="glass-card overflow-hidden animate-pulse">
                    <div className="aspect-[4/5] bg-obsidian-800" />
                    <div className="p-4 space-y-2"><div className="h-3 w-3/4 bg-obsidian-800 rounded" /><div className="h-3 w-1/3 bg-obsidian-800 rounded" /></div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <EmptyState title="Something went wrong" description={error} action={<button type="button" onClick={() => setReload((n) => n + 1)} className="btn-liquid-gold">Try again</button>} />
            ) : products.length === 0 ? (
              <EmptyState
                icon={Search}
                title={search ? `Nothing found for “${search}”` : 'No pieces match these filters'}
                description={search ? 'Check the spelling or try a broader word like “ring” or “gold”.' : 'Remove a filter or two, or browse everything.'}
                action={<button type="button" onClick={() => setSearchParams({})} className="btn-liquid-gold">Explore all jewellery</button>}
              />
            ) : (
              <>
                <div className={`grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 transition-opacity ${loading ? 'opacity-50' : ''}`}>
                  {products.map((product) => <ProductCard key={product.id} product={product} />)}
                </div>
                {totalPages > 1 && (
                  <nav className="flex items-center justify-center gap-2 mt-12" aria-label="Pagination">
                    <button type="button" disabled={page <= 1} onClick={() => setParams({ page: page - 1 })} className="btn-glass !px-3 !py-2" aria-label="Previous page"><ChevronLeft size={16} /></button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).filter((n) => n === 1 || n === totalPages || Math.abs(n - page) <= 1).map((n, i, arr) => (
                      <span key={n} className="flex items-center gap-2">
                        {i > 0 && n - (arr[i - 1] ?? n) > 1 && <span className="text-obsidian-500">…</span>}
                        <button type="button" onClick={() => setParams({ page: n })} aria-current={n === page ? 'page' : undefined}
                          className={`min-w-[44px] h-11 rounded-full text-sm font-medium transition ${n === page ? 'bg-obsidian-50 text-obsidian-950' : 'border border-obsidian-700 text-obsidian-200 hover:border-obsidian-400'}`}>{n}</button>
                      </span>
                    ))}
                    <button type="button" disabled={page >= totalPages} onClick={() => setParams({ page: page + 1 })} className="btn-glass !px-3 !py-2" aria-label="Next page"><ChevronRight size={16} /></button>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* MOBILE FILTER DRAWER */}
      {showFilters && (
        <div className="lg:hidden fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Filters" id="filters-drawer">
          <button type="button" className="absolute inset-0 bg-obsidian-950/60 cursor-default" aria-label="Close filters" tabIndex={-1} onClick={() => setShowFilters(false)} />
          <div className="absolute inset-y-0 left-0 w-[88%] max-w-sm bg-obsidian-950 border-r border-obsidian-700 flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-obsidian-700">
              <h2 className="text-lg font-bold text-obsidian-50">Filters</h2>
              <div className="flex items-center gap-3">
                {chips.length > 0 && <button type="button" onClick={clearAll} className="text-sm text-obsidian-300 underline underline-offset-4">Clear all</button>}
                <button type="button" onClick={() => setShowFilters(false)} className="w-11 h-11 -mr-2 inline-flex items-center justify-center" aria-label="Close filters"><X size={20} /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain no-scrollbar p-5">{filtersPanel}</div>
            <div className="p-4 border-t border-obsidian-700 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button type="button" onClick={() => setShowFilters(false)} className="btn-liquid-gold w-full">
                {loading ? 'Updating…' : `Show ${meta.total ?? 0} ${meta.total === 1 ? 'piece' : 'pieces'}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Real (visually hidden) checkbox so keyboard and screen readers work
const FilterCheck = ({ label, count, checked, onChange }: { label: string; count?: number; checked: boolean; onChange: () => void }) => (
  <label className="flex items-center gap-3 cursor-pointer group min-h-[36px] rounded-md px-1 -mx-1 hover:bg-obsidian-800 focus-within:ring-2 focus-within:ring-gold-400">
    <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
    <span aria-hidden="true" className={`w-[18px] h-[18px] shrink-0 rounded-[3px] border flex items-center justify-center transition-colors ${checked ? 'bg-obsidian-50 border-obsidian-50 text-obsidian-950' : 'border-obsidian-500 group-hover:border-obsidian-200'}`}>
      {checked && <Check size={12} strokeWidth={3} />}
    </span>
    <span className={`flex-1 text-sm ${checked ? 'text-obsidian-50 font-medium' : 'text-obsidian-200'}`}>{label}</span>
    {count !== undefined && <span className="text-xs text-obsidian-400 tabular-nums">{count}</span>}
  </label>
);

export default ProductsPage;
