import { useState, useEffect, useCallback } from 'react';
import RecentlyViewed from '../../components/product/RecentlyViewed';
import { Link } from 'react-router-dom';
import { productService } from '../../services/productService';
import { bannerService } from '../../services/bannerService';
import { kitService } from '../../services/kitService';
import ProductCard, { type CardProduct } from '../../components/product/ProductCard';
import OptimizedImage from '../../components/common/OptimizedImage';
import HeroCarousel, { type HeroBanner } from '../../components/home/HeroCarousel';
import KitCarousel from '../../components/home/KitCarousel';
import { useSeo } from '../../hooks/useSeo';
import { useStoreSettings } from '../../hooks/useStoreSettings';
import { inr } from '../../utils/format';
import {
  ArrowRight, Sparkles, Award, ShieldCheck, Truck,
  Gem, Star, ChevronRight, Layers,
} from 'lucide-react';

// the API's list items; the cards read the rest of each row themselves
interface Item { id: string; [key: string]: unknown }
interface Category { id: string; name: string; slug: string; image?: string | null; isActive?: boolean; _count?: { products?: number } }
interface Collection { id: string; name: string; slug: string; description?: string | null; image?: string | null; isActive?: boolean; _count?: { products?: number } }
interface Banner extends HeroBanner { position?: string; isActive?: boolean; sortOrder?: number }
interface ListResponse<T> { success?: boolean; data?: T }

const ok = <T,>(r: ListResponse<T> | null | undefined): r is ListResponse<T> & { data: T } => !!r?.success && Array.isArray(r.data);
const hasProducts = (x: { isActive?: boolean; _count?: { products?: number } }) => x.isActive !== false && (x._count?.products ?? 0) > 0;


