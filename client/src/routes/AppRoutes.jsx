import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

import MainLayout from '../layouts/MainLayout';
import AuthLayout from '../layouts/AuthLayout';
import AdminLayout from '../layouts/AdminLayout';
import Loader from '../components/common/Loader';

// ============================================
// LAZY LOAD — PUBLIC
// ============================================
const HomePage = lazy(() => import('../pages/home/HomePage'));
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const AdminLoginPage = lazy(() => import('../pages/auth/AdminLoginPage'));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'));

const ProductsPage = lazy(() => import('../pages/products/ProductsPage'));
const ProductDetailPage = lazy(() => import('../pages/products/ProductDetailPage'));
const CategoryPage = lazy(() => import('../pages/categories/CategoryPage'));
const CollectionsPage = lazy(() => import('../pages/collections/CollectionsPage'));
const CollectionPage = lazy(() => import('../pages/collections/CollectionPage'));

// KITS
const KitsPage = lazy(() => import('../pages/kits/KitsPage'));
const KitDetailPage = lazy(() => import('../pages/kits/KitDetailPage'));

const CartPage = lazy(() => import('../pages/cart/cartPage'));
const CheckoutPage = lazy(() => import('../pages/checkout/CheckoutPage'));
const OrderSuccessPage = lazy(() => import('../pages/checkout/OrderSuccessPage'));

const AccountPage = lazy(() => import('../pages/account/AccountPage'));
const OrdersPage = lazy(() => import('../pages/account/OrdersPage'));
const OrderDetailPage = lazy(() => import('../pages/account/OrderDetailPage'));
const AddressesPage = lazy(() => import('../pages/account/AddressesPage'));
const WishlistPage = lazy(() => import('../pages/account/WishlistPage'));

// ============================================
// LEGAL
// ============================================
const PrivacyPage = lazy(() => import('../pages/legal/PrivacyPage'));
const TermsPage = lazy(() => import('../pages/legal/TermsPage'));
const ShippingPage = lazy(() => import('../pages/legal/ShippingPage'));
const InfoPage = lazy(() => import('../pages/info/InfoPage'));

// ============================================
// ADMIN
// ============================================
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'));
const AdminAnalytics = lazy(() => import('../pages/admin/AdminAnalytics'));
const AdminInventory = lazy(() => import('../pages/admin/AdminInventory'));
const AdminOrders = lazy(() => import('../pages/admin/AdminOrders'));
const AdminOrderDetail = lazy(() => import('../pages/admin/AdminOrderDetail'));
const AdminShipping = lazy(() => import('../pages/admin/AdminShipping'));
const AdminCustomers = lazy(() => import('../pages/admin/AdminCustomers'));
const AdminReviews = lazy(() => import('../pages/admin/AdminReviews'));
const PricingMasterPage = lazy(() => import('../pages/admin/pricing/PricingMasterPage'));
const AdminActivity = lazy(() => import('../pages/admin/AdminActivity'));
const AdminSettings = lazy(() => import('../pages/admin/AdminSettings'));
const AdminChatHistory = lazy(() => import('../pages/admin/AdminChatHistory'));

const AdminProducts = lazy(() => import('../pages/admin/AdminProducts'));
const ProductEditorPage = lazy(() => import('../pages/admin/products/ProductEditorPage'));

const AdminKits = lazy(() => import('../pages/admin/AdminKits'));
const SetEditorPage = lazy(() => import('../pages/admin/kits/SetEditorPage'));

const AdminCategories = lazy(() => import('../pages/admin/AdminCategories'));
const AdminCategoryForm = lazy(() => import('../pages/admin/AdminCategoryForm'));

const AdminCollections = lazy(() => import('../pages/admin/AdminCollections'));
const AdminCollectionForm = lazy(() => import('../pages/admin/AdminCollectionForm'));

const AdminBanners = lazy(() => import('../pages/admin/AdminBanners'));
const AdminBannerForm = lazy(() => import('../pages/admin/AdminBannerForm'));

const AdminCoupons = lazy(() => import('../pages/admin/AdminCoupons'));
const AdminCouponForm = lazy(() => import('../pages/admin/AdminCouponForm'));

const AdminStaff = lazy(() => import('../pages/admin/AdminStaff'));
const AdminStaffForm = lazy(() => import('../pages/admin/AdminStaffForm'));

// ============================================
// MASTER PANEL 🆕
// ============================================
const MasterPanelHub = lazy(() => import('../pages/admin/master/MasterPanelHub'));
const MasterListPage = lazy(() => import('../pages/admin/master/MasterListPage'));
const MasterFormPage = lazy(() => import('../pages/admin/master/MasterFormPage'));

const PageLoader = () => (
  <div className="flex justify-center items-center min-h-[70vh]">
    <Loader size="lg" />
  </div>
);

const NotFound = () => (
  <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center relative">
    <div
      className="glow-orb w-[500px] h-[500px] bg-gold-500/10 top-1/4 left-1/2 -translate-x-1/2"
      aria-hidden="true"
    />
    <div className="relative">
      <p className="eyebrow mb-4">Error 404</p>
      <h1 className="font-serif text-7xl md:text-8xl lg:text-9xl font-bold text-gradient-gold leading-none mb-6">
        404
      </h1>
      <h2 className="font-serif text-2xl md:text-3xl text-obsidian-50 mb-4">
        Page not found
      </h2>
      <p className="text-obsidian-400 mb-10 max-w-md mx-auto leading-relaxed">
        The page you're looking for has wandered off. Let's get you back on track.
      </p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <a href="/" className="btn-liquid-gold group">
          Return Home
          <ArrowRight
            size={16}
            className="group-hover:translate-x-1 transition-transform"
          />
        </a>
        <a href="/products" className="btn-glass">
          Browse Jewelry
        </a>
      </div>
    </div>
  </div>
);

