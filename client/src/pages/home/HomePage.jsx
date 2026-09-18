import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { productService } from '../../services/productService';
import ProductCard from '../../components/product/ProductCard';
import Loader from '../../components/common/Loader';
import {
  ArrowRight, Sparkles, Award, ShieldCheck, Truck,
  Gem, Star, ChevronRight
} from 'lucide-react';

const HomePage = () => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ============================================
  // DATA LOADING — parallel + cancellation-safe
  // ============================================
  const loadData = useCallback(async (isCancelled) => {
    try {
      setLoading(true);
      setError(null);

      // Fire all 4 requests in parallel
      const [featuredRes, newRes, bestRes, catRes] = await Promise.all([
        productService.getFeaturedProducts(),
        productService.getNewArrivals(),
        productService.getBestSellers(),
        productService.getCategories()
      ]);

      // Bail out if component unmounted mid-flight
      if (isCancelled?.()) return;

      if (featuredRes.success) setFeaturedProducts(featuredRes.data);
      if (newRes.success) setNewArrivals(newRes.data);
      if (bestRes.success) setBestSellers(bestRes.data);
      if (catRes.success) setCategories(catRes.data);
    } catch (err) {
      if (isCancelled?.()) return;
      setError('Failed to load content');
      console.error(err);
    } finally {
      if (!isCancelled?.()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const isCancelled = () => cancelled;

    loadData(isCancelled);

    return () => {
      cancelled = true;
    };
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  return (
    <div className="bg-ivory-100">
      {/* ============================================
          HERO — Full-bleed Editorial
      ============================================ */}
      <section className="relative">
        <div className="grid lg:grid-cols-2 min-h-[calc(100vh-140px)]">
          {/* Text Side */}
          <div className="flex items-center justify-center px-6 sm:px-12 lg:px-16 py-16 lg:py-0 order-2 lg:order-1">
            <div className="max-w-xl w-full animate-fade-up">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-px bg-gold-400" />
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500">
                  New Collection · Winter 2025
                </p>
              </div>

              <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-bold text-ink-900 leading-[1.05] mb-8">
                Timeless
                <br />
                <span className="italic font-normal">Elegance</span>
                <br />
                Refined
              </h1>

              <p className="text-lg text-taupe-500 leading-relaxed mb-10 max-w-md">
                Discover handcrafted jewelry designed to celebrate life's most
                precious moments. Each piece tells a story.
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/products" className="btn btn-primary group">
                  Explore Collection
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link to="/collections" className="btn btn-outline">
                  View Lookbook
                </Link>
              </div>

              {/* Trust strip */}
              <div className="mt-16 pt-8 border-t border-taupe-200 grid grid-cols-3 gap-4">
                <div>
                  <p className="font-serif text-2xl text-ink-900">30+</p>
                  <p className="text-xs uppercase tracking-[0.15em] text-taupe-500 mt-1">Years Crafting</p>
                </div>
                <div>
                  <p className="font-serif text-2xl text-ink-900">50k+</p>
                  <p className="text-xs uppercase tracking-[0.15em] text-taupe-500 mt-1">Happy Clients</p>
                </div>
                <div>
                  <p className="font-serif text-2xl text-ink-900">100%</p>
                  <p className="text-xs uppercase tracking-[0.15em] text-taupe-500 mt-1">Certified</p>
                </div>
              </div>
            </div>
          </div>

          {/* Image Side */}
          <div className="relative order-1 lg:order-2 min-h-[60vh] lg:min-h-full bg-ink-900 overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=1200&q=90"
              alt="Luxury Jewelry"
              fetchpriority="high"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-ink-900/30 via-transparent to-ink-900/50" />

            {/* Floating badge */}
            <div className="absolute bottom-10 right-10 bg-ivory-100/95 backdrop-blur p-6 max-w-xs shadow-lux-xl hidden lg:block animate-fade-up">
              <div className="flex items-center gap-1 mb-2">
                {[1, 2, 3, 4, 5].map(i => <Star key={i} size={14} className="fill-gold-400 text-gold-400" />)}
              </div>
              <p className="font-serif text-lg text-ink-900 leading-snug">
                "The most beautiful ring I've ever owned."
              </p>
              <p className="text-xs uppercase tracking-[0.2em] text-taupe-500 mt-3">
                — Sarah M., Verified Buyer
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================
          TRUST BAR
      ============================================ */}
      <section className="bg-ink-900 text-ivory-100">
        <div className="container-lux">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-ink-700">
            {[
              { icon: Award, title: 'Certified Authentic', desc: 'IGI & GIA certified' },
              { icon: Truck, title: 'Free Shipping', desc: 'Orders above ₹5,000' },
              { icon: ShieldCheck, title: 'Lifetime Warranty', desc: 'On all jewelry' },
              { icon: Gem, title: 'Ethically Sourced', desc: 'Conflict-free stones' }
            ].map(({ icon: Icon, title, desc }, i) => (
              <div key={i} className="flex items-center gap-4 px-6 py-6 md:py-8">
                <Icon size={26} className="text-gold-400 flex-shrink-0" strokeWidth={1.5} />
                <div>
                  <p className="text-sm font-medium text-ivory-100">{title}</p>
                  <p className="text-xs text-ivory-200/60 mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          SHOP BY CATEGORY
      ============================================ */}
      <section className="py-20 md:py-28">
        <div className="container-lux">
          <div className="text-center mb-14 animate-fade-up">
            <p className="section-eyebrow">Explore</p>
            <h2 className="section-title">Shop by Category</h2>
            <p className="section-subtitle mx-auto">
              From everyday essentials to timeless investments, find the perfect piece.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {categories.slice(0, 8).map((category, i) => (
              <Link
                key={category.id}
                to={`/products?category=${category.slug}`}
                className="group relative overflow-hidden aspect-[3/4] bg-ink-900"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                {category.image ? (
                  <img
                    src={category.image}
                    alt={category.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover opacity-80 group-hover:opacity-60 group-hover:scale-110 transition-all duration-700"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-ink-800 to-ink-900 flex items-center justify-center">
                    <Gem size={48} className="text-gold-400/40" />
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/20 to-transparent" />

                <div className="absolute inset-0 p-6 flex flex-col justify-end">
                  <h3 className="font-serif text-xl md:text-2xl text-ivory-100 mb-1">
                    {category.name}
                  </h3>
                  <div className="flex items-center gap-2 text-gold-400 text-xs font-medium uppercase tracking-[0.2em] translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500">
                    Shop Now <ArrowRight size={12} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          FEATURED — Editorial Split
      ============================================ */}
      <section className="bg-ivory-200 py-20 md:py-28">
        <div className="container-lux">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-14">
            <div>
              <p className="section-eyebrow">Signature</p>
              <h2 className="section-title">Featured Pieces</h2>
            </div>
            <Link
              to="/products?sort=featured"
              className="group inline-flex items-center gap-3 text-sm font-medium uppercase tracking-[0.2em] text-ink-900 hover:text-gold-500 transition-colors"
            >
              View All
              <span className="w-8 h-px bg-ink-900 group-hover:w-14 group-hover:bg-gold-500 transition-all duration-500" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          DIAMOND COLLECTION — Immersive Banner
      ============================================ */}
      <section className="relative py-28 md:py-40 overflow-hidden bg-ink-900">
        <img
          src="https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=1920&q=90"
          alt="Diamond Collection"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-900 via-ink-900/70 to-transparent" />

        <div className="container-lux relative">
          <div className="max-w-xl">
            <div className="flex items-center gap-3 mb-6">
              <Sparkles size={16} className="text-gold-400" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-400">
                The Diamond Edit
              </p>
            </div>

            <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl text-ivory-100 leading-[1.1] mb-6">
              Brilliance,
              <br />
              <span className="italic font-normal text-gold-300">perfected.</span>
            </h2>

            <p className="text-lg text-ivory-200/80 leading-relaxed mb-10 max-w-md">
              Each diamond is hand-selected for exceptional cut, color, and clarity.
              Certified by the world's leading gemological institutes.
            </p>

            <Link
              to="/collections/diamond-collection"
              className="btn bg-ivory-100 text-ink-900 hover:bg-gold-400 hover:text-ink-900 group"
            >
              Discover Diamonds
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      {/* ============================================
          NEW ARRIVALS
      ============================================ */}
      <section className="py-20 md:py-28">
        <div className="container-lux">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-14">
            <div>
              <p className="section-eyebrow">Just In</p>
              <h2 className="section-title">New Arrivals</h2>
            </div>
            <Link
              to="/products?sort=newest"
              className="group inline-flex items-center gap-3 text-sm font-medium uppercase tracking-[0.2em] text-ink-900 hover:text-gold-500 transition-colors"
            >
              View All
              <span className="w-8 h-px bg-ink-900 group-hover:w-14 group-hover:bg-gold-500 transition-all duration-500" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {newArrivals.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          BEST SELLERS — Carousel Feel
      ============================================ */}
      <section className="bg-ivory-200 py-20 md:py-28">
        <div className="container-lux">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-14">
            <div>
              <p className="section-eyebrow">Most Loved</p>
              <h2 className="section-title">Best Sellers</h2>
            </div>
            <Link
              to="/products?sort=popularity"
              className="group inline-flex items-center gap-3 text-sm font-medium uppercase tracking-[0.2em] text-ink-900 hover:text-gold-500 transition-colors"
            >
              View All
              <span className="w-8 h-px bg-ink-900 group-hover:w-14 group-hover:bg-gold-500 transition-all duration-500" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bestSellers.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          CRAFTSMANSHIP — Story Section
      ============================================ */}
      <section className="py-20 md:py-28">
        <div className="container-lux">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            {/* Image */}
            <div className="relative aspect-[4/5] bg-ink-900 overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=900&q=90"
                alt="Craftsmanship"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
              <div className="absolute -bottom-6 -right-6 bg-gold-500 text-ink-900 p-6 max-w-[200px] hidden md:block">
                <p className="font-serif text-4xl">30+</p>
                <p className="text-xs uppercase tracking-[0.2em] mt-1">Years of Craft</p>
              </div>
            </div>

            {/* Content */}
            <div>
              <p className="section-eyebrow">Our Story</p>
              <h2 className="section-title mb-6">
                Crafted by hand,
                <br />
                <span className="italic font-normal">made to last.</span>
              </h2>

              <p className="text-taupe-500 leading-relaxed mb-6">
                Every LuxeJewels piece begins with a sketch and ends in the hands of a
                master craftsman. We work with only the finest materials — 18K gold,
                platinum, and ethically sourced diamonds — to create jewelry that will
                be treasured for generations.
              </p>

              <div className="space-y-4 mt-8">
                {[
                  'Responsibly sourced diamonds and metals',
                  'Hand-finished in our New York atelier',
                  'Certified by IGI and GIA',
                  'Lifetime cleaning and repair service'
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-gold-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <ChevronRight size={14} className="text-gold-600" />
                    </div>
                    <p className="text-ink-700 text-sm leading-relaxed">{item}</p>
                  </div>
                ))}
              </div>

              <Link
                to="/about"
                className="group inline-flex items-center gap-3 mt-10 text-sm font-medium uppercase tracking-[0.2em] text-ink-900 hover:text-gold-500 transition-colors"
              >
                Read Our Story
                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================
          TESTIMONIALS
      ============================================ */}
      <section className="bg-ink-900 text-ivory-100 py-20 md:py-28">
        <div className="container-lux">
          <div className="text-center mb-14">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-400 mb-3">
              Kind Words
            </p>
            <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl text-ivory-100">
              From Our Clients
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                quote: 'The craftsmanship is unmatched. My engagement ring is the most beautiful thing I own.',
                name: 'Sarah M.',
                role: 'Verified Buyer'
              },
              {
                quote: 'Exceptional quality and service. The team went above and beyond to make my vision real.',
                name: 'Priya K.',
                role: 'Custom Commission'
              },
              {
                quote: 'Every piece feels like an heirloom. I\'ve bought three pieces and each one is flawless.',
                name: 'Emma L.',
                role: 'Repeat Client'
              }
            ].map((t, i) => (
              <div key={i} className="bg-ink-800 p-8 border border-ink-700">
                <div className="flex gap-1 mb-6">
                  {[1, 2, 3, 4, 5].map(n => (
                    <Star key={n} size={14} className="fill-gold-400 text-gold-400" />
                  ))}
                </div>
                <p className="font-serif text-xl text-ivory-100 leading-snug mb-8">
                  "{t.quote}"
                </p>
                <div className="pt-6 border-t border-ink-700">
                  <p className="font-medium text-sm text-ivory-100">{t.name}</p>
                  <p className="text-xs uppercase tracking-[0.2em] text-ivory-200/50 mt-1">
                    {t.role}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          FINAL CTA
      ============================================ */}
      <section className="py-20 md:py-28">
        <div className="container-lux text-center">
          <div className="max-w-2xl mx-auto">
            <Gem size={40} className="text-gold-500 mx-auto mb-6" strokeWidth={1.5} />
            <h2 className="section-title mb-6">
              Find Your <span className="italic font-normal">Forever Piece</span>
            </h2>
            <p className="section-subtitle mx-auto mb-10">
              Browse our full collection of handcrafted fine jewelry — each piece
              designed to be worn today and treasured always.
            </p>
            <Link to="/products" className="btn btn-gold group">
              Shop All Jewelry
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;