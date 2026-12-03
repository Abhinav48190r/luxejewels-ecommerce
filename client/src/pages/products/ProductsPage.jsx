import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { productService } from '../../services/productService';
import ProductCard from '../../components/product/ProductCard';
import EmptyState from '../../components/common/EmptyState';
import Breadcrumb from '../../components/common/Breadcrumb';
import { SlidersHorizontal, ChevronDown, ChevronLeft, ChevronRight, X, Search } from 'lucide-react';

const PAGE_SIZE = 24;

const ProductsPage = () => {
  // The URL is the single source of truth, so navbar links / search / back button all work.
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'newest';
  const search = searchParams.get('search') || '';
  const metal = searchParams.get('metal') || '';
  const gender = searchParams.get('gender') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const page = Math.max(1, parseInt(searchParams.get('page')) || 1);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [meta, setMeta] = useState({});
  const [price, setPrice] = useState({ min: minPrice, max: maxPrice });

  // update one or more URL params (page resets unless it is the thing changing)
  const setParams = (patch) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v === '' || v === null || v === undefined) next.delete(k); else next.set(k, String(v));
    }
    if (!('page' in patch)) next.delete('page');
    setSearchParams(next);
  };

  useEffect(() => {
    productService.getCategories().then((r) => r.success && setCategories(r.data)).catch(() => {});
  }, []);

  // keep the price boxes in sync when the URL changes (e.g. Clear)
  useEffect(() => { setPrice({ min: minPrice, max: maxPrice }); }, [minPrice, maxPrice]);

  // debounce typing in the price boxes
  useEffect(() => {
    if (price.min === minPrice && price.max === maxPrice) return undefined;
    const t = setTimeout(() => setParams({ minPrice: price.min, maxPrice: price.max }), 500);
    return () => clearTimeout(t);
  }, [price.min, price.max]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError('');
        const response = await productService.getProducts({
          category: category || undefined, sort, search: search || undefined,
          minPrice: minPrice || undefined, maxPrice: maxPrice || undefined,
          metalType: metal || undefined, gender: gender || undefined,
          page, limit: PAGE_SIZE,
        });
        if (!cancelled && response.success) { setProducts(response.data); setMeta(response.meta || {}); }
      } catch {
        if (!cancelled) setError('We could not load the collection. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [category, sort, search, minPrice, maxPrice, metal, gender, page]);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [page]);
  useEffect(() => { setShowFilters(false); }, [category, metal, gender]);

  const clearFilters = () => setSearchParams(search ? { search } : {});
  const activeFilterCount = [category, minPrice, maxPrice, metal, gender].filter(Boolean).length;
  const totalPages = meta.totalPages || 1;
  const categoryName = categories.find((c) => c.slug === category)?.name;
  const title = search ? `“${search}”` : categoryName || 'All Jewelry';

  return (
    <div className="min-h-screen">
      {/* PAGE HEADER */}
      <div className="relative py-14 md:py-20 border-b border-white/5 overflow-hidden">
        <div className="glow-orb w-[500px] h-[500px] bg-gold-500/10 -top-40 left-1/4" />
        <div className="container-lux relative">
          <Breadcrumb items={[{ label: 'Home', link: '/' }, ...(categoryName || search ? [{ label: 'All Jewelry', link: '/products' }, { label: search ? `Search: ${search}` : categoryName }] : [{ label: 'All Jewelry' }])]} />
          <h1 className="font-serif text-4xl md:text-6xl lg:text-7xl font-bold text-obsidian-50 mt-6 leading-[1.05]">
            {search ? <>Results for <span className="text-gradient-gold italic font-normal">{title}</span></> : <>{title.split(' ').slice(0, -1).join(' ')} <span className="text-gradient-gold italic font-normal">{title.split(' ').slice(-1)}</span></>}
          </h1>
          <p className="text-obsidian-300 mt-4 max-w-xl">
            {search ? 'Pieces matching your search.' : 'Explore our collection of handcrafted fine jewelry.'}
            {meta.total > 0 && ` ${meta.total} piece${meta.total !== 1 ? 's' : ''} available.`}
          </p>
          {search && (
            <button type="button" onClick={() => setParams({ search: '' })} className="mt-4 inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-gold-400 hover:text-gold-300">
              <X size={12} /> Clear search
            </button>
          )}
        </div>
      </div>

      <div className="container-lux py-10 md:py-12">
        <div className="flex flex-col lg:flex-row gap-10">
          {/* FILTERS — sidebar on desktop, slide-in drawer on mobile */}
          <aside
            className={`lg:w-72 lg:block lg:static lg:z-auto ${showFilters ? 'fixed inset-y-0 left-0 z-50 w-[86%] max-w-sm overflow-y-auto bg-obsidian-900 shadow-2xl' : 'hidden'}`}
            aria-label="Filters"
          >
            <div className="lg:sticky lg:top-28">
              <div className="glass-panel p-6 lg:p-8 min-h-full lg:min-h-0 rounded-none lg:rounded-2xl">
                <div className="flex items-center justify-between mb-8 pb-6 border-b border-white/5">
                  <h2 className="font-serif text-xl font-bold text-obsidian-50">Refine</h2>
                  <div className="flex items-center gap-4">
                    {activeFilterCount > 0 && (
                      <button type="button" onClick={clearFilters} className="text-[10px] uppercase tracking-[0.2em] text-gold-400 hover:text-gold-300 font-medium transition-colors">
                        Clear ({activeFilterCount})
                      </button>
                    )}
                    <button type="button" onClick={() => setShowFilters(false)} className="lg:hidden p-2 -mr-2 text-obsidian-300" aria-label="Close filters"><X size={18} /></button>
                  </div>
                </div>

                <FilterGroup title="Category">
                  <FilterRadio name="category" label="All" checked={category === ''} onChange={() => setParams({ category: '' })} />
                  {categories.map((cat) => (
                    <FilterRadio key={cat.id} name="category" label={cat.name} checked={category === cat.slug} onChange={() => setParams({ category: cat.slug })} />
                  ))}
                </FilterGroup>

                <FilterGroup title="Price Range">
                  <div className="flex items-center gap-3">
                    <input type="number" inputMode="numeric" min="0" placeholder="Min ₹" aria-label="Minimum price" value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value })} className="input-glass text-sm py-2 px-3" />
                    <span className="text-obsidian-400 text-xs">—</span>
                    <input type="number" inputMode="numeric" min="0" placeholder="Max ₹" aria-label="Maximum price" value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value })} className="input-glass text-sm py-2 px-3" />
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {[[0, 25000, 'Under ₹25k'], [25000, 75000, '₹25k – 75k'], [75000, '', '₹75k +']].map(([lo, hi, l]) => (
                      <button key={l} type="button" onClick={() => setParams({ minPrice: lo || '', maxPrice: hi })}
                        className={`px-3 py-1.5 rounded-full border text-[11px] transition ${String(minPrice) === String(lo || '') && String(maxPrice) === String(hi) ? 'border-gold-400 text-gold-300 bg-gold-400/10' : 'border-white/10 text-obsidian-300 hover:border-gold-400/50'}`}>{l}</button>
                    ))}
                  </div>
                </FilterGroup>

                <FilterGroup title="Metal">
                  <div className="relative">
                    <select value={metal} onChange={(e) => setParams({ metal: e.target.value })} aria-label="Metal" className="input-glass appearance-none cursor-pointer pr-10 text-sm">
                      <option value="" className="bg-obsidian-800">All Metals</option>
                      <option value="Gold" className="bg-obsidian-800">Gold</option>
                      <option value="Silver" className="bg-obsidian-800">Silver</option>
                      <option value="Platinum" className="bg-obsidian-800">Platinum</option>
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-obsidian-400" />
                  </div>
                </FilterGroup>

                <FilterGroup title="For" last>
                  {[['', 'All'], ['Women', 'Women'], ['Men', 'Men'], ['Unisex', 'Unisex']].map(([v, l]) => (
                    <FilterRadio key={l} name="gender" label={l} checked={gender === v} onChange={() => setParams({ gender: v })} />
                  ))}
                </FilterGroup>

                <button type="button" onClick={() => setShowFilters(false)} className="lg:hidden w-full btn-liquid-gold justify-center mt-8">
                  Show {meta.total ?? ''} results
                </button>
              </div>
            </div>
          </aside>

          {/* PRODUCTS GRID */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-4 mb-8 pb-6 border-b border-white/5">
              <button type="button" onClick={() => setShowFilters(true)} className="lg:hidden flex items-center gap-2 text-sm font-medium uppercase tracking-[0.15em] text-obsidian-100 min-h-[44px]" aria-expanded={showFilters}>
                <SlidersHorizontal size={16} />
                Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
              </button>

              <p className="hidden lg:block text-sm text-obsidian-400">
                {meta.total > 0 ? <>Showing <span className="text-obsidian-100 font-semibold">{(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, meta.total)}</span> of {meta.total}</> : 'No items'}
              </p>

              <div className="relative">
                <select value={sort} onChange={(e) => setParams({ sort: e.target.value })} aria-label="Sort by"
                  className="appearance-none bg-transparent border-b border-obsidian-600 pr-8 py-2 text-sm uppercase tracking-[0.14em] font-medium text-obsidian-100 focus:outline-none focus:border-gold-400 cursor-pointer">
                  <option value="newest" className="bg-obsidian-800">Newest</option>
                  <option value="price-asc" className="bg-obsidian-800">Price: Low to High</option>
                  <option value="price-desc" className="bg-obsidian-800">Price: High to Low</option>
                  <option value="popularity" className="bg-obsidian-800">Popularity</option>
                  <option value="rating" className="bg-obsidian-800">Top Rated</option>
                </select>
                <ChevronDown size={14} className="absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none text-gold-400" />
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6" aria-busy="true" aria-label="Loading products">
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="glass-card overflow-hidden animate-pulse">
                    <div className="aspect-square bg-white/5" />
                    <div className="p-4 space-y-2"><div className="h-3 w-3/4 bg-white/5 rounded" /><div className="h-3 w-1/3 bg-white/5 rounded" /></div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <EmptyState title="Something went wrong" description={error} action={<button type="button" onClick={() => setSearchParams(new URLSearchParams(searchParams))} className="btn-liquid-gold">Try again</button>} />
            ) : products.length === 0 ? (
              <EmptyState
                icon={Search}
                title={search ? `Nothing found for “${search}”` : 'No pieces found'}
                description={search ? 'Check the spelling or try a broader word like “ring” or “gold”.' : 'Try adjusting your filters, or explore our full collection.'}
                action={<button type="button" onClick={() => setSearchParams({})} className="btn-liquid-gold">See all jewelry</button>}
              />
            ) : (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                  {products.map((product) => <ProductCard key={product.id} product={product} />)}
                </div>
                {totalPages > 1 && (
                  <nav className="flex items-center justify-center gap-2 mt-12" aria-label="Pagination">
                    <button type="button" disabled={page <= 1} onClick={() => setParams({ page: page - 1 })} className="btn-glass !px-3 !py-2 disabled:opacity-30" aria-label="Previous page"><ChevronLeft size={16} /></button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).filter((n) => n === 1 || n === totalPages || Math.abs(n - page) <= 1).map((n, i, arr) => (
                      <span key={n} className="flex items-center gap-2">
                        {i > 0 && n - arr[i - 1] > 1 && <span className="text-obsidian-500">…</span>}
                        <button type="button" onClick={() => setParams({ page: n })} aria-current={n === page ? 'page' : undefined}
                          className={`min-w-[40px] h-10 rounded-full text-sm font-medium transition ${n === page ? 'bg-gold-400 text-obsidian-900' : 'border border-white/10 text-obsidian-200 hover:border-gold-400/60'}`}>{n}</button>
                      </span>
                    ))}
                    <button type="button" disabled={page >= totalPages} onClick={() => setParams({ page: page + 1 })} className="btn-glass !px-3 !py-2 disabled:opacity-30" aria-label="Next page"><ChevronRight size={16} /></button>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile filter backdrop (below the drawer) */}
      {showFilters && <div className="lg:hidden fixed inset-0 bg-obsidian-950/70 backdrop-blur-sm z-40" onClick={() => setShowFilters(false)} aria-hidden="true" />}
    </div>
  );
};

const FilterGroup = ({ title, children, last = false }) => (
  <fieldset className={last ? '' : 'mb-8'}>
    <legend className="text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-4">{title}</legend>
    <div className="space-y-3">{children}</div>
  </fieldset>
);

// Real (visually hidden) radio so keyboard + screen readers work
const FilterRadio = ({ name, label, checked, onChange }) => (
  <label className="flex items-center gap-3 cursor-pointer group min-h-[32px]">
    <input type="radio" name={name} checked={checked} onChange={onChange} className="peer sr-only" />
    <span className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all duration-300 peer-focus-visible:ring-2 peer-focus-visible:ring-gold-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-obsidian-900 ${checked ? 'border-gold-400 bg-gold-400/20 shadow-gold-glow' : 'border-white/15 group-hover:border-gold-400/60'}`}>
      {checked && <span className="w-1.5 h-1.5 rounded-full bg-gold-400" />}
    </span>
    <span className={`text-sm transition-colors ${checked ? 'text-obsidian-50 font-medium' : 'text-obsidian-300 group-hover:text-obsidian-100'}`}>{label}</span>
  </label>
);

export default ProductsPage;
