// One collection: its live pieces (paged) and its live sets. An archived or empty collection is a 404.
import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Package, ArrowLeft, ArrowRight, SlidersHorizontal, ChevronDown, Loader2 } from 'lucide-react';
import { productService } from '../../services/productService';
import { kitService } from '../../services/kitService';
import ProductCard, { type CardProduct } from '../../components/product/ProductCard';
import KitCard from '../../components/kit/KitCard';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import Breadcrumb from '../../components/common/Breadcrumb';
import NotFoundPage from '../NotFoundPage';
import { useSeo } from '../../hooks/useSeo';
import { errorMessage } from '../../lib/api';

const PAGE_SIZE = 24;
// a collection holds a handful of sets; all of them are shown
const SET_LIMIT = 48;
// popularity and top rated apply to pieces; sets fall back to newest for those
const SORTS: [string, string][] = [
  ['newest', 'Newest first'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
  ['name-asc', 'Name: A to Z'],
  ['name-desc', 'Name: Z to A'],
  ['popularity', 'Most popular'],
  ['rating', 'Top rated'],
];
const KIT_SORTS = new Set(['price-asc', 'price-desc', 'name-asc', 'name-desc']);

interface Collection {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  _count?: { products: number; kits: number };
}
interface ListMeta { total?: number; nextCursor?: string | null }

const CollectionPage = () => {
  const { slug = '' } = useParams();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [products, setProducts] = useState<CardProduct[]>([]);
  const [productMeta, setProductMeta] = useState<ListMeta>({});
  const [kits, setKits] = useState<{ id: string }[]>([]);
  const [kitTotal, setKitTotal] = useState(0);
  const [sortBy, setSortBy] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useSeo({
    title: collection?.name || 'Collection',
    description: collection?.description || undefined,
    image: collection?.image || undefined,
    breadcrumbs: collection ? [{ name: 'Collections', path: '/collections' }, { name: collection.name }] : null,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setMissing(false);
    try {
      const meta = await productService.getCollectionBySlug(slug);
      setCollection(meta.data);
      const [p, k] = await Promise.all([
        productService.getProducts({ collection: slug, limit: PAGE_SIZE, sort: sortBy }),
        kitService.getAllKits({ collection: slug, limit: SET_LIMIT, ...(KIT_SORTS.has(sortBy) ? { sort: sortBy } : {}) }),
      ]);
      setProducts(p.success ? p.data : []);
      setProductMeta(p.meta || {});
      setKits(k.success ? k.data : []);
      setKitTotal(k.meta?.total ?? (k.data?.length || 0));
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) setMissing(true);
      else setError(errorMessage(err, 'Failed to load collection. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, [slug, sortBy]);
  useEffect(() => { load(); }, [load]);

  const loadMore = async () => {
    if (!productMeta.nextCursor) return;
    setLoadingMore(true);
    try {
      const p = await productService.getProducts({ collection: slug, limit: PAGE_SIZE, sort: sortBy, cursor: productMeta.nextCursor });
      if (p.success) {
        setProducts((list) => [...list, ...p.data.filter((x: CardProduct) => !list.some((y) => y.id === x.id))]);
        setProductMeta(p.meta || {});
      }
    } catch (err) {
      setError(errorMessage(err, 'Could not load more pieces'));
    } finally {
      setLoadingMore(false);
    }
  };

  if (missing) return <NotFoundPage />;

  const displayName = collection?.name || slug.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  const crumbs = [{ label: 'Home', link: '/' }, { label: 'Collections', link: '/collections' }, { label: displayName }];

  if (loading && !collection) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader size="lg" text="Loading collection" />
      </div>
    );
  }

  if (error && !collection) {
    return (
      <div className="min-h-screen relative">
        <div className="container-lux py-8 lg:py-12 relative">
          <Breadcrumb items={crumbs} />
          <ErrorState title="Failed to load collection" message={error} onRetry={load} />
        </div>
      </div>
    );
  }

  const productTotal = productMeta.total ?? products.length;
  const summary = [
    productTotal > 0 && `${productTotal} ${productTotal === 1 ? 'piece' : 'pieces'}`,
    kitTotal > 0 && `${kitTotal} ${kitTotal === 1 ? 'set' : 'sets'}`,
  ].filter(Boolean).join(' and ');

  return (
    <div className="min-h-screen relative">
      <div className="glow-orb w-[500px] h-[500px] bg-gold-500/8 -top-40 -right-40" />

      <div className="container-lux py-8 lg:py-12 relative">
        <Breadcrumb items={crumbs} />

        <Link
          to="/collections"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-obsidian-300 hover:text-gold-300 font-semibold mb-8 transition-colors group"
        >
          <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
          All Collections
        </Link>

        <div className="glass-panel p-8 md:p-10 mb-10 relative overflow-hidden">
          <div className="absolute inset-0 glow-orb w-[400px] h-[400px] bg-gold-500/10 -top-40 -right-40" />
          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="min-w-0">
              <p className="eyebrow mb-3">Collection</p>
              <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold text-obsidian-50 leading-[1.05] mb-3">{displayName}</h1>
              {collection?.description && <p className="text-obsidian-300 max-w-2xl leading-relaxed">{collection.description}</p>}
              {summary && <p className="text-sm text-obsidian-400 mt-4 tabular-nums" data-testid="collection-summary">{summary} in this collection</p>}
            </div>
            <div className="hidden md:flex items-center justify-center w-24 h-24 rounded-2xl bg-gold-500/10 border border-gold-400/30 flex-shrink-0 shadow-gold-glow">
              <Package size={40} className="text-gold-400" strokeWidth={1.5} />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8 pb-6 border-b border-white/5">
          <p className="text-sm text-obsidian-400" aria-live="polite">
            {products.length > 0 && (
              <>Showing <span className="font-semibold text-obsidian-100 tabular-nums">{products.length}</span> of <span className="tabular-nums">{productTotal}</span> {productTotal === 1 ? 'piece' : 'pieces'}</>
            )}
          </p>
          <div className="flex items-center gap-3">
            <SlidersHorizontal size={14} className="text-gold-400" aria-hidden="true" />
            <label htmlFor="collection-sort" className="text-xs uppercase tracking-[0.24em] text-gold-400/80 font-semibold hidden sm:inline">Sort by</label>
            <div className="relative">
              <select id="collection-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="appearance-none input-glass !w-auto !py-2.5 !pl-4 !pr-10 cursor-pointer text-sm">
                {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gold-400" />
            </div>
          </div>
        </div>

        {products.length > 0 && (
          <>
            <div className={`grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6 ${loading ? 'opacity-60' : ''}`} data-testid="collection-products">
              {products.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
            {productMeta.nextCursor && (
              <div className="flex justify-center mt-10">
                <button type="button" onClick={loadMore} disabled={loadingMore} className="btn-glass" data-testid="collection-more">
                  {loadingMore && <Loader2 size={16} className="animate-spin" />}
                  Show more pieces ({productTotal - products.length} left)
                </button>
              </div>
            )}
          </>
        )}

        {kits.length > 0 && (
          <section className={products.length > 0 ? 'mt-16' : ''} aria-labelledby="collection-sets" data-testid="collection-sets">
            <h2 id="collection-sets" className="font-serif text-2xl md:text-3xl font-bold text-obsidian-50 mb-6">Sets in this collection</h2>
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
              {kits.map((kit) => <KitCard key={kit.id} kit={kit} />)}
            </div>
          </section>
        )}

        <div className="mt-20 pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link to="/collections" className="btn-glass"><ArrowLeft size={16} /> All Collections</Link>
          <Link to="/products" className="btn-liquid-gold group">
            View All Products
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CollectionPage;