const HomePage = () => {
  useSeo({
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'JewelryStore', name: 'LuxeJewels', url: window.location.origin, logo: `${window.location.origin}/icon-512.png`, priceRange: '₹₹–₹₹₹₹', currenciesAccepted: 'INR' },
        { '@type': 'WebSite', name: 'LuxeJewels', url: window.location.origin, potentialAction: { '@type': 'SearchAction', target: `${window.location.origin}/products?search={search_term_string}`, 'query-input': 'required name=search_term_string' } },
      ],
    },
  });
  const { shipping } = useStoreSettings();
  const [featuredProducts, setFeaturedProducts] = useState<CardProduct[]>([]);
  const [newArrivals, setNewArrivals] = useState<CardProduct[]>([]);
  const [bestSellers, setBestSellers] = useState<CardProduct[]>([]);
  const [featuredKits, setFeaturedKits] = useState<Item[]>([]);
  const [newArrivalKits, setNewArrivalKits] = useState<Item[]>([]);
  const [allKits, setAllKits] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [heroBanners, setHeroBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (isCancelled?: () => boolean) => {
    try {
      setLoading(true);
      setError(null);

      const [
        featuredRes,
        newRes,
        bestRes,
        catRes,
        bannerRes,
        featuredKitsRes,
        newArrivalKitsRes,
        allKitsRes,
        collectionsRes,
      ] = await Promise.all([
        productService.getFeaturedProducts(),
        productService.getNewArrivals(),
        productService.getBestSellers(),
        productService.getCategories(),
        bannerService
          .getBannersByPosition('HERO')
          .catch(() => ({ success: false })),
        kitService.getFeaturedKits(6).catch(() => ({ success: false })),
        kitService.getNewArrivalKits(6).catch(() => ({ success: false })),
        kitService
          .getAllKits({ limit: 8, sort: 'newest' })
          .catch(() => ({ success: false })),
        productService.getCollections().catch(() => ({ success: false })),
      ]);

      if (isCancelled?.()) return;

      if (ok<CardProduct[]>(featuredRes)) setFeaturedProducts(featuredRes.data);
      if (ok<CardProduct[]>(newRes)) setNewArrivals(newRes.data);
      if (ok<CardProduct[]>(bestRes)) setBestSellers(bestRes.data);
      // categories and collections with nothing in them are left out
      if (ok<Category[]>(catRes)) setCategories(catRes.data.filter(hasProducts));
      if (ok<Collection[]>(collectionsRes)) setCollections(collectionsRes.data.filter(hasProducts));
      if (ok<Item[]>(featuredKitsRes)) setFeaturedKits(featuredKitsRes.data);
      if (ok<Item[]>(newArrivalKitsRes)) setNewArrivalKits(newArrivalKitsRes.data);
      if (ok<Item[]>(allKitsRes)) setAllKits(allKitsRes.data);
      if (ok<Banner[]>(bannerRes)) {
        setHeroBanners(
          bannerRes.data
            .filter((b) => b.isActive !== false && b.position === 'HERO' && b.image)
            .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)),
        );
      }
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


  // Combined kits array — prefer featured, fallback to newest
  const kitsToShow =
    featuredKits.length > 0 ? featuredKits : allKits.slice(0, 6);
  const newKitsToShow =
    newArrivalKits.length > 0 ? newArrivalKits : allKits.slice(0, 6);

  return (
    <div className="relative">
      <HeroCarousel banners={heroBanners} ready={!loading} />

      {loading ? (
        <div className="container-lux py-20" aria-busy="true" aria-label="Loading">
          <div className="h-6 w-48 rounded-full bg-obsidian-800 animate-pulse mx-auto mb-10" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="glass-card overflow-hidden">
                <div className="aspect-[4/5] bg-obsidian-800 animate-pulse" />
                <div className="p-4 space-y-2">
                  <div className="h-3 w-1/3 rounded bg-obsidian-800 animate-pulse" />
                  <div className="h-4 w-3/4 rounded bg-obsidian-800 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="container-lux py-20 text-center" role="alert">
          <p className="text-obsidian-300 mb-6">We couldn't load our latest pieces.</p>
          <button type="button" onClick={() => loadData(() => false)} className="btn-liquid-gold inline-flex">Try again</button>
        </div>
      ) : (
      <>
      {/* ============================================
          TRUST BAR
      ============================================ */}
      <section className="relative py-12">
        <div className="container-lux">
          <div className="glass-panel p-2 md:p-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-0 md:divide-x divide-obsidian-700/30">
              {[
                { icon: Award, title: 'Certified Authentic', desc: 'IGI & GIA certified' },
                { icon: Truck, title: 'Free Shipping', desc: `Orders above ${inr(shipping.freeShippingThreshold)}` },
                { icon: ShieldCheck, title: 'Lifetime Warranty', desc: 'On all jewellery' },
                { icon: Gem, title: 'Ethically Sourced', desc: 'Conflict-free stones' },
              ].map(({ icon: Icon, title, desc }, i) => (
                <div key={i} className="flex items-center gap-4 px-6 py-5">
                  <div className="w-12 h-12 rounded-full bg-gold-500/10 flex items-center justify-center flex-shrink-0">
                    <Icon size={20} className="text-gold-400" strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-obsidian-50">
                      {title}
                    </p>
                    <p className="text-xs text-obsidian-400 mt-0.5">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* recently viewed — only for returning visitors */}
      <div className="container-lux">
        <RecentlyViewed className="pt-12" />
      </div>

      {/* ============================================
          SHOP BY CATEGORY
      ============================================ */}
      <section className="py-20 md:py-28">
        <div className="container-lux">
          <div className="text-center mb-16 animate-fade-up">
            <p className="eyebrow mb-3">Explore</p>
            <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl text-obsidian-50 font-bold">
              Shop by{' '}
              <span className="text-gradient-gold">
                Category
              </span>
            </h2>
            <p className="text-obsidian-400 mt-4 max-w-xl mx-auto">
              From everyday essentials to timeless investments, find the
              perfect piece.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {categories.slice(0, 8).map((category, i) => (
              <Link
                key={category.id}
                to={`/products?category=${category.slug}`}
                className="group relative overflow-hidden aspect-[3/4] rounded-2xl glass-card !p-0"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                {category.image ? (
                  <OptimizedImage
                    src={category.image}
                    alt={category.name}
                    width={500}
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="w-full h-full object-cover group-hover:scale-110"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-obsidian-800 to-obsidian-900 flex items-center justify-center">
                    <Gem size={48} className="text-gold-400/30" />
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                <div className="absolute inset-0 border-2 border-transparent group-hover:border-gold-400/40 rounded-2xl transition-all duration-500 group-hover:shadow-gold-glow" />

                <div className="absolute inset-0 p-6 flex flex-col justify-end">
                  <h3 className="font-serif text-xl md:text-2xl text-white mb-2">
                    {category.name}
                  </h3>
                  <div className="flex items-center gap-2 text-gold-300 text-xs font-semibold uppercase tracking-[0.24em] translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500">
                    Shop Now <ArrowRight size={12} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          COLLECTIONS (only the ones with pieces in them)
      ============================================ */}
      {collections.length > 0 && (
        <section className="py-12 md:py-16" data-testid="home-collections">
          <div className="container-lux">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-10">
              <div>
                <p className="eyebrow mb-3">Curated edits</p>
                <h2 className="font-serif text-4xl md:text-5xl text-obsidian-50 font-bold">
                  Our <span className="text-gradient-gold">Collections</span>
                </h2>
              </div>
              <Link to="/collections" className="group inline-flex items-center gap-3 text-sm font-medium uppercase tracking-[0.2em] text-obsidian-100 hover:text-gold-500 transition-colors">
                All Collections
                <span className="w-8 h-px bg-obsidian-100 group-hover:w-14 group-hover:bg-gold-400 transition-all duration-500" />
              </Link>
            </div>
            <div className="flex gap-4 md:gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2">
              {collections.slice(0, 8).map((c) => (
                <Link
                  key={c.id}
                  to={`/collections/${c.slug}`}
                  className="group relative flex-shrink-0 w-[240px] sm:w-[280px] aspect-[4/3] rounded-2xl overflow-hidden glass-card !p-0 snap-start"
                >
                  {c.image ? (
                    <OptimizedImage src={c.image} alt="" width={560} sizes="280px" className="w-full h-full object-cover group-hover:scale-105" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-obsidian-800 to-obsidian-900" aria-hidden="true" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                  <div className="absolute inset-0 p-5 flex flex-col justify-end">
                    <h3 className="font-serif text-xl text-white">{c.name}</h3>
                    <p className="text-xs text-white/70 mt-1">{c._count?.products} {c._count?.products === 1 ? 'piece' : 'pieces'}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ============================================
          FEATURED KITS & SETS — CAROUSEL
      ============================================ */}
      {kitsToShow.length > 0 && (
        <section className="py-20 md:py-28 relative overflow-hidden">
          <div
            className="glow-orb w-[600px] h-[600px] bg-gold-500/8 top-1/3 right-0"
            aria-hidden="true"
          />

          <div className="container-lux relative">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <Layers size={18} className="text-gold-400" />
                  <p className="eyebrow !mb-0">Curated</p>
                </div>
                <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl text-obsidian-50 font-bold">
                  Signature{' '}
                  <span className="text-gradient-gold">
                    Sets
                  </span>
                </h2>
                <p className="text-obsidian-400 mt-4 max-w-xl">
                  Complete jewellery assemblies — bridal hath phools, matching
                  couple bands, and coordinated sets crafted as one.
                </p>
              </div>
              <Link
                to="/kits"
                className="group inline-flex items-center gap-3 text-sm font-medium uppercase tracking-[0.2em] text-obsidian-100 hover:text-gold-500 transition-colors"
              >
                View All Sets
                <span className="w-8 h-px bg-obsidian-100 group-hover:w-14 group-hover:bg-gold-400 transition-all duration-500" />
              </Link>
            </div>

            <KitCarousel kits={kitsToShow} />
          </div>
        </section>
      )}

      {/* ============================================
          FEATURED PRODUCTS
      ============================================ */}
      <section className="py-20 md:py-28">
        <div className="container-lux">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-16">
            <div>
              <p className="eyebrow mb-3">Signature</p>
              <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl text-obsidian-50 font-bold">
                Featured{' '}
                <span className="text-gradient-gold">
                  Pieces
                </span>
              </h2>
            </div>
            <Link
              to="/products?sort=featured"
              className="group inline-flex items-center gap-3 text-sm font-medium uppercase tracking-[0.2em] text-obsidian-100 hover:text-gold-500 transition-colors"
            >
              View All
              <span className="w-8 h-px bg-obsidian-100 group-hover:w-14 group-hover:bg-gold-400 transition-all duration-500" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {featuredProducts.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          DIAMOND COLLECTION BANNER
      ============================================ */}
      <section className="on-dark relative py-32 md:py-48 overflow-hidden">
        <picture>
          <source type="image/webp" srcSet="/luxejewelsHome-960.webp 960w, /luxejewelsHome.webp 1660w" sizes="100vw" />
          <img
            src="/luxejewelsHome.jpg"
            alt=""
            loading="lazy"
            decoding="async"
            width="1660"
            height="948"
            className="absolute inset-0 w-full h-full object-cover object-right"
          />
        </picture>
        {/* the photo is light cream — a strong left-side shade keeps the white headline readable */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/10" />
        <div className="glow-orb w-[600px] h-[600px] bg-gold-500/20 top-1/2 -translate-y-1/2 left-1/4" />

        <div className="container-lux relative">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-8">
              <Sparkles size={18} className="text-gold-300" />
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-200">
                The Diamond Edit
              </p>
            </div>

            <h2 className="font-serif text-5xl md:text-6xl lg:text-7xl text-white leading-[1.05] mb-8">
              Brilliance,
              <br />
              <span className="text-gold-300">
                perfected.
              </span>
            </h2>

            <p className="text-lg text-white/80 leading-relaxed mb-12 max-w-md">
              Each diamond is hand-selected for exceptional cut, color, and
              clarity. Certified by the world's leading gemological institutes.
            </p>

            <Link
              to="/collections/diamond-collection"
              className="btn-liquid-gold group"
            >
              Discover Diamonds
              <ArrowRight
                size={18}
                className="group-hover:translate-x-1 transition-transform"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* ============================================
          🆕 NEW ARRIVAL KITS — CAROUSEL
      ============================================ */}
      {newKitsToShow.length > 0 && (
        <section className="py-20 md:py-28 relative overflow-hidden">
          <div
            className="glow-orb w-[500px] h-[500px] bg-gold-500/6 bottom-0 left-0"
            aria-hidden="true"
          />

          <div className="container-lux relative">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <Sparkles size={18} className="text-gold-400" />
                  <p className="eyebrow !mb-0">Just In</p>
                </div>
                <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl text-obsidian-50 font-bold">
                  New Arrival{' '}
                  <span className="text-gradient-gold">
                    Sets
                  </span>
                </h2>
                <p className="text-obsidian-400 mt-4 max-w-xl">
                  Freshly curated assemblies — the latest additions to our
                  jewellery line, ready to be treasured.
                </p>
              </div>
              <Link
                to="/kits?sort=newest"
                className="group inline-flex items-center gap-3 text-sm font-medium uppercase tracking-[0.2em] text-obsidian-100 hover:text-gold-500 transition-colors"
              >
                View All New
                <span className="w-8 h-px bg-obsidian-100 group-hover:w-14 group-hover:bg-gold-400 transition-all duration-500" />
              </Link>
            </div>

            <KitCarousel kits={newKitsToShow} />
          </div>
        </section>
      )}

      {/* ============================================
          NEW ARRIVALS (PRODUCTS)
      ============================================ */}
      <section className="py-20 md:py-28">
        <div className="container-lux">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-16">
            <div>
              <p className="eyebrow mb-3">Just In</p>
              <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl text-obsidian-50 font-bold">
                New{' '}
                <span className="text-gradient-gold">
                  Arrivals
                </span>
              </h2>
            </div>
            <Link
              to="/products?sort=newest"
              className="group inline-flex items-center gap-3 text-sm font-medium uppercase tracking-[0.2em] text-obsidian-100 hover:text-gold-500 transition-colors"
            >
              View All
              <span className="w-8 h-px bg-obsidian-100 group-hover:w-14 group-hover:bg-gold-400 transition-all duration-500" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {newArrivals.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          BEST SELLERS
      ============================================ */}
      <section className="py-20 md:py-28">
        <div className="container-lux">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-16">
            <div>
              <p className="eyebrow mb-3">Most Loved</p>
              <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl text-obsidian-50 font-bold">
                Best{' '}
                <span className="text-gradient-gold">
                  Sellers
                </span>
              </h2>
            </div>
            <Link
              to="/products?sort=popularity"
              className="group inline-flex items-center gap-3 text-sm font-medium uppercase tracking-[0.2em] text-obsidian-100 hover:text-gold-500 transition-colors"
            >
              View All
              <span className="w-8 h-px bg-obsidian-100 group-hover:w-14 group-hover:bg-gold-400 transition-all duration-500" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {bestSellers.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          CRAFTSMANSHIP
      ============================================ */}
      <section className="py-20 md:py-28">
        <div className="container-lux">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <div className="relative">
              <div className="relative aspect-[4/5] glass-card !p-0 overflow-hidden rounded-3xl">
                <picture>
                  <source type="image/webp" srcSet="/story-banner-960.webp 960w, /story-banner.webp 1456w" sizes="(max-width: 1024px) 100vw, 50vw" />
                  <img
                    src="/story-banner.jpg"
                    alt="A jeweller setting a stone by hand"
                    loading="lazy"
                    decoding="async"
                    width="1456"
                    height="1080"
                    className="w-full h-full object-cover"
                  />
                </picture>
              </div>

              <div className="absolute -bottom-6 -right-6 glass-card-gold glass-card p-8 max-w-[200px] hidden md:block">
                <p className="font-serif text-5xl text-gradient-gold mb-1">
                  30+
                </p>
                <p className="text-xs uppercase tracking-[0.24em] text-obsidian-300">
                  Years of Craft
                </p>
              </div>
            </div>

            <div>
              <p className="eyebrow mb-4">Our Story</p>
              <h2 className="font-serif text-4xl md:text-5xl text-obsidian-50 font-bold mb-6">
                Crafted by hand,
                <br />
                <span className="text-gradient-gold">
                  made to last.
                </span>
              </h2>

              <p className="text-obsidian-300 leading-relaxed mb-8">
                Every LuxeJewels piece begins with a sketch and ends in the
                hands of a master craftsman. We work with only the finest
                materials — 18K gold, platinum, and ethically sourced diamonds
                — to create jewellery that will be treasured for generations.
              </p>

              <div className="space-y-4">
                {[
                  'Responsibly sourced diamonds and metals',
                  'Hand-finished in our New York atelier',
                  'Certified by IGI and GIA',
                  'Lifetime cleaning and repair service',
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-gold-500/15 flex items-center justify-center flex-shrink-0 mt-0.5 border border-gold-400/30">
                      <ChevronRight size={12} className="text-gold-500" />
                    </div>
                    <p className="text-obsidian-200 text-sm leading-relaxed">
                      {item}
                    </p>
                  </div>
                ))}
              </div>

              <Link
                to="/about"
                className="group inline-flex items-center gap-3 mt-10 text-sm font-medium uppercase tracking-[0.2em] text-obsidian-100 hover:text-gold-500 transition-colors"
              >
                Read Our Story
                <ArrowRight
                  size={16}
                  className="group-hover:translate-x-1 transition-transform"
                />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================
          TESTIMONIALS
      ============================================ */}
      <section className="py-20 md:py-28">
        <div className="container-lux">
          <div className="text-center mb-16">
            <p className="eyebrow mb-4">Kind Words</p>
            <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl text-obsidian-50 font-bold">
              From Our{' '}
              <span className="text-gradient-gold">
                Clients
              </span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                quote:
                  'The craftsmanship is unmatched. My engagement ring is the most beautiful thing I own.',
                name: 'Sarah M.',
                role: 'Verified Buyer',
              },
              {
                quote:
                  'Exceptional quality and service. The team went above and beyond to make my vision real.',
                name: 'Priya K.',
                role: 'Custom Commission',
              },
              {
                quote:
                  "Every piece feels like an heirloom. I've bought three pieces and each one is flawless.",
                name: 'Emma L.',
                role: 'Repeat Client',
              },
            ].map((t, i) => (
              <div key={i} className="glass-card p-8">
                <div className="flex gap-1 mb-6">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      size={14}
                      className="fill-gold-400 text-gold-400"
                    />
                  ))}
                </div>
                <p className="font-serif text-xl text-obsidian-50 leading-snug mb-8">
                  "{t.quote}"
                </p>
                <div className="pt-6 border-t border-obsidian-700/30">
                  <p className="font-medium text-sm text-obsidian-100">
                    {t.name}
                  </p>
                  <p className="text-xs uppercase tracking-[0.24em] text-gold-500 mt-1">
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
      <section className="py-20 md:py-32">
        <div className="container-lux text-center">
          <div className="max-w-2xl mx-auto">
            <div className="w-20 h-20 mx-auto mb-8 rounded-full bg-gold-500/10 border border-gold-400/30 flex items-center justify-center shadow-gold-glow">
              <Gem size={32} className="text-gold-400" strokeWidth={1.5} />
            </div>
            <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl text-obsidian-50 font-bold mb-6">
              Find Your{' '}
              <span className="text-gradient-gold">
                Forever Piece
              </span>
            </h2>
            <p className="text-obsidian-300 max-w-lg mx-auto mb-10">
              Browse our full collection of handcrafted fine jewellery — each
              piece designed to be worn today and treasured always.
            </p>
            <Link to="/products" className="btn-liquid-gold group">
              Shop All Jewellery
              <ArrowRight
                size={18}
                className="group-hover:translate-x-1 transition-transform"
              />
            </Link>
          </div>
        </div>
      </section>
      </>
      )}
    </div>
  );
};

export default HomePage;