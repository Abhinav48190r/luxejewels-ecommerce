import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { productService } from '../../services/productService';
import ProductCard from '../../components/product/ProductCard';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import Breadcrumb from '../../components/common/Breadcrumb';
import { SlidersHorizontal, X, ChevronDown } from 'lucide-react';

const ProductsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [meta, setMeta] = useState({});

  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedSort, setSelectedSort] = useState(searchParams.get('sort') || 'newest');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [selectedMetal, setSelectedMetal] = useState('');
  const [selectedGender, setSelectedGender] = useState('');

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadProducts();
  }, [selectedCategory, selectedSort, priceRange.min, priceRange.max, selectedMetal, selectedGender]);

  const loadCategories = async () => {
    try {
      const response = await productService.getCategories();
      if (response.success) setCategories(response.data);
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  };

  const loadProducts = async () => {
    try {
      setLoading(true);
      const response = await productService.getProducts({
        category: selectedCategory || undefined,
        sort: selectedSort,
        minPrice: priceRange.min || undefined,
        maxPrice: priceRange.max || undefined,
        metalType: selectedMetal || undefined,
        gender: selectedGender || undefined,
        page: 1,
        limit: 24
      });
      if (response.success) {
        setProducts(response.data);
        setMeta(response.meta);
      }
    } catch (err) {
      console.error('Error loading products:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryChange = (slug) => {
    setSelectedCategory(slug);
    setSearchParams(slug ? { category: slug } : {});
  };

  const clearFilters = () => {
    setSelectedCategory('');
    setSelectedSort('newest');
    setPriceRange({ min: '', max: '' });
    setSelectedMetal('');
    setSelectedGender('');
    setSearchParams({});
  };

  const activeFilterCount = [
    selectedCategory,
    priceRange.min,
    priceRange.max,
    selectedMetal,
    selectedGender
  ].filter(Boolean).length;

  return (
    <div className="bg-ivory-100 min-h-screen">
      {/* Page Header */}
      <div className="bg-ivory-200 py-12 md:py-16 border-b border-taupe-200">
        <div className="container-lux">
          <Breadcrumb
            items={[
              { label: 'Home', link: '/' },
              { label: 'All Jewelry' }
            ]}
          />
          <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold text-ink-900 mt-4">
            All Jewelry
          </h1>
          <p className="text-taupe-500 mt-3 max-w-xl">
            Explore our complete collection of handcrafted fine jewelry.
            {meta.total > 0 && ` ${meta.total} piece${meta.total !== 1 ? 's' : ''} available.`}
          </p>
        </div>
      </div>

      <div className="container-lux py-12">
        <div className="flex flex-col lg:flex-row gap-10">
          {/* ============================================
              FILTERS SIDEBAR
          ============================================ */}
          <aside className={`lg:w-64 lg:block ${showFilters ? 'block' : 'hidden'}`}>
            <div className="lg:sticky lg:top-28">
              <div className="flex items-center justify-between mb-6 lg:mb-8">
                <h2 className="font-serif text-xl font-bold text-ink-900">
                  Refine
                </h2>
                {activeFilterCount > 0 && (
                  <button
                    onClick={clearFilters}
                    className="text-xs uppercase tracking-[0.15em] text-gold-600 hover:text-gold-700 font-medium"
                  >
                    Clear ({activeFilterCount})
                  </button>
                )}
              </div>

              {/* Category */}
              <FilterGroup title="Category">
                <FilterRadio
                  label="All"
                  checked={selectedCategory === ''}
                  onChange={() => handleCategoryChange('')}
                />
                {categories.map((cat) => (
                  <FilterRadio
                    key={cat.id}
                    label={cat.name}
                    checked={selectedCategory === cat.slug}
                    onChange={() => handleCategoryChange(cat.slug)}
                  />
                ))}
              </FilterGroup>

              {/* Price */}
              <FilterGroup title="Price Range">
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    placeholder="Min"
                    value={priceRange.min}
                    onChange={(e) => setPriceRange({ ...priceRange, min: e.target.value })}
                    className="w-full bg-transparent border-b border-taupe-300 py-2 text-sm
                               placeholder-taupe-400 focus:outline-none focus:border-gold-500"
                  />
                  <span className="text-taupe-400">—</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={priceRange.max}
                    onChange={(e) => setPriceRange({ ...priceRange, max: e.target.value })}
                    className="w-full bg-transparent border-b border-taupe-300 py-2 text-sm
                               placeholder-taupe-400 focus:outline-none focus:border-gold-500"
                  />
                </div>
              </FilterGroup>

              {/* Metal */}
              <FilterGroup title="Metal">
                <select
                  value={selectedMetal}
                  onChange={(e) => setSelectedMetal(e.target.value)}
                  className="w-full bg-transparent border-b border-taupe-300 py-2 text-sm
                             focus:outline-none focus:border-gold-500 appearance-none cursor-pointer"
                >
                  <option value="">All Metals</option>
                  <option value="Gold">Gold</option>
                  <option value="Silver">Silver</option>
                  <option value="Platinum">Platinum</option>
                  <option value="Rose Gold">Rose Gold</option>
                </select>
              </FilterGroup>

              {/* Gender */}
              <FilterGroup title="For">
                <FilterRadio
                  label="All"
                  checked={selectedGender === ''}
                  onChange={() => setSelectedGender('')}
                />
                <FilterRadio
                  label="Women"
                  checked={selectedGender === 'women'}
                  onChange={() => setSelectedGender('women')}
                />
                <FilterRadio
                  label="Men"
                  checked={selectedGender === 'men'}
                  onChange={() => setSelectedGender('men')}
                />
                <FilterRadio
                  label="Unisex"
                  checked={selectedGender === 'unisex'}
                  onChange={() => setSelectedGender('unisex')}
                />
              </FilterGroup>
            </div>
          </aside>

          {/* ============================================
              PRODUCTS GRID
          ============================================ */}
          <div className="flex-1">
            {/* Toolbar */}
            <div className="flex items-center justify-between mb-8 pb-6 border-b border-taupe-200">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="lg:hidden flex items-center gap-2 text-sm font-medium uppercase tracking-[0.15em] text-ink-900"
              >
                <SlidersHorizontal size={16} />
                Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
              </button>

              <p className="hidden lg:block text-sm text-taupe-500">
                <span className="text-ink-900 font-medium">{products.length}</span>
                {meta.total > products.length && ` of ${meta.total}`} items
              </p>

              <div className="relative">
                <select
                  value={selectedSort}
                  onChange={(e) => setSelectedSort(e.target.value)}
                  className="appearance-none bg-transparent border-b border-taupe-300
                             pr-8 py-2 text-sm uppercase tracking-[0.12em] font-medium
                             focus:outline-none focus:border-gold-500 cursor-pointer"
                >
                  <option value="newest">Newest</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="popularity">Popularity</option>
                  <option value="rating">Top Rated</option>
                </select>
                <ChevronDown size={14} className="absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none text-taupe-500" />
              </div>
            </div>

            {/* Grid */}
            {loading ? (
              <div className="flex justify-center items-center py-20">
                <Loader size="lg" />
              </div>
            ) : products.length === 0 ? (
              <EmptyState
                title="No pieces found"
                description="Try adjusting your filters, or explore our full collection."
                action={
                  <button
                    onClick={clearFilters}
                    className="btn btn-primary"
                  >
                    Clear Filters
                  </button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile filter drawer overlay */}
      {showFilters && (
        <div
          className="lg:hidden fixed inset-0 bg-ink-900/40 z-30"
          onClick={() => setShowFilters(false)}
        />
      )}
    </div>
  );
};

// ============================================
// SMALL HELPER COMPONENTS
// ============================================
const FilterGroup = ({ title, children }) => (
  <div className="mb-8">
    <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-taupe-500 mb-4">
      {title}
    </h3>
    <div className="space-y-3">{children}</div>
  </div>
);

const FilterRadio = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-3 cursor-pointer group">
    <span className={`w-4 h-4 border flex items-center justify-center transition-colors ${
      checked ? 'border-gold-500 bg-gold-500' : 'border-taupe-300 group-hover:border-gold-400'
    }`}>
      {checked && <span className="w-1.5 h-1.5 bg-white" />}
    </span>
    <input
      type="radio"
      checked={checked}
      onChange={onChange}
      className="hidden"
    />
    <span className={`text-sm transition-colors ${
      checked ? 'text-ink-900 font-medium' : 'text-taupe-600 group-hover:text-ink-700'
    }`}>
      {label}
    </span>
  </label>
);

export default ProductsPage;