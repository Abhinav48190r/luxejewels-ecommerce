import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import ProductCard from '../../components/product/ProductCard';
import Loader from '../../components/common/Loader';
import Breadcrumb from '../../components/common/Breadcrumb';
import { Heart, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

const WishlistPage = () => {
  const { wishlist, loading } = useWishlist();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) navigate('/login');
  }, [isAuthenticated, navigate]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  return (
    <div className="bg-ivory-100 min-h-screen">
      <div className="container-lux py-8 lg:py-12">
        <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'Wishlist' }]} />

        <div className="mt-6 mb-12 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
              Saved Pieces
            </p>
            <h1 className="font-serif text-4xl md:text-5xl font-bold text-ink-900">
              Your Wishlist
            </h1>
            <p className="text-taupe-500 mt-2">
              {wishlist.length} {wishlist.length === 1 ? 'piece' : 'pieces'} saved
            </p>
          </div>
          <Link
            to="/products"
            className="group inline-flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] font-semibold text-ink-900 hover:text-gold-500 transition-colors"
          >
            Discover More
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {wishlist.length === 0 ? (
          <div className="bg-white p-16 text-center">
            <div className="w-20 h-20 mx-auto bg-ivory-200 flex items-center justify-center mb-6">
              <Heart size={32} className="text-taupe-400" strokeWidth={1.5} />
            </div>
            <h2 className="font-serif text-2xl text-ink-900 mb-3">
              Your wishlist is empty
            </h2>
            <p className="text-taupe-500 mb-8 max-w-md mx-auto">
              Save your favorite pieces and they'll appear here for easy access later.
            </p>
            <Link to="/products" className="btn btn-primary inline-flex group">
              Explore Collection
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {wishlist.map((item) => (
              <ProductCard key={item.id} product={item.product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default WishlistPage;