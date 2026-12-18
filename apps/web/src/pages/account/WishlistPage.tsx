import { Link } from 'react-router-dom';
import { Heart, ArrowRight, Smartphone } from 'lucide-react';
import { useWishlist } from '../../context/WishlistContext';
import ProductCard from '../../components/product/ProductCard';
import KitCard from '../../components/kit/KitCard';
import Loader from '../../components/common/Loader';
import Breadcrumb from '../../components/common/Breadcrumb';
import AccountNav from '../../components/account/AccountNav';
import { useSeo } from '../../hooks/useSeo';

// Open to guests too: their list is kept in this browser and joins the account on sign-in.
const WishlistPage = () => {
  useSeo({ title: 'Wishlist', noindex: true });
  const { wishlist, loading, isGuest } = useWishlist();

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  const crumbs = isGuest
    ? [{ label: 'Home', link: '/' }, { label: 'Wishlist' }]
    : [{ label: 'Home', link: '/' }, { label: 'My Account', link: '/account' }, { label: 'Wishlist' }];

  return (
    <div className="min-h-screen relative">
      <div className="glow-orb w-[500px] h-[500px] bg-gold-500/8 -top-40 -right-40" aria-hidden="true" />

      <div className="container-lux py-8 lg:py-12 relative">
        <Breadcrumb items={crumbs} />

        <div className="mt-6 mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="eyebrow mb-3">Saved Pieces</p>
            <h1 className="font-serif text-4xl md:text-5xl font-bold text-obsidian-50">
              Your <span className="text-gradient-gold">Wishlist</span>
            </h1>
            <p className="text-obsidian-400 mt-2 tabular-nums" data-testid="wishlist-count">
              {wishlist.length} {wishlist.length === 1 ? 'piece' : 'pieces'} saved
            </p>
          </div>
          <Link
            to="/products"
            className="group inline-flex items-center gap-3 text-xs uppercase tracking-[0.24em] font-semibold text-obsidian-100 hover:text-gold-500 transition-colors"
          >
            Discover More
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {isGuest ? (
          wishlist.length > 0 && (
            <div className="glass-panel p-4 md:p-5 mb-10 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5" data-testid="wishlist-guest-note">
              <Smartphone size={20} className="text-gold-500 shrink-0" aria-hidden="true" />
              <p className="text-sm text-obsidian-300 flex-1">
                Your wishlist is saved on this device only. Sign in to keep it in your account and see it on every device.
              </p>
              <Link to="/login" state={{ from: '/wishlist' }} className="btn-glass !py-2.5 !px-5 !text-xs shrink-0">Sign in</Link>
            </div>
          )
        ) : (
          <AccountNav className="mb-10" />
        )}

        {wishlist.length === 0 ? (
          <div className="glass-panel p-16 text-center">
            <div className="relative mb-6 inline-block">
              <div className="absolute inset-0 rounded-full bg-gold-400/20 blur-2xl" />
              <div className="relative w-20 h-20 rounded-full bg-gold-500/10 border border-gold-400/25 flex items-center justify-center shadow-gold-glow">
                <Heart size={32} className="text-gold-400" strokeWidth={1.5} />
              </div>
            </div>
            <h2 className="font-serif text-2xl text-obsidian-50 mb-3">
              Your wishlist is empty
            </h2>
            <p className="text-obsidian-400 mb-8 max-w-md mx-auto">
              Tap the heart on any piece or set to save it here.
            </p>
            <Link to="/products" className="btn-liquid-gold inline-flex group">
              Explore Collection
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
            {wishlist.map((item) => (
              item.kit ? <KitCard key={item.id} kit={item.kit} /> : item.product && <ProductCard key={item.id} product={item.product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default WishlistPage;
