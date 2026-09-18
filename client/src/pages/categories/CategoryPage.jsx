import { useState, useEffect } from 'react';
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

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader size="lg" text="Loading category..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-lux py-8">
        <ErrorState 
          title="Failed to load category"
          message={error}
          onRetry={loadCategory}
        />
      </div>
    );
  }

  return (
    <div className="container-lux py-8">
      <Breadcrumb 
        items={[
          { label: 'Home', link: '/' },
          { label: 'Categories', link: '/products' },
          { label: slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) }
        ]}
      />

      <div className="text-center mb-12">
        <h1 className="text-4xl font-serif font-bold text-charcoal-800 mb-4">
          {slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
        </h1>
        <p className="text-gray-600">{products.length} products found</p>
      </div>

      {products.length === 0 ? (
        <EmptyState 
          icon={Package}
          title="No products found"
          description="This category doesn't have any products yet."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

export default CategoryPage;