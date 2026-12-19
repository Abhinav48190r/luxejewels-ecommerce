import { useState, useEffect, useId } from 'react';
import { Outlet, Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { Users, LogOut, Menu, X, Home, Sun, Moon, IndianRupee, LayoutGrid,
  ChevronDown, Gem, Coins, Palette, Hammer, Sparkles, Diamond,
  Hexagon, Ruler, Scale, Gift, RotateCcw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { MASTER_CONFIGS, STORE_LIST_ORDER } from '../config/masterConfigs';
import { useSeo } from '../hooks/useSeo';
import { useAccess } from '../hooks/useAccess';
import { NAV_SECTIONS, MASTER_PANEL_SECTIONS, masterPanelSection } from '../config/adminNav';
import ErrorBoundary from '../components/common/ErrorBoundary';


// Icon map for master sub-items
const MASTER_ICONS = {
  Gem, Coins, Palette, Hammer, Sparkles, Diamond, Hexagon,
  Ruler, Scale, Gift, RotateCcw, Users, LayoutGrid,
};

// A sidebar heading that opens and closes its own list of links; an item with its own `items` is a nested
// heading. It opens by itself while one of its pages is open.
const NavGroup = ({ icon: Icon, label, items, current, onNavigate, nested = false }) => {
  const [open, setOpen] = useState(current);
  const listId = useId();
  useEffect(() => { if (current) setOpen(true); }, [current]);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={listId}
        className={nested ? `relative w-full flex items-center gap-3 pl-9 pr-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-200 ${
          current ? 'text-gold-600' : 'text-obsidian-400 hover:bg-obsidian-700/40 hover:text-obsidian-100'
        }` : `relative w-full mt-1 flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 ${
          current
            ? 'bg-gold-500/10 text-gold-600 border border-gold-400/40'
            : 'text-obsidian-300 hover:bg-obsidian-700/40 hover:text-obsidian-100 border border-transparent'
        }`}
      >
        {current && !nested && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gold-500 rounded-r-full shadow-gold-glow" />}
        <Icon size={nested ? 14 : 17} strokeWidth={current ? 2 : 1.75} className={current ? 'text-gold-500' : nested ? 'text-obsidian-500' : 'text-obsidian-400'} />
        <span className="flex-1 text-left">{label}</span>
        <ChevronDown size={14} className={`text-obsidian-400 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      <div id={listId} hidden={!open} className={nested ? 'ml-[43px] my-1 border-l border-obsidian-700/60 space-y-0.5' : 'mt-1 space-y-0.5'}>
        {items.map(({ key, to, label: text, icon: ItemIcon, active, items: inner }) => (inner ? (
          <NavGroup key={key} nested icon={ItemIcon} label={text} items={inner} current={active} onNavigate={onNavigate} />
        ) : (
          <Link
            key={key}
            to={to}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={`relative flex items-center gap-3 ${nested ? 'ml-1.5 pl-2.5 !gap-2.5' : 'pl-9'} pr-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-200 ${
              active ? 'bg-gold-400/10 text-gold-500' : 'text-obsidian-400 hover:bg-obsidian-700/40 hover:text-obsidian-100'
            }`}
          >
            <ItemIcon size={14} strokeWidth={active ? 2 : 1.75} className={`shrink-0 ${active ? 'text-gold-500' : 'text-obsidian-500'}`} />
            <span className="truncate">{text}</span>
          </Link>
        )))}
      </div>
    </>
  );
};

const AdminLayout = () => {
  useSeo({ title: 'Admin', noindex: true });
  const { logout, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { can, isOwner, roleName } = useAccess();
  const visible = (item) => (item.ownerOnly ? isOwner : can(item.module));
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isMasterRoute = location.pathname.startsWith('/admin/master');
  const isPricingRoute = location.pathname.startsWith('/admin/pricing');
  const opened = masterPanelSection(location.search);
  const pricingItems = MASTER_PANEL_SECTIONS.map((x) => {
    const to = `/admin/pricing?tab=${x.key}`;
    const active = isPricingRoute && x.key === opened.section.key;
    return { ...x, to, active, items: x.parts?.map((y) => ({ ...y, label: y.short || y.label, to: `${to}&part=${y.key}`, active: active && y.key === opened.part?.key })) };
  });

  // desktop shows the sidebar always; on phones it's a drawer
  const [isDesktop, setIsDesktop] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const on = () => setIsDesktop(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  // Esc closes the drawer
  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setSidebarOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [sidebarOpen]);
  const drawerHidden = !sidebarOpen && !isDesktop;

  const isDark = theme === 'dark';

  return (
    <div className="min-h-screen bg-obsidian-900 relative overflow-hidden">
      <div
        className="glow-orb w-[500px] h-[500px] bg-gold-500/6 top-20 right-0 fixed"
        aria-hidden="true"
      />
      <div
        className="glow-orb w-[400px] h-[400px] bg-gold-600/5 bottom-0 left-1/3 fixed"
        aria-hidden="true"
      />

      {/* Mobile top bar */}
      <div className="print:hidden lg:hidden fixed top-0 left-0 right-0 z-30 bg-obsidian-950/90 border-b border-obsidian-700/30 px-4 py-3 flex items-center justify-between">
        <span className="font-serif text-lg font-semibold">
          <span className="text-gradient-gold">Luxe</span>
          <span className="text-obsidian-50">Admin</span>
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={toggleTheme}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-obsidian-300 hover:text-gold-400 transition-colors"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? (
              <Sun size={18} strokeWidth={1.5} />
            ) : (
              <Moon size={18} strokeWidth={1.5} />
            )}
          </button>

          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-obsidian-100"
            aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={sidebarOpen}
            aria-controls="admin-sidebar"
          >
            {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Sidebar */}
      <aside
        id="admin-sidebar"
        aria-label="Admin navigation"
        {...(drawerHidden ? { inert: '', 'aria-hidden': true } : {})}
        className={`print:hidden fixed top-0 left-0 h-full w-64 bg-obsidian-950/95 border-r border-obsidian-700/40 transition-transform duration-300 z-40 overflow-y-auto scrollbar-thin ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div className="p-5 border-b border-obsidian-700/40">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-serif font-semibold">
              <span className="text-gradient-gold">Luxe</span>
              <span className="text-obsidian-50">Admin</span>
            </h2>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 text-obsidian-300 hover:text-obsidian-100"
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
          </div>
          <p className="text-xs text-obsidian-400 mt-2 truncate font-medium">
            {user?.email}
          </p>
          {roleName && <p className="text-[11px] text-gold-500/80 mt-0.5 truncate">{roleName}</p>}
        </div>

        <nav className="p-3 pb-24">
          {NAV_SECTIONS.map((section) => {
            const items = section.items.filter(visible);
            const showConfig = section.config && can('pricing');
            if (!items.length && !showConfig) return null;
            return (
              <div key={section.title} className="mb-5">
                <p className="px-3 py-1.5 text-xs font-bold text-gold-500/80 uppercase tracking-[0.24em]">
                  {section.title}
                </p>
                {showConfig && (
                  <>
                    {/* single source of every price; each section is its own link */}
                    <NavGroup icon={IndianRupee} label="Master Panel" current={isPricingRoute}
                      items={pricingItems}
                      onNavigate={() => setSidebarOpen(false)} />
                    {/* the lists that are not part of pricing */}
                    <NavGroup icon={LayoutGrid} label="Store lists" current={isMasterRoute}
                      items={STORE_LIST_ORDER.map((key) => ({ key, label: MASTER_CONFIGS[key].title, icon: MASTER_ICONS[MASTER_CONFIGS[key].icon] || Gem, to: `/admin/master/${key}`, active: location.pathname.startsWith(`/admin/master/${key}`) }))}
                      onNavigate={() => setSidebarOpen(false)} />
                  </>
                )}
                {items.length > 0 && (
                  <div className="space-y-0.5 mt-1">
                    {items.map((item) => (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.end}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 ${
                            isActive
                              ? 'bg-gold-500/10 text-gold-600 border border-gold-400/40'
                              : 'text-obsidian-300 hover:bg-obsidian-700/40 hover:text-obsidian-100 border border-transparent'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gold-500 rounded-r-full shadow-gold-glow" />
                            )}
                            <item.icon size={17} strokeWidth={isActive ? 2 : 1.75} className={isActive ? 'text-gold-500' : 'text-obsidian-400'} />
                            <span>{item.label}</span>
                          </>
                        )}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* ============================================ */}
          {/* Bottom actions */}
          {/* ============================================ */}
          <div className="pt-4 mt-4 border-t border-obsidian-700/40 space-y-0.5">
            <button
              onClick={toggleTheme}
              className="hidden lg:flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-obsidian-300 hover:bg-obsidian-700/40 hover:text-gold-500 transition-colors"
            >
              {isDark ? (
                <Sun size={17} strokeWidth={1.75} className="text-gold-500/80" />
              ) : (
                <Moon size={17} strokeWidth={1.75} className="text-gold-500/80" />
              )}
              <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
            </button>

            <NavLink
              to="/"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-obsidian-300 hover:bg-obsidian-700/40 hover:text-obsidian-100 transition-colors"
            >
              <Home size={17} strokeWidth={1.75} className="text-gold-500/80" />
              <span>Back to Store</span>
            </NavLink>

            <button
              onClick={() => {
                logout();
                navigate('/admin/login');
              }}
              className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-obsidian-300 hover:bg-ruby-500/10 hover:text-ruby-500 transition-colors"
            >
              <LogOut size={17} strokeWidth={1.75} />
              <span>Logout</span>
            </button>
          </div>
        </nav>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="lg:ml-64 pt-14 lg:pt-0 relative z-10 print:ml-0 print:pt-0">
        <main className="min-h-screen">
          <ErrorBoundary resetKey={location.pathname} homeHref="/admin">
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;