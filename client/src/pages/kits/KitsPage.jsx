import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { kitService } from '../../services/kitService';
import KitCard from '../../components/kit/KitCard';
import Loader from '../../components/common/Loader';
import Breadcrumb from '../../components/common/Breadcrumb';
import {
  Layers, Search, SlidersHorizontal, ChevronLeft, ChevronRight,
  X, Sparkles, Filter, Crown, Users, Gem,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useSeo } from '../../hooks/useSeo';

// ============================================
// CONFIG
// ============================================
const KIT_TYPES = [
  { value: '', label: 'All Kits', icon: Layers },
  { value: 'HATH_PHOOL', label: 'Hath Phool', icon: Crown },
  { value: 'COUPLE_BANDS', label: 'Couple Bands', icon: Users },
  { value: 'BRIDAL_SET', label: 'Bridal Set', icon: Sparkles },
  { value: 'NECKLACE_SET', label: 'Necklace Set', icon: Gem },
  { value: 'NECKLACE_EARRING_SET', label: 'Necklace + Earring', icon: Gem },
  { value: 'RING_BRACELET_SET', label: 'Ring + Bracelet', icon: Gem },
  { value: 'BANGLE_SET', label: 'Bangle Set', icon: Gem },
  { value: 'ANKLET_SET', label: 'Anklet Set', icon: Gem },
];

const RING_COUNTS = [1, 2, 3, 4, 5];
const METAL_TYPES = ['Gold', 'Silver', 'Platinum'];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price-asc', label: 'Price: Low → High' },
  { value: 'price-desc', label: 'Price: High → Low' },
  { value: 'name-asc', label: 'Name: A → Z' },
  { value: 'ring-count-desc', label: 'Most Rings' },
];

