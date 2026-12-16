import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { productService } from '../../services/productService';
import ProductCard from '../../components/product/ProductCard';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Breadcrumb from '../../components/common/Breadcrumb';
import { Package, ArrowLeft, ArrowRight, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { useSeo } from '../../hooks/useSeo';

const CollectionPage = () => {
  const { slug } = useParams();
  const [products, setProducts] = useState([]);
  const [collection, setCollection] = useState(null);
  useSeo({ title: collection?.name || 'Collection', description: collection?.description, image: collection?.image || collection?.coverImage });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    loadCollection();
  }, [slug]);

  const loadCollection = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await productService.getProducts({
        collection: slug,
        limit: 24,
        sort: sortBy,
      });

      if (response.success) {
        setProducts(response.data);

        try {
          const collectionResponse = await productService.getCollectionBySlug(slug);
          if (collectionResponse.success) {
            setCollection(collectionResponse.data);
          }
        } catch (collectionErr) {
          console.warn('Could not load collection metadata:', collectionErr);
        }
      } else {
        setError(response.message || 'Failed to load collection');
      }
    } catch (err) {
      console.error('Error loading collection:', err);
      setError('Failed to load collection. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!loading) {
      loadCollection();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortBy]);

  const displayName =
    collection?.name ||
    slug.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader size="lg" text="Loading collection" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen relative">
        <div className="glow-orb w-[500px] h-[500px] bg-gold-500/8 -top-40 -left-40" />
        <div className="container-lux py-8 lg:py-12 relative">
          <Breadcrumb
            items={[
              { label: 'Home', link: '/' },
              { label: 'Collections', link: '/collections' },
              { label: displayName },
            ]}
          />
          <ErrorState title="Failed to load collection" message={error} onRetry={loadCollection} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      <div className="glow-orb w-[500px] h-[500px] bg-gold-500/8 -top-40 -right-40" />

      <div className="container-lux py-8 lg:py-12 relative">
        <Breadcrumb
          items={[
            { label: 'Home', link: '/' },
            { label: 'Collections', link: '/collections' },
            { label: displayName },
          ]}
        />

        {/* Back link */}
        <Link
          to="/collections"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-obsidian-300 hover:text-gold-300 font-semibold mb-8 transition-colors group"
        >
          <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
          All Collections
        </Link>

        {/* Header — Glass Panel */}
        <div className="glass-panel p-8 md:p-10 mb-10 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px hidden" />
          <div className="absolute inset-0 glow-orb w-[400px] h-[400px] bg-gold-500/10 -top-40 -right-40" />

          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="min-w-0">
              <p className="eyebrow mb-3">Collection</p>
              <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold text-obsidian-50 leading-[1.05] mb-3">
                {displayName}
              </h1>
              {collection?.description && (
                <p className="text-obsidian-300 max-w-2xl leading-relaxed">
                  {collection.description}
                </p>
              )}
              <p className="text-sm text-obsidian-400 mt-4 tabular-nums">
                {products.length} {products.length === 1 ? 'piece' : 'pieces'} in this collection
              </p>
            </div>

            <div className="hidden md:flex items-center justify-center w-24 h-24 rounded-2xl bg-gold-500/10 border border-gold-400/30 flex-shrink-0 shadow-gold-glow">
              <Package size={40} className="text-gold-400" strokeWidth={1.5} />
            </div>
          </div>
        </div>

        {/* Toolbar — Sort */}
        {products.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8 pb-6 border-b border-white/5">
            <p className="text-sm text-obsidian-400">
              Showing{' '}
              <span className="font-semibold text-obsidian-100 tabular-nums">
                {products.length}
              </span>{' '}
              {products.length === 1 ? 'piece' : 'pieces'}
            </p>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={14} className="text-gold-400" />
                <label className="text-xs uppercase tracking-[0.24em] text-gold-400/80 font-semibold hidden sm:inline">
                  Sort by
                </label>
              </div>
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="appearance-none input-glass !w-auto !py-2.5 !pl-4 !pr-10 cursor-pointer text-sm"
                >
                  <option value="newest" className="bg-obsidian-800">Newest First</option>
                  <option value="price-asc" className="bg-obsidian-800">Price: Low to High</option>
                  <option value="price-desc" className="bg-obsidian-800">Price: High to Low</option>
                  <option value="name-asc" className="bg-obsidian-800">Name: A to Z</option>
                  <option value="name-desc" className="bg-obsidian-800">Name: Z to A</option>
                  <option value="popularity" className="bg-obsidian-800">Most Popular</option>
                  <option value="rating" className="bg-obsidian-800">Top Rated</option>
                </select>
                <ChevronDown
                  size={14}
                  className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gold-400"
                />
              </div>
            </div>
          </div>
        )}

        {/* Products Grid */}
        {products.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No products in this collection"
            description="This collection is empty for now. Explore other collections or browse all products."
            action={
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link to="/collections" className="btn-glass inline-flex">
                  <ArrowLeft size={16} />
                  Back to Collections
                </Link>
                <Link to="/products" className="btn-liquid-gold inline-flex">
                  Browse All Products
                </Link>
              </div>
            }
          />
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Bottom Navigation */}
        {products.length > 0 && (
          <div className="mt-20 pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <Link to="/collections" className="btn-glass">
              <ArrowLeft size={16} />
              All Collections
            </Link>

            <Link to="/products" className="btn-liquid-gold group">
              View All Products
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default CollectionPage;