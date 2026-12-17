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
import MegaMenu from './MegaMenu';
import RateChip from './RateChip';
import { useStoreSettings } from '../../hooks/useStoreSettings';
import { inr } from '../../utils/format';
import { loadMenu, occasionHref, type MenuData } from '../../lib/storefront';

// links in the desktop bar; `desk` is the breakpoint from which each shows,
// so the links never run into the centred logo on narrower laptops
const NAV_ITEMS = [
  { name: 'Sets', path: '/kits', desk: 'lg:inline-block' },
  { name: 'Collections', path: '/collections', desk: 'lg:inline-block' },
  { name: 'Rings', path: '/products?category=rings', desk: 'xl:inline-block' },
  { name: 'Earrings', path: '/products?category=earrings', desk: 'min-[1800px]:inline-block' },
];
// the mobile drawer lists Shop first
const MOBILE_ITEMS = [{ name: 'Shop all', path: '/products' }, ...NAV_ITEMS];

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const userMenuRef = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<MenuData | null>(null);

  const { user, logout, isAuthenticated } = useAuth();
  const { cart, openBag } = useCart();
  const { wishlist } = useWishlist();
  const { theme, toggleTheme } = useTheme();
  const { shipping } = useStoreSettings();

  useEffect(() => {
    setIsOpen(false);
    setIsSearchOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    if (userMenuOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [userMenuOpen]);

  // the drawer's category list loads the first time it opens
  useEffect(() => {
    if (!isOpen || menu) return;
    let alive = true;
    loadMenu().then((m) => { if (alive) setMenu(m); });
    return () => { alive = false; };
  }, [isOpen, menu]);

  const currentUrl = location.pathname + location.search;
  const isActive = (path: string) => (path.includes('?') ? currentUrl === path : location.pathname === path && !location.search.includes('category='));

  // Esc closes the mobile menu
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };


  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        // solid while the drawer or search is open, so the page doesn't show through
        scrolled || isOpen || isSearchOpen ? 'glass-navbar' : 'bg-transparent'
      }`}
    >
      {/* Announcement Bar — collapses on scroll */}
      <div
        className={`overflow-hidden transition-all duration-500 ease-out ${
          scrolled ? 'max-h-0 opacity-0' : 'max-h-14 opacity-100'
        }`}
      >
        <div className="bg-obsidian-950/80 border-b border-white/5">
          <div className="container-lux">
            <p className="text-center text-xs font-medium tracking-[0.08em] sm:tracking-[0.2em] uppercase py-2 text-obsidian-300">
              Free Shipping Over
              <span className="text-gradient-gold font-semibold mx-1.5">{inr(shipping.freeShippingThreshold)}</span>
              <span className="mx-2 text-obsidian-500" aria-hidden="true">·</span>
              <RateChip />
            </p>
          </div>
        </div>
      </div>

      <nav className="container-lux">
        <div className="grid grid-cols-[auto_1fr] lg:grid-cols-[1fr_auto_1fr] items-center gap-4 lg:gap-8 py-3 lg:py-4">

          {/* Left: Nav links */}
          <div className="hidden lg:flex items-center gap-6 min-w-0">
            <MegaMenu active={location.pathname === '/products'} />
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative hidden ${item.desk} py-3 text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap transition-colors ${active ? 'text-gold-500' : 'text-obsidian-100 hover:text-gold-400'}`}
                >
                  {item.name}
                  <span className={`absolute bottom-2 left-0 h-px bg-gold-500 transition-all duration-500 ${active ? 'w-full' : 'w-0 group-hover:w-full'}`} />
                </Link>
              );
            })}
          </div>

          {/* Center: Logo */}
          <Link to="/" className="lg:col-start-2 inline-flex items-center min-h-[44px] group">
            <span className="font-serif text-2xl lg:text-3xl font-bold tracking-tight">
              <span className="text-obsidian-50">Luxe</span>
              <span className="text-gradient-gold">Jewels</span>
            </span>
          </Link>

          {/* Right: Actions */}
          <div className="lg:col-start-3 flex items-center justify-end sm:gap-1">

            {/* Search */}
            <button
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-obsidian-200 hover:text-gold-400 transition-colors"
              aria-label="Search"
            >
              <Search size={18} strokeWidth={1.5} />
            </button>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="hidden sm:inline-flex min-w-[44px] min-h-[44px] items-center justify-center text-obsidian-200 hover:text-gold-400 transition-colors"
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
                  aria-label="Account menu"
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                  className="flex items-center justify-center gap-1 min-w-[44px] min-h-[44px] px-2 text-obsidian-200 hover:text-gold-400 transition-colors"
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
                      <p className="text-xs uppercase tracking-[0.16em] text-obsidian-400 mb-1">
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
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-obsidian-200 hover:text-gold-400 transition-colors"
                aria-label="Login"
              >
                <User size={18} strokeWidth={1.5} />
              </Link>
            )}

            {/* Wishlist */}
            <Link
              to="/wishlist"
              className="relative min-w-[44px] min-h-[44px] hidden sm:inline-flex items-center justify-center text-obsidian-200 hover:text-gold-400 transition-colors"
              aria-label={wishlist?.length ? `Wishlist, ${wishlist.length} saved` : 'Wishlist'}
            >
              <Heart size={18} strokeWidth={1.5} />
              {wishlist?.length > 0 && (
                <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 bg-gold-400 rounded-full shadow-gold-glow" />
              )}
            </Link>

            {/* Cart */}
            <Link
              to="/cart"
              // plain click opens the slide-in bag; ctrl/cmd-click still opens the bag page
              onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); openBag(); }}
              className="relative min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-obsidian-200 hover:text-gold-400 transition-colors"
              aria-label={`Bag, ${cart?.itemCount || 0} ${cart?.itemCount === 1 ? 'item' : 'items'}`}
            >
              <ShoppingBag size={18} strokeWidth={1.5} />
              {cart?.itemCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[20px] h-5 text-xs font-bold rounded-full flex items-center justify-center px-1
                                 bg-liquid-gold text-obsidian-950 shadow-gold-glow">
                  {cart.itemCount > 9 ? '9+' : cart.itemCount}
                </span>
              )}
            </Link>

            {/* Mobile menu */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-obsidian-200"
              aria-label={isOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isOpen}
              aria-controls="mobile-menu"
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
          <div id="mobile-menu" className="lg:hidden pb-6 border-t border-white/5 animate-fade-in max-h-[calc(100vh-120px)] overflow-y-auto overscroll-contain">
            {/* quick search */}
            <div className="pt-5">
              <SearchSuggest onClose={() => setIsOpen(false)} autoFocus={false} />
            </div>

            <div className="mt-5 space-y-0.5">
              {MOBILE_ITEMS.map((item) => {
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center justify-between py-3 text-sm font-semibold uppercase tracking-[0.18em] transition-colors ${active ? 'text-gold-500' : 'text-obsidian-100 hover:text-gold-400'}`}
                  >
                    {item.name}
                    <ChevronDown size={14} className="-rotate-90 text-obsidian-500" aria-hidden="true" />
                  </Link>
                );
              })}
            </div>

            {menu && menu.categories.length > 0 && (
              <>
                <p className="mt-5 mb-2 text-xs uppercase tracking-[0.2em] text-gold-500 font-semibold">Categories</p>
                <div className="flex flex-wrap gap-2">
                  {menu.categories.map((c) => {
                    const to = `/products?category=${encodeURIComponent(c.value)}`;
                    return (
                      <Link key={c.value} to={to}
                        className={`px-3.5 py-2 rounded-full border text-xs transition-colors ${currentUrl === to ? 'border-gold-400 text-gold-500 bg-gold-400/10' : 'border-obsidian-700/50 text-obsidian-200 hover:border-gold-400/60'}`}>
                        {c.label || c.value}
                      </Link>
                    );
                  })}
                </div>
              </>
            )}
            {menu && menu.occasions.length > 0 && (
              <>
                <p className="mt-5 mb-2 text-xs uppercase tracking-[0.2em] text-gold-500 font-semibold">Shop by occasion</p>
                <div className="flex flex-wrap gap-2">
                  {menu.occasions.map((o) => (
                    <Link key={o.value} to={occasionHref(o.value)}
                      className="px-3.5 py-2 rounded-full border border-obsidian-700/50 text-xs text-obsidian-200 hover:border-gold-400/60 transition-colors">
                      {o.label || o.value}
                    </Link>
                  ))}
                </div>
              </>
            )}

            <div className="mt-6 pt-5 border-t border-white/5 grid grid-cols-2 gap-2">
              {isAuthenticated ? (
                <>
                  {[
                    { to: '/account', icon: User, label: 'My Account' },
                    { to: '/account/orders', icon: Package, label: 'Orders' },
                    { to: '/wishlist', icon: Heart, label: 'Wishlist' },
                    { to: '/account/addresses', icon: MapPin, label: 'Addresses' },
                  ].map(({ to, icon: Icon, label }) => (
                    <Link key={to} to={to} className="flex items-center gap-2.5 px-3 py-3 rounded-xl border border-obsidian-700/40 text-sm text-obsidian-100 hover:border-gold-400/60">
                      <Icon size={15} strokeWidth={1.5} className="text-gold-400" /> {label}
                    </Link>
                  ))}
                  {user?.role === 'ADMIN' && (
                    <Link to="/admin" className="col-span-2 px-3 py-3 rounded-xl border border-gold-400/40 text-sm text-gold-500 text-center">Admin Panel</Link>
                  )}
                  <button type="button" onClick={handleLogout} className="col-span-2 flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-sm text-ruby-400 hover:bg-ruby-500/10">
                    <LogOut size={15} strokeWidth={1.5} /> Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/wishlist" className="col-span-2 flex items-center gap-2.5 px-3 py-3 rounded-xl border border-obsidian-700/40 text-sm text-obsidian-100 hover:border-gold-400/60">
                    <Heart size={15} strokeWidth={1.5} className="text-gold-400" /> Wishlist
                  </Link>
                  <Link to="/login" state={{ from: currentUrl }} className="btn-liquid-gold justify-center !py-3">Sign In</Link>
                  <Link to="/register" className="btn-glass justify-center !py-3">Create Account</Link>
                </>
              )}
              <button type="button" onClick={toggleTheme} className="sm:hidden col-span-2 flex items-center justify-center gap-2 px-3 py-3 rounded-xl border border-obsidian-700/40 text-sm text-obsidian-100">
                {theme === 'dark' ? <Sun size={15} strokeWidth={1.5} /> : <Moon size={15} strokeWidth={1.5} />}
                {theme === 'dark' ? 'Light mode' : 'Dark mode'}
              </button>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Navbar;