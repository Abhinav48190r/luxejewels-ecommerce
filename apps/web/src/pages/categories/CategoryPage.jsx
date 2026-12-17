import { useState, useEffect } from 'react';
import { useSeo } from '../../hooks/useSeo';
import { useParams } from 'react-router-dom';
import { productService } from '../../services/productService';
import ProductCard from '../../components/product/ProductCard';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Breadcrumb from '../../components/common/Breadcrumb';
import { Package } from 'lucide-react';

const CategoryPage = () => {
  const { slug } = useParams();
  useSeo({ title: String(slug || '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || 'Category' });
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadCategory();
  }, [slug]);

  const loadCategory = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await productService.getProducts({ category: slug, limit: 24 });

      if (response.success) {
        setProducts(response.data);
      }
    } catch (err) {
      setError('Failed to load category. Please try again.');
      console.error('Error loading category:', err);
    } finally {
      setLoading(false);
    }
  };

  const displayName = slug
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (l) => l.toUpperCase());

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader size="lg" text="Loading category" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-lux py-8">
        <ErrorState title="Failed to load category" message={error} onRetry={loadCategory} />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      <div className="glow-orb w-[500px] h-[500px] bg-gold-500/8 -top-40 -left-40" />

      <div className="container-lux py-8 lg:py-12 relative">
        <Breadcrumb
          items={[
            { label: 'Home', link: '/' },
            { label: 'Categories', link: '/products' },
            { label: displayName },
          ]}
        />

        {/* Header */}
        <div className="text-center mb-14 mt-8">
          <p className="eyebrow mb-3">Browse by Category</p>
          <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl font-bold text-obsidian-50 leading-[1.05] mb-4">
            {displayName}
          </h1>
          <p className="text-obsidian-400 tabular-nums">
            {products.length} {products.length === 1 ? 'piece' : 'pieces'} found
          </p>
        </div>

        {products.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No products found"
            description="This category doesn't have any products yet. Explore our full collection."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CategoryPage;