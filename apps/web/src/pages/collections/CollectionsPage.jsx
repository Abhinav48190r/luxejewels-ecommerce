import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { productService } from '../../services/productService';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Breadcrumb from '../../components/common/Breadcrumb';
import { FolderOpen, ArrowRight, Package, Sparkles } from 'lucide-react';
import OptimizedImage from '../../components/common/OptimizedImage';
import { useSeo } from '../../hooks/useSeo';

const CollectionsPage = () => {
  useSeo({ title: 'Collections', description: 'Handpicked collections of fine jewellery, priced live at today\'s metal rate.' });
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
        <Loader size="lg" text="Loading collections" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-lux py-8">
        <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'Collections' }]} />
        <ErrorState title="Failed to load collections" message={error} onRetry={loadCollections} />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      <div className="glow-orb w-[600px] h-[600px] bg-gold-500/10 -top-40 left-1/3" />

      <div className="container-lux py-8 lg:py-12 relative">
        <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'Collections' }]} />

        {/* Hero Header */}
        <div className="text-center mb-16 mt-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 glass-card !rounded-full !py-1.5 mb-6">
            <Sparkles size={12} className="text-gold-400" />
            <span className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-300">
              Curated for You
            </span>
          </div>
          <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl font-bold text-obsidian-50 leading-[1.05] mb-4">
            Our <span className="text-gradient-gold">Collections</span>
          </h1>
          <p className="text-obsidian-400 max-w-2xl mx-auto text-lg leading-relaxed">
            Handpicked selections of fine jewellery — from timeless classics to modern statements.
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
                className="group relative overflow-hidden rounded-2xl block glass-card !p-0"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* Image */}
                <div className="relative aspect-[4/3] overflow-hidden bg-obsidian-800">
                  {collection.image ? (
                    <OptimizedImage
                      src={collection.image}
                      alt={collection.name}
                      width={600}
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="w-full h-full object-cover group-hover:scale-110"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FolderOpen size={64} className="text-gold-400/30" />
                    </div>
                  )}

                  {/* Dark gradient */}
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950 via-obsidian-900/40 to-transparent" />

                  {/* Gold border glow on hover */}
                  <div className="absolute inset-0 border-2 border-transparent group-hover:border-gold-400/40 rounded-2xl transition-all duration-500 group-hover:shadow-gold-glow" />

                  {/* Product count badge */}
                  <div className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 glass-card !rounded-full !p-0 !py-1.5 !px-3">
                    <Package size={12} className="text-gold-400" />
                    <span className="text-xs font-semibold uppercase tracking-[0.15em] text-obsidian-100 tabular-nums">
                      {(collection._count?.products || 0) + (collection._count?.kits || 0)} items
                    </span>
                  </div>

                  {/* Content overlay */}
                  <div className="absolute bottom-0 left-0 right-0 p-6">
                    <h3 className="font-serif text-2xl md:text-3xl text-obsidian-50 mb-2">
                      {collection.name}
                    </h3>
                    {collection.description && (
                      <p className="text-sm text-obsidian-300 line-clamp-2 mb-4 leading-relaxed">
                        {collection.description}
                      </p>
                    )}
                    <div className="inline-flex items-center text-gold-400 text-xs uppercase tracking-[0.24em] font-semibold group-hover:text-gold-300 transition-colors">
                      Explore Collection
                      <ArrowRight
                        size={14}
                        className="ml-2 group-hover:translate-x-1 transition-transform"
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
          <div className="mt-20 text-center">
            <p className="text-obsidian-400 mb-6">
              Looking for something specific?
            </p>
            <Link to="/products" className="btn-liquid-gold inline-flex group">
              Shop All Products
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default CollectionsPage;