import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import {
  Menu, X, ShoppingBag, Heart, User, Search,
  LogOut, Package, MapPin, ChevronDown, Sun, Moon
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useTheme } from '../../context/ThemeContext';
import SearchSuggest from './SearchSuggest';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const userMenuRef = useRef(null);

  const { user, logout, isAuthenticated } = useAuth();
  const { cart } = useCart();
  const { wishlist } = useWishlist();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    setIsOpen(false);
    setIsSearchOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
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
    { name: 'Shop', path: '/products' },
    { name: 'Collections', path: '/collections' },
    { name: 'Rings', path: '/products?category=rings' },
    { name: 'Necklaces', path: '/products?category=necklaces' }
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };


  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? 'glass-navbar' : 'bg-transparent'
      }`}
    >
      {/* Announcement Bar — collapses on scroll */}
      <div
        className={`overflow-hidden transition-all duration-500 ease-out ${
          scrolled ? 'max-h-0 opacity-0' : 'max-h-14 opacity-100'
        }`}
      >
        <div className="bg-obsidian-950/80 backdrop-blur-xl border-b border-white/5">
          <div className="container-lux">
            <p className="text-center text-[10px] font-medium tracking-[0.3em] uppercase py-2.5 text-obsidian-300">
              Complimentary Shipping Over
              <span className="text-gradient-gold font-semibold mx-1.5">₹5,000</span>
              <span className="mx-2 text-obsidian-600">·</span>
              Use Code
              <span className="text-gradient-gold font-semibold ml-1.5">LUXE10</span>
            </p>
          </div>
        </div>
      </div>

      <nav className="container-lux">
        <div className="flex items-center justify-between py-4 lg:py-5">

          {/* Left: Nav links */}
          <div className="hidden lg:flex items-center gap-8 flex-1">
            {navItems.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                className="group relative text-[11px] font-semibold uppercase tracking-[0.24em] text-obsidian-100 hover:text-gold-400 transition-colors"
              >
                {item.name}
                <span className="absolute -bottom-1 left-0 w-0 h-px bg-gradient-to-r from-gold-400 to-gold-600 group-hover:w-full transition-all duration-500" />
              </Link>
            ))}
          </div>

          {/* Center: Logo */}
          <Link to="/" className="flex-shrink-0 group">
            <span className="font-serif text-2xl lg:text-3xl font-bold tracking-tight">
              <span className="text-obsidian-50">Luxe</span>
              <span className="text-gradient-gold">Jewels</span>
            </span>
          </Link>

          {/* Right: Actions */}
          <div className="flex items-center justify-end gap-1 flex-1">

            {/* Search */}
            <button
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              className="p-2.5 text-obsidian-200 hover:text-gold-400 transition-colors"
              aria-label="Search"
            >
              <Search size={18} strokeWidth={1.5} />
            </button>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="p-2.5 text-obsidian-200 hover:text-gold-400 transition-colors"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? (
                <Sun size={18} strokeWidth={1.5} />
              ) : (
                <Moon size={18} strokeWidth={1.5} />
              )}
            </button>

            {/* User */}
            {isAuthenticated ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-1 p-2.5 text-obsidian-200 hover:text-gold-400 transition-colors"
                >
                  <User size={18} strokeWidth={1.5} />
                  <ChevronDown
                    size={11}
                    className={`transition-transform duration-300 ${
                      userMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-3 w-64 glass-panel animate-fade-in origin-top-right py-2">
                    <div className="px-5 py-4 border-b border-white/5">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-obsidian-400 mb-1">
                        Signed in as
                      </p>
                      <p className="font-serif text-sm text-obsidian-50 truncate">
                        {user?.name}
                      </p>
                      <p className="text-xs text-obsidian-400 truncate mt-0.5">
                        {user?.email}
                      </p>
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
                          className="flex items-center gap-3 px-5 py-2.5 text-xs text-obsidian-200 hover:bg-obsidian-700/40 hover:text-gold-400 transition-colors"
                        >
                          <Icon size={14} strokeWidth={1.5} />
                          {label}
                        </Link>
                      ))}
                    </div>

                    {user?.role === 'ADMIN' && (
                      <div className="border-t border-white/5 py-1.5">
                        <Link
                          to="/admin"
                          className="flex items-center gap-3 px-5 py-2.5 text-xs text-gold-400 hover:bg-obsidian-700/40 font-medium"
                        >
                          Admin Panel
                        </Link>
                      </div>
                    )}

                    <div className="border-t border-white/5 py-1.5">
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 w-full px-5 py-2.5 text-xs text-ruby-400 hover:bg-ruby-500/10 transition-colors"
                      >
                        <LogOut size={14} strokeWidth={1.5} />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="p-2.5 text-obsidian-200 hover:text-gold-400 transition-colors"
                aria-label="Login"
              >
                <User size={18} strokeWidth={1.5} />
              </Link>
            )}

            {/* Wishlist */}
            <Link
              to="/wishlist"
              className="relative p-2.5 text-obsidian-200 hover:text-gold-400 transition-colors"
              aria-label="Wishlist"
            >
              <Heart size={18} strokeWidth={1.5} />
              {wishlist?.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-gold-400 rounded-full shadow-gold-glow" />
              )}
            </Link>

            {/* Cart */}
            <Link
              to="/cart"
              className="relative p-2.5 text-obsidian-200 hover:text-gold-400 transition-colors"
              aria-label="Cart"
            >
              <ShoppingBag size={18} strokeWidth={1.5} />
              {cart?.itemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] text-[10px] font-bold rounded-full flex items-center justify-center px-1
                                 bg-liquid-gold text-obsidian-950 shadow-gold-glow">
                  {cart.itemCount > 9 ? '9+' : cart.itemCount}
                </span>
              )}
            </Link>

            {/* Mobile menu */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="lg:hidden p-2.5 text-obsidian-200"
              aria-label="Menu"
            >
              {isOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Search Bar */}
        {isSearchOpen && (
          <div className="pb-6 animate-fade-in">
            <SearchSuggest onClose={() => setIsSearchOpen(false)} />
          </div>
        )}

        {/* Mobile Nav */}
        {isOpen && (
          <div className="lg:hidden py-6 border-t border-white/5 animate-fade-in">
            <div className="space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.path}
                  className="block py-3 text-sm font-medium uppercase tracking-[0.2em] text-obsidian-200 hover:text-gold-400 transition-colors"
                >
                  {item.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Navbar;