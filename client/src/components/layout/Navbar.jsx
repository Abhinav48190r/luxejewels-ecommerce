import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import {
  Menu, X, ShoppingBag, Heart, User, Search,
  LogOut, Package, MapPin, ChevronDown, Gem
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const userMenuRef = useRef(null);

  const { user, logout, isAuthenticated } = useAuth();
  const { cart } = useCart();
  const { wishlist } = useWishlist();

  useEffect(() => {
    setIsOpen(false);
    setIsSearchOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    if (userMenuOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [userMenuOpen]);

  const navItems = [
    { name: 'Rings', path: '/products?category=rings' },
    { name: 'Necklaces', path: '/products?category=necklaces' },
    { name: 'Earrings', path: '/products?category=earrings' },
    { name: 'Bracelets', path: '/products?category=bracelets' },
    { name: 'Collections', path: '/collections' }
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      setIsSearchOpen(false);
    }
  };

  const isActive = (path) => {
    const basePath = path.split('?')[0];
    if (basePath === '/') return location.pathname === '/';
    return location.pathname.startsWith(basePath);
  };

  return (
    <header className={`sticky top-0 z-50 transition-all duration-500 ${
      scrolled ? 'bg-ivory-100/95 backdrop-blur-md shadow-lux-sm' : 'bg-ivory-100'
    }`}>
      {/* Announcement Bar */}
      <div className="bg-ink-900 text-ivory-100 py-2.5 px-4">
        <div className="container-lux">
          <p className="text-center text-[11px] font-medium tracking-[0.2em] uppercase">
            Complimentary Shipping on Orders Over <span className="text-gold-300 font-semibold">₹5,000</span>
            <span className="mx-3 opacity-40">•</span>
            Use Code <span className="text-gold-300 font-semibold">LUXE10</span>
          </p>
        </div>
      </div>

      <nav className="container-lux">
        <div className="flex items-center justify-between py-5">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <Gem size={24} className="text-gold-500 group-hover:rotate-12 transition-transform duration-500" />
            <div className="flex flex-col leading-none">
              <span className="text-2xl font-serif font-bold text-ink-900 tracking-tight">
                Luxe<span className="text-gold-500">Jewels</span>
              </span>
              <span className="text-[9px] uppercase tracking-[0.3em] text-taupe-400 mt-0.5">
                Est. 1995 · Fine Jewelry
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-10">
            {navItems.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                className={`relative text-[13px] font-medium uppercase tracking-[0.15em] transition-colors duration-300 ${
                  isActive(item.path) ? 'text-gold-500' : 'text-ink-700 hover:text-gold-500'
                }`}
              >
                {item.name}
                {isActive(item.path) && (
                  <span className="absolute -bottom-1.5 left-0 right-0 h-px bg-gold-400" />
                )}
              </Link>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1">
            {/* Search */}
            <button
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              className="p-2.5 text-ink-700 hover:text-gold-500 transition-colors"
              aria-label="Search"
            >
              <Search size={19} strokeWidth={1.75} />
            </button>

            {/* User */}
            {isAuthenticated ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-1 p-2.5 text-ink-700 hover:text-gold-500 transition-colors"
                  aria-label="Account menu"
                >
                  <User size={19} strokeWidth={1.75} />
                  <ChevronDown size={12} className={`transition-transform duration-300 ${userMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-3 w-64 bg-white shadow-lux-xl border border-taupe-100 py-2 animate-scale-in origin-top-right">
                    <div className="px-5 py-4 border-b border-taupe-100">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-400 mb-1">Signed in as</p>
                      <p className="font-serif text-base text-ink-900 truncate">{user?.name}</p>
                      <p className="text-xs text-taupe-500 truncate mt-0.5">{user?.email}</p>
                    </div>

                    <div className="py-1.5">
                      {[
                        { to: '/account', icon: User, label: 'My Account' },
                        { to: '/account/orders', icon: Package, label: 'Orders' },
                        { to: '/account/addresses', icon: MapPin, label: 'Addresses' },
                        { to: '/wishlist', icon: Heart, label: 'Wishlist' }
                      ].map(({ to, icon: Icon, label }) => (
                        <Link
                          key={to}
                          to={to}
                          className="flex items-center gap-3 px-5 py-2.5 text-sm text-ink-700 hover:bg-ivory-100 hover:text-gold-600 transition-colors"
                        >
                          <Icon size={15} strokeWidth={1.75} />
                          {label}
                        </Link>
                      ))}
                    </div>

                    {user?.role === 'ADMIN' && (
                      <div className="border-t border-taupe-100 py-1.5">
                        <Link
                          to="/admin"
                          className="flex items-center gap-3 px-5 py-2.5 text-sm text-gold-600 hover:bg-gold-50 font-medium"
                        >
                          <Gem size={15} />
                          Admin Panel
                        </Link>
                      </div>
                    )}

                    <div className="border-t border-taupe-100 py-1.5">
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 w-full px-5 py-2.5 text-sm text-blush-500 hover:bg-blush-100/40"
                      >
                        <LogOut size={15} strokeWidth={1.75} />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="p-2.5 text-ink-700 hover:text-gold-500 transition-colors"
                aria-label="Login"
              >
                <User size={19} strokeWidth={1.75} />
              </Link>
            )}

            {/* Wishlist */}
            <Link
              to="/wishlist"
              className="relative p-2.5 text-ink-700 hover:text-gold-500 transition-colors"
              aria-label="Wishlist"
            >
              <Heart size={19} strokeWidth={1.75} />
              {wishlist?.length > 0 && (
                <span className="absolute top-1.5 right-1 w-2 h-2 bg-gold-500 rounded-full ring-2 ring-ivory-100" />
              )}
            </Link>

            {/* Cart */}
            <Link
              to="/cart"
              className="relative p-2.5 text-ink-700 hover:text-gold-500 transition-colors"
              aria-label="Cart"
            >
              <ShoppingBag size={19} strokeWidth={1.75} />
              {cart?.itemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-gold-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                  {cart.itemCount > 9 ? '9+' : cart.itemCount}
                </span>
              )}
            </Link>

            {/* Mobile menu */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="lg:hidden p-2.5 text-ink-700"
              aria-label="Menu"
            >
              {isOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Search Bar */}
        {isSearchOpen && (
          <div className="pb-6 animate-fade-in">
            <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for rings, necklaces, earrings..."
                autoFocus
                className="w-full bg-transparent border-b-2 border-ink-900 text-ink-900 text-lg
                           placeholder-taupe-400 px-0 py-4 pr-12
                           focus:outline-none focus:border-gold-500 transition-colors"
              />
              <button
                type="submit"
                className="absolute right-0 top-1/2 -translate-y-1/2 p-2 text-ink-900 hover:text-gold-500"
              >
                <Search size={20} />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Nav */}
        {isOpen && (
          <div className="lg:hidden py-6 border-t border-taupe-100 animate-fade-in">
            <div className="space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.path}
                  className="block py-3 text-sm font-medium uppercase tracking-[0.15em] text-ink-700 hover:text-gold-500 transition-colors"
                >
                  {item.name}
                </Link>
              ))}
            </div>

            {isAuthenticated && (
              <div className="mt-6 pt-6 border-t border-taupe-100 space-y-1">
                <Link to="/account" className="block py-3 text-sm text-ink-700 hover:text-gold-500">
                  My Account
                </Link>
                <Link to="/account/orders" className="block py-3 text-sm text-ink-700 hover:text-gold-500">
                  Orders
                </Link>
                {user?.role === 'ADMIN' && (
                  <Link to="/admin" className="block py-3 text-sm text-gold-600 font-medium">
                    Admin Panel
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="block w-full text-left py-3 text-sm text-blush-500"
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  );
};

export default Navbar;