// only internal paths, never another site
export const safeReturn = (p) => (typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') && !p.startsWith('/login') && !p.startsWith('/register') ? p : '/');

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader size="lg" />
      </div>
    );
  }

  if (!user) return <Navigate to={adminOnly ? '/admin/login' : '/login'} replace state={{ from: location.pathname + location.search }} />;
  if (adminOnly && user.role !== 'ADMIN') return <Navigate to="/admin/login" replace />;

  return children;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader size="lg" />
      </div>
    );
  }

  if (user) return <Navigate to={safeReturn(location.state?.from)} replace />;

  return children;
};

const AppRoutes = () => {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* STOREFRONT */}
        <Route path="/" element={<MainLayout />}>
          <Route index element={<HomePage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="products/:slug" element={<ProductDetailPage />} />
          <Route path="categories/:slug" element={<CategoryPage />} />
          <Route path="collections" element={<CollectionsPage />} />
          <Route path="collections/:slug" element={<CollectionPage />} />

          <Route path="kits" element={<KitsPage />} />
          <Route path="kits/:slug" element={<KitDetailPage />} />
          
          {/* 🆕 CUSTOM BUILDER ROUTE */}

          <Route path="cart" element={<CartPage />} />

          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="terms" element={<TermsPage />} />
          <Route path="shipping" element={<ShippingPage />} />
          <Route path="about" element={<InfoPage />} />
          <Route path="contact" element={<InfoPage />} />
          <Route path="size-guide" element={<InfoPage />} />
          <Route path="care" element={<InfoPage />} />
          <Route path="sustainability" element={<InfoPage />} />
          <Route path="certifications" element={<InfoPage />} />
          <Route path="press" element={<InfoPage />} />

          <Route
            path="wishlist"
            element={
              <ProtectedRoute>
                <WishlistPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="account"
            element={
              <ProtectedRoute>
                <AccountPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="account/orders"
            element={
              <ProtectedRoute>
                <OrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="account/orders/:id"
            element={
              <ProtectedRoute>
                <OrderDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="account/addresses"
            element={
              <ProtectedRoute>
                <AddressesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="checkout"
            element={
              <ProtectedRoute>
                <CheckoutPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="order-success/:orderId"
            element={
              <ProtectedRoute>
                <OrderSuccessPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Route>

        {/* AUTH */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <AuthLayout />
            </PublicRoute>
          }
        >
          <Route index element={<LoginPage />} />
        </Route>

        <Route
          path="/register"
          element={
            <PublicRoute>
              <AuthLayout />
            </PublicRoute>
          }
        >
          <Route index element={<RegisterPage />} />
        </Route>

        {/* ADMIN LOGIN (separate from customer login) */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* ADMIN */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute adminOnly>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="analytics" element={<AdminAnalytics />} />

          <Route path="products" element={<AdminProducts />} />
          <Route path="products/new" element={<ProductEditorPage />} />
          <Route path="products/:id/edit" element={<ProductEditorPage />} />

          <Route path="kits" element={<AdminKits />} />
          <Route path="kits/new" element={<SetEditorPage />} />
          <Route path="kits/:id/edit" element={<SetEditorPage />} />

          <Route path="inventory" element={<AdminInventory />} />

          <Route path="categories" element={<AdminCategories />} />
          <Route path="categories/new" element={<AdminCategoryForm />} />
          <Route path="categories/:id/edit" element={<AdminCategoryForm />} />

          <Route path="collections" element={<AdminCollections />} />
          <Route path="collections/new" element={<AdminCollectionForm />} />
          <Route
            path="collections/:id/edit"
            element={<AdminCollectionForm />}
          />

          <Route path="banners" element={<AdminBanners />} />
          <Route path="banners/new" element={<AdminBannerForm />} />
          <Route path="banners/:id/edit" element={<AdminBannerForm />} />

          <Route path="orders" element={<AdminOrders />} />
          <Route path="orders/:id" element={<AdminOrderDetail />} />
          <Route path="shipping" element={<AdminShipping />} />

          <Route path="coupons" element={<AdminCoupons />} />
          <Route path="coupons/new" element={<AdminCouponForm />} />
          <Route path="coupons/:id/edit" element={<AdminCouponForm />} />

          <Route path="customers" element={<AdminCustomers />} />
          <Route path="reviews" element={<AdminReviews />} />

          <Route path="staff" element={<AdminStaff />} />
          <Route path="staff/new" element={<AdminStaffForm />} />

          <Route path="pricing" element={<PricingMasterPage />} />

          {/* 🆕 MASTER PANEL */}
          <Route path="master" element={<MasterPanelHub />} />
          <Route path="master/:masterKey" element={<MasterListPage />} />
          <Route path="master/:masterKey/new" element={<MasterFormPage />} />
          <Route
            path="master/:masterKey/:id/edit"
            element={<MasterFormPage />}
          />

          <Route path="chat-history" element={<AdminChatHistory />} />

          <Route path="activity" element={<AdminActivity />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;