const KitsPage = () => {
  useSeo({ title: 'Jewellery sets', description: 'Bridal sets, couple bands and matching jewellery — build your set and see the live price.' });
  const [searchParams, setSearchParams] = useSearchParams();
  const [kits, setKits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({});
  const [showFilters, setShowFilters] = useState(false);

  // Filter state
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [kitType, setKitType] = useState(searchParams.get('kitType') || '');
  const [ringCount, setRingCount] = useState(
    searchParams.get('ringCount') || '',
  );
  const [metalType, setMetalType] = useState(
    searchParams.get('metalType') || '',
  );
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(
    parseInt(searchParams.get('page') || '1'),
  );

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  // Count active filters
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (kitType) count++;
    if (ringCount) count++;
    if (metalType) count++;
    return count;
  }, [kitType, ringCount, metalType]);

  // Load kits
  const loadKits = useCallback(async () => {
    try {
      setLoading(true);
      const r = await kitService.getAllKits({
        search: debouncedSearch || undefined,
        kitType: kitType || undefined,
        ringCount: ringCount || undefined,
        metalType: metalType || undefined,
        sort,
        page,
        limit: 12,
      });
      if (r.success) {
        setKits(r.data || []);
        setMeta(r.meta || {});
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to load kits');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, kitType, ringCount, metalType, sort, page]);

  useEffect(() => {
    loadKits();
  }, [loadKits]);

  // Sync URL
  useEffect(() => {
    const params = {};
    if (debouncedSearch) params.search = debouncedSearch;
    if (kitType) params.kitType = kitType;
    if (ringCount) params.ringCount = ringCount;
    if (metalType) params.metalType = metalType;
    if (sort !== 'newest') params.sort = sort;
    if (page > 1) params.page = page.toString();
    setSearchParams(params, { replace: true });
  }, [
    debouncedSearch,
    kitType,
    ringCount,
    metalType,
    sort,
    page,
    setSearchParams,
  ]);

  // Clear all filters
  const clearFilters = () => {
    setSearch('');
    setKitType('');
    setRingCount('');
    setMetalType('');
    setSort('newest');
    setPage(1);
  };

  // Remove single filter
  const removeFilter = (key) => {
    if (key === 'kitType') setKitType('');
    if (key === 'ringCount') setRingCount('');
    if (key === 'metalType') setMetalType('');
    if (key === 'search') setSearch('');
    setPage(1);
  };

  const hasFilters = activeFilterCount > 0 || debouncedSearch;

  return (
    <div className="container-lux py-12 lg:py-20">
      <Breadcrumb
        items={[{ label: 'Home', link: '/' }, { label: 'Sets' }]}
      />

      {/* ============================================ */}
      {/* HERO */}
      {/* ============================================ */}
      <div className="mt-8 mb-12 relative">
        <div
          className="glow-orb w-[400px] h-[400px] bg-gold-500/10 -top-20 -left-20"
          aria-hidden="true"
        />
        <div className="relative text-center max-w-2xl mx-auto">
          <p className="eyebrow mb-4">Curated Collections</p>
          <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl font-bold text-obsidian-50 mb-6">
            Jewellery{' '}
            <span className="text-gradient-gold">Sets</span>
          </h1>
          <p className="text-obsidian-300 text-lg leading-relaxed">
            Complete jewellery assemblies — bridal hath phools, matching couple
            bands, and coordinated sets crafted as one.
          </p>
        </div>
      </div>

      {/* ============================================ */}
      {/* PRIMARY FILTER BAR */}
      {/* ============================================ */}
      <div className="glass-panel p-4 mb-6 sticky top-20 z-20">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-obsidian-500"
              size={16}
            />
            <input
              type="text"
              placeholder="Search kits by name, type, or metal..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-glass pl-11 pr-10"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-obsidian-500 hover:text-obsidian-200 transition-colors"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Sort dropdown */}
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="input-glass !w-auto cursor-pointer text-sm"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value} className="bg-obsidian-800">
                {o.label}
              </option>
            ))}
          </select>

          {/* Mobile: Filter toggle button */}
          <button
            onClick={() => setShowFilters((s) => !s)}
            className="lg:hidden btn-glass justify-center relative"
          >
            <SlidersHorizontal size={16} />
            Filters
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gold-400 text-obsidian-950 text-xs font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Active filter pills */}
        {hasFilters && (
          <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-white/5">
            <span className="text-xs uppercase tracking-[0.24em] text-obsidian-500 font-semibold">
              Active:
            </span>

            {debouncedSearch && (
              <FilterPill
                label={`"${debouncedSearch}"`}
                onRemove={() => removeFilter('search')}
              />
            )}

            {kitType && (
              <FilterPill
                label={
                  KIT_TYPES.find((t) => t.value === kitType)?.label || kitType
                }
                onRemove={() => removeFilter('kitType')}
              />
            )}

            {ringCount && (
              <FilterPill
                label={`${ringCount} Ring${parseInt(ringCount) > 1 ? 's' : ''}`}
                onRemove={() => removeFilter('ringCount')}
              />
            )}

            {metalType && (
              <FilterPill
                label={metalType}
                onRemove={() => removeFilter('metalType')}
              />
            )}

            <button
              onClick={clearFilters}
              className="ml-auto text-xs uppercase tracking-[0.24em] text-ruby-400 hover:text-ruby-300 font-semibold transition-colors"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* ============================================ */}
      {/* EXPANDED FILTERS (mobile: toggle, desktop: always) */}
      {/* ============================================ */}
      <div
        className={`glass-panel p-5 mb-8 space-y-6 ${
          showFilters ? 'block' : 'hidden lg:block'
        }`}
      >
        {/* Kit Type */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={12} className="text-gold-400" />
            <span className="text-xs uppercase tracking-[0.24em] font-semibold text-gold-400/80">
              Kit Type
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {KIT_TYPES.map((t) => (
              <FilterChip
                key={t.value}
                label={t.label}
                active={kitType === t.value}
                onClick={() => {
                  setKitType(t.value);
                  setPage(1);
                }}
              />
            ))}
          </div>
        </div>

        {/* Ring Count + Metal — side by side on desktop */}
        <div className="grid md:grid-cols-2 gap-6 pt-4 border-t border-white/5">
          {/* Ring Count */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Crown size={12} className="text-gold-400" />
              <span className="text-xs uppercase tracking-[0.24em] font-semibold text-gold-400/80">
                Ring Count
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <FilterChip
                label="Any"
                active={ringCount === ''}
                onClick={() => {
                  setRingCount('');
                  setPage(1);
                }}
              />
              {RING_COUNTS.map((n) => (
                <FilterChip
                  key={n}
                  label={`${n} Ring${n > 1 ? 's' : ''}`}
                  active={ringCount === String(n)}
                  onClick={() => {
                    setRingCount(String(n));
                    setPage(1);
                  }}
                />
              ))}
            </div>
          </div>

          {/* Metal */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Gem size={12} className="text-gold-400" />
              <span className="text-xs uppercase tracking-[0.24em] font-semibold text-gold-400/80">
                Metal
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <FilterChip
                label="Any"
                active={metalType === ''}
                onClick={() => {
                  setMetalType('');
                  setPage(1);
                }}
              />
              {METAL_TYPES.map((m) => (
                <FilterChip
                  key={m}
                  label={m}
                  active={metalType === m}
                  onClick={() => {
                    setMetalType(m);
                    setPage(1);
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ============================================ */}
      {/* RESULTS */}
      {/* ============================================ */}
      {loading ? (
        <LoadingGrid />
      ) : kits.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <Layers
            size={48}
            className="mx-auto text-gold-400/40 mb-6"
            strokeWidth={1.5}
          />
          <h2 className="font-serif text-2xl text-obsidian-50 mb-3">
            No kits found
          </h2>
          <p className="text-obsidian-400 mb-6">
            {hasFilters
              ? 'Try adjusting your filters or search query.'
              : 'New kits are coming soon.'}
          </p>
          {hasFilters && (
            <button onClick={clearFilters} className="btn-glass">
              <X size={14} />
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Result count */}
          <div className="flex items-center justify-between mb-6">
            <p className="text-sm text-obsidian-400 tabular-nums">
              {meta.total || 0} kit{meta.total === 1 ? '' : 's'}
              {hasFilters && ' found'}
            </p>

            {meta.total > 0 && (
              <p className="text-xs text-obsidian-500">
                Showing {kits.length} of {meta.total}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
            {kits.map((kit) => (
              <KitCard key={kit.id} kit={kit} />
            ))}
          </div>

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-14">
              <button
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                disabled={page === 1}
                className="p-2.5 rounded-lg border border-white/10 hover:bg-white/5 text-obsidian-200 transition-colors disabled:opacity-30"
              >
                <ChevronLeft size={16} />
              </button>

              {/* Page numbers (compact) */}
              <div className="flex items-center gap-1">
                {getPageRange(page, meta.totalPages).map((p, i) =>
                  p === '...' ? (
                    <span
                      key={`ellipsis-${i}`}
                      className="px-2 text-obsidian-500"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => {
                        setPage(p);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`min-w-[36px] h-9 rounded-lg text-sm font-medium transition-all ${
                        p === page
                          ? 'bg-gold-400/15 text-gold-400 border border-gold-400/40'
                          : 'text-obsidian-300 hover:bg-white/5 border border-transparent'
                      }`}
                    >
                      {p}
                    </button>
                  ),
                )}
              </div>

              <button
                onClick={() => {
                  setPage((p) => Math.min(meta.totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                disabled={page === meta.totalPages}
                className="p-2.5 rounded-lg border border-white/10 hover:bg-white/5 text-obsidian-200 transition-colors disabled:opacity-30"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ============================================
// HELPERS
// ============================================

// Compact page range: 1 … 4 5 6 … 12
const getPageRange = (current, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const range = [];
  if (current <= 4) {
    range.push(1, 2, 3, 4, 5, '...', total);
  } else if (current >= total - 3) {
    range.push(1, '...', total - 4, total - 3, total - 2, total - 1, total);
  } else {
    range.push(1, '...', current - 1, current, current + 1, '...', total);
  }
  return range;
};

// Filter pill (active filter with X)
const FilterPill = ({ label, onRemove }) => (
  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-400/10 border border-gold-400/30 text-xs text-gold-400 font-medium">
    {label}
    <button
      onClick={onRemove}
      className="hover:text-gold-300 transition-colors"
      aria-label={`Remove ${label} filter`}
    >
      <X size={11} />
    </button>
  </span>
);

// Filter chip (selectable)
const FilterChip = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 text-xs uppercase tracking-[0.15em] font-semibold rounded-full border transition-all duration-300 ${
      active
        ? 'bg-gold-400/15 text-gold-400 border-gold-400/50 shadow-gold-glow'
        : 'bg-white/[0.02] text-obsidian-300 border-white/10 hover:border-gold-400/30 hover:text-gold-300'
    }`}
  >
    {label}
  </button>
);

// Loading skeleton grid
const LoadingGrid = () => (
  <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
    {Array.from({ length: 8 }).map((_, i) => (
      <div key={i} className="glass-panel overflow-hidden animate-pulse">
        <div className="aspect-[4/5] bg-obsidian-700/20" />
        <div className="p-5 space-y-3">
          <div className="h-3 w-1/3 bg-obsidian-700/30 rounded" />
          <div className="h-4 w-3/4 bg-obsidian-700/30 rounded" />
          <div className="h-3 w-1/2 bg-obsidian-700/20 rounded" />
          <div className="flex justify-between pt-2">
            <div className="h-5 w-20 bg-obsidian-700/30 rounded" />
            <div className="h-4 w-12 bg-obsidian-700/20 rounded" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export default KitsPage;