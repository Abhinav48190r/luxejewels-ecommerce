import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Tag,
  FolderOpen,
  Ticket,
  Star,
  Settings,
  LogOut,
  Menu,
  X,
  BarChart3,
  Boxes,
  Truck,
  Shield,
  Activity,
  Bell,
  Home,
  Image as ImageIcon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AdminLayout = () => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menuSections = [
    {
      title: 'Overview',
      items: [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/admin' },
        { icon: BarChart3, label: 'Analytics', path: '/admin/analytics' }
      ]
    },
    {
      title: 'Catalog',
      items: [
        { icon: Package, label: 'Products', path: '/admin/products' },
        { icon: Boxes, label: 'Inventory', path: '/admin/inventory' },
        { icon: Tag, label: 'Categories', path: '/admin/categories' },
        { icon: FolderOpen, label: 'Collections', path: '/admin/collections' },
        { icon: ImageIcon, label: 'Banners', path: '/admin/banners' }
      ]
    },
    {
      title: 'Sales',
      items: [
        { icon: ShoppingCart, label: 'Orders', path: '/admin/orders' },
        { icon: Truck, label: 'Shipping', path: '/admin/shipping' },
        { icon: Ticket, label: 'Coupons', path: '/admin/coupons' }
      ]
    },
    {
      title: 'Customers',
      items: [
        { icon: Users, label: 'Customers', path: '/admin/customers' },
        { icon: Star, label: 'Reviews', path: '/admin/reviews' }
      ]
    },
    {
      title: 'System',
      items: [
        { icon: Shield, label: 'Staff', path: '/admin/staff' },
        { icon: Activity, label: 'Activity Log', path: '/admin/activity' },
        { icon: Settings, label: 'Settings', path: '/admin/settings' }
      ]
    }
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-ivory-100">
      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-ink-900 border-b border-ink-700 px-4 py-3 flex items-center justify-between">
        <span className="font-serif text-lg font-semibold text-ivory-100">
          <span className="text-gold-400">Luxe</span>Admin
        </span>
        <div className="flex items-center gap-2">
          <button className="p-2 text-ivory-200 hover:text-gold-400 relative">
            <Bell size={20} />
            <span className="absolute top-1 right-1 w-2 h-2 bg-gold-400 rounded-full" />
          </button>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 text-ivory-100">
            {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-ink-900 transition-transform duration-300 z-40 overflow-y-auto scrollbar-thin ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        {/* Logo */}
        <div className="p-5 border-b border-ink-700">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-serif font-semibold text-ivory-100">
              <span className="text-gold-400">Luxe</span>Admin
            </h2>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 text-ivory-200 hover:text-ivory-100"
            >
              <X size={18} />
            </button>
          </div>
          <p className="text-xs text-gold-300/70 mt-2 truncate font-medium">{user?.email}</p>
        </div>

        {/* Navigation */}
        <nav className="p-3 pb-24">
          {menuSections.map((section) => (
            <div key={section.title} className="mb-5">
              <p className="px-3 py-1.5 text-[10px] font-bold text-gold-400/80 uppercase tracking-[0.22em]">
                {section.title}
              </p>
              <div className="space-y-0.5 mt-1">
                {section.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/admin'}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? 'bg-gold-500 text-ink-900 shadow-md font-semibold'
                          : 'text-ivory-100/80 hover:bg-ink-700/60 hover:text-ivory-100'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <item.icon
                          size={17}
                          strokeWidth={isActive ? 2 : 1.75}
                          className={isActive ? 'text-ink-900' : 'text-gold-400/70'}
                        />
                        <span>{item.label}</span>
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}

          {/* Footer */}
          <div className="pt-4 mt-4 border-t border-ink-700">
            <NavLink
              to="/"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-ivory-100/80 hover:bg-ink-700/60 hover:text-ivory-100 transition-colors"
            >
              <Home size={17} strokeWidth={1.75} className="text-gold-400/70" />
              <span>Back to Store</span>
            </NavLink>
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-ivory-100/80 hover:bg-blush-500/20 hover:text-blush-300 transition-colors mt-0.5"
            >
              <LogOut size={17} strokeWidth={1.75} />
              <span>Logout</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-ink-900/60 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main */}
      <div className="lg:ml-64 pt-14 lg:pt-0">
        <main className="min-h-screen">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;