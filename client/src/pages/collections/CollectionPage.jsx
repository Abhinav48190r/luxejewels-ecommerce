import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { productService } from '../../services/productService';
import ProductCard from '../../components/product/ProductCard';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Breadcrumb from '../../components/common/Breadcrumb';
import { Package, ArrowLeft, Grid3x3, List, SlidersHorizontal } from 'lucide-react';

const CollectionPage = () => {
  const { slug } = useParams();
  const [products, setProducts] = useState([]);
  const [collection, setCollection] = useState(null);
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

      // Fetch products in this collection
      const response = await productService.getProducts({
        collection: slug,
        limit: 24,
        sort: sortBy,
      });

      if (response.success) {
        setProducts(response.data);

        // Try to fetch collection metadata
        try {
          const collectionResponse = await productService.getCollectionBySlug(slug);
          if (collectionResponse.success) {
            setCollection(collectionResponse.data);
          }
        } catch (collectionErr) {
          // Collection metadata is optional, don't fail the whole page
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

  // Reload when sort changes
  useEffect(() => {
    if (!loading) {
      loadCollection();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortBy]);

  // Format slug into readable title
  const displayName =
    collection?.name ||
    slug.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());

  // ============================================
  // LOADING STATE
  // ============================================
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader size="lg" text="Loading collection..." />
      </div>
    );
  }

  // ============================================
  // ERROR STATE
  // ============================================
  if (error) {
    return (
      <div className="container-lux py-8">
        <Breadcrumb
          items={[
            { label: 'Home', link: '/' },
            { label: 'Collections', link: '/collections' },
            { label: displayName },
          ]}
        />
        <ErrorState
          title="Failed to load collection"
          message={error}
          onRetry={loadCollection}
        />
      </div>
    );
  }

  // ============================================
  // MAIN RENDER
  // ============================================
  return (
    <div className="container-lux py-8">
      {/* Breadcrumb */}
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
        className="inline-flex items-center gap-1.5 text-sm text-gold-600 hover:text-gold-700 font-semibold mb-6 transition-colors"
      >
        <ArrowLeft size={16} />
        All Collections
      </Link>

      {/* Header */}
      <div className="bg-gradient-to-br from-charcoal-50 to-white rounded-2xl p-8 md:p-10 mb-8 border border-gray-100">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-serif font-bold text-charcoal-800 mb-2">
              {displayName}
            </h1>
            {collection?.description && (
              <p className="text-gray-600 max-w-2xl">
                {collection.description}
              </p>
            )}
            <p className="text-sm text-gray-500 mt-3">
              {products.length} product{products.length !== 1 ? 's' : ''} in this collection
            </p>
          </div>

          {/* Product count icon decoration */}
          <div className="hidden md:flex items-center justify-center w-24 h-24 bg-gold-50 rounded-2xl flex-shrink-0">
            <Package size={40} className="text-gold-500" />
          </div>
        </div>
      </div>

      {/* Toolbar — Sort */}
      {products.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <p className="text-sm text-gray-600">
            Showing <span className="font-semibold text-charcoal-800">{products.length}</span> products
          </p>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={16} className="text-gray-500" />
              <label className="text-sm text-gray-600 hidden sm:inline">
                Sort by:
              </label>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gold-500 focus:border-transparent transition-all"
            >
              <option value="newest">Newest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">Name: A to Z</option>
              <option value="name-desc">Name: Z to A</option>
              <option value="popularity">Most Popular</option>
              <option value="rating">Top Rated</option>
            </select>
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
              <Link
                to="/collections"
                className="inline-flex items-center gap-2 px-6 py-3 border border-gold-500 text-gold-600 rounded-lg hover:bg-gold-50 font-semibold transition-colors"
              >
                <ArrowLeft size={18} />
                Back to Collections
              </Link>
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-6 py-3 bg-gold-500 text-white rounded-lg hover:bg-gold-600 font-semibold transition-colors"
              >
                Browse All Products
              </Link>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Bottom Navigation */}
      {products.length > 0 && (
        <div className="mt-16 pt-8 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link
            to="/collections"
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-gray-200 text-charcoal-700 rounded-lg hover:bg-gray-50 font-semibold transition-colors"
          >
            <ArrowLeft size={16} />
            All Collections
          </Link>

          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gold-500 hover:bg-gold-600 text-white rounded-lg font-semibold transition-colors"
          >
            View All Products
          </Link>
        </div>
      )}
    </div>
  );
};

export default CollectionPage;