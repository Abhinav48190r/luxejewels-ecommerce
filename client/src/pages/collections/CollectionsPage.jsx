import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { productService } from '../../services/productService';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Breadcrumb from '../../components/common/Breadcrumb';
import { FolderOpen, ArrowRight, Package, Sparkles } from 'lucide-react';

const CollectionsPage = () => {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollections = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await productService.getCollections();

      if (response.success) {
        // Only show active collections
        const active = response.data.filter((c) => c.isActive !== false);
        setCollections(active);
      } else {
        setError(response.message || 'Failed to load collections');
      }
    } catch (err) {
      console.error('Error loading collections:', err);
      setError('Failed to load collections. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader size="lg" text="Loading collections..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-lux py-8">
        <Breadcrumb
          items={[{ label: 'Home', link: '/' }, { label: 'Collections' }]}
        />
        <ErrorState
          title="Failed to load collections"
          message={error}
          onRetry={loadCollections}
        />
      </div>
    );
  }

  return (
    <div className="container-lux py-8">
      <Breadcrumb
        items={[{ label: 'Home', link: '/' }, { label: 'Collections' }]}
      />

      {/* Hero Header */}
      <div className="text-center mb-14">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-gold-50 text-gold-600 rounded-full text-xs font-semibold uppercase tracking-wider mb-4">
          <Sparkles size={12} />
          Curated for You
        </div>
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold text-charcoal-800 mb-4">
          Our Collections
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto text-lg">
          Handpicked selections of fine jewelry — from timeless classics to modern statements.
        </p>
      </div>

      {collections.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No collections yet"
          description="Collections will appear here once they're added."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {collections.map((collection, index) => (
            <Link
              key={collection.id}
              to={`/collections/${collection.slug}`}
              className="group relative overflow-hidden rounded-2xl shadow-md hover:shadow-2xl transition-all duration-500 block bg-white"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {/* Image */}
              <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-charcoal-800 to-charcoal-900">
                {collection.image ? (
                  <img
                    src={collection.image}
                    alt={collection.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    loading="lazy"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <FolderOpen size={64} className="text-gold-500/60" />
                  </div>
                )}

                {/* Dark gradient for text readability */}
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal-900/90 via-charcoal-900/40 to-transparent" />

                {/* Product count badge */}
                <div className="absolute top-4 right-4 flex items-center gap-1 px-3 py-1.5 bg-white/95 backdrop-blur-sm rounded-full text-xs font-semibold text-charcoal-800 shadow-md">
                  <Package size={12} />
                  {collection._count?.products || 0} items
                </div>

                {/* Content overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                  <h3 className="text-2xl font-serif font-bold mb-1.5">
                    {collection.name}
                  </h3>
                  {collection.description && (
                    <p className="text-sm text-gray-300 line-clamp-2 mb-3">
                      {collection.description}
                    </p>
                  )}
                  <div className="inline-flex items-center text-gold-400 font-semibold text-sm group-hover:text-gold-300 transition-colors">
                    Explore Collection
                    <ArrowRight
                      size={16}
                      className="ml-1 group-hover:translate-x-1 transition-transform"
                    />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Bottom CTA */}
      {collections.length > 0 && (
        <div className="mt-16 text-center">
          <p className="text-gray-500 mb-4">
            Looking for something specific?
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-8 py-4 bg-gold-500 hover:bg-gold-600 text-white rounded-lg font-semibold transition-all duration-300 shadow-md hover:shadow-lux"
          >
            Shop All Products
            <ArrowRight size={18} />
          </Link>
        </div>
      )}
    </div>
  );
};

export default CollectionsPage;