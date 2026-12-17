import { Suspense } from 'react';
import lazyWithReload from '../utils/lazyWithReload';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import RequireAccess from '../components/admin/RequireAccess';
import AdminHome from '../components/admin/AdminHome';

import MainLayout from '../layouts/MainLayout';
import AuthLayout from '../layouts/AuthLayout';
import AdminLayout from '../layouts/AdminLayout';
import Loader from '../components/common/Loader';

// ============================================
// LAZY LOAD — PUBLIC
// ============================================
const HomePage = lazyWithReload(() => import('../pages/home/HomePage'));
const LoginPage = lazyWithReload(() => import('../pages/auth/LoginPage'));
const InvoicePage = lazyWithReload(() => import('../pages/account/InvoicePage'));
const ForgotPasswordPage = lazyWithReload(() => import('../pages/auth/ForgotPasswordPage'));
const StopPriceAlertPage = lazyWithReload(() => import('../pages/info/StopPriceAlertPage'));
const SalesReportPage = lazyWithReload(() => import('../pages/admin/SalesReportPage'));
const AdminLoginPage = lazyWithReload(() => import('../pages/auth/AdminLoginPage'));
const RegisterPage = lazyWithReload(() => import('../pages/auth/RegisterPage'));

const ProductsPage = lazyWithReload(() => import('../pages/products/ProductsPage'));
const ProductDetailPage = lazyWithReload(() => import('../pages/products/ProductDetailPage'));
const CategoryPage = lazyWithReload(() => import('../pages/categories/CategoryPage'));
const CollectionsPage = lazyWithReload(() => import('../pages/collections/CollectionsPage'));
const CollectionPage = lazyWithReload(() => import('../pages/collections/CollectionPage'));

// KITS
const KitsPage = lazyWithReload(() => import('../pages/kits/KitsPage'));
const KitDetailPage = lazyWithReload(() => import('../pages/kits/KitDetailPage'));

const CartPage = lazyWithReload(() => import('../pages/cart/cartPage'));
const CheckoutPage = lazyWithReload(() => import('../pages/checkout/CheckoutPage'));
const OrderSuccessPage = lazyWithReload(() => import('../pages/checkout/OrderSuccessPage'));

const AccountPage = lazyWithReload(() => import('../pages/account/AccountPage'));
const OrdersPage = lazyWithReload(() => import('../pages/account/OrdersPage'));
const OrderDetailPage = lazyWithReload(() => import('../pages/account/OrderDetailPage'));
const AddressesPage = lazyWithReload(() => import('../pages/account/AddressesPage'));
const WishlistPage = lazyWithReload(() => import('../pages/account/WishlistPage'));

// ============================================
// LEGAL
// ============================================
const PrivacyPage = lazyWithReload(() => import('../pages/legal/PrivacyPage'));
const TermsPage = lazyWithReload(() => import('../pages/legal/TermsPage'));
const ShippingPage = lazyWithReload(() => import('../pages/legal/ShippingPage'));
const InfoPage = lazyWithReload(() => import('../pages/info/InfoPage'));

// ============================================
// ADMIN
// ============================================
const AdminDashboard = lazyWithReload(() => import('../pages/admin/AdminDashboard'));
const AdminAnalytics = lazyWithReload(() => import('../pages/admin/AdminAnalytics'));
const AdminInventory = lazyWithReload(() => import('../pages/admin/AdminInventory'));
const AdminOrders = lazyWithReload(() => import('../pages/admin/AdminOrders'));
const AdminOrderDetail = lazyWithReload(() => import('../pages/admin/AdminOrderDetail'));
const AdminShipping = lazyWithReload(() => import('../pages/admin/AdminShipping'));
const AdminCustomers = lazyWithReload(() => import('../pages/admin/AdminCustomers'));
const AdminReviews = lazyWithReload(() => import('../pages/admin/AdminReviews'));
const PricingMasterPage = lazyWithReload(() => import('../pages/admin/pricing/PricingMasterPage'));
const AdminActivity = lazyWithReload(() => import('../pages/admin/AdminActivity'));
const AdminEmails = lazyWithReload(() => import('../pages/admin/AdminEmails'));
const AdminAbandoned = lazyWithReload(() => import('../pages/admin/AdminAbandoned'));
const StopBagRemindersPage = lazyWithReload(() => import('../pages/info/StopBagRemindersPage'));
const AdminSettings = lazyWithReload(() => import('../pages/admin/AdminSettings'));
const AdminChatHistory = lazyWithReload(() => import('../pages/admin/AdminChatHistory'));

const AdminProducts = lazyWithReload(() => import('../pages/admin/AdminProducts'));
const ProductEditorPage = lazyWithReload(() => import('../pages/admin/products/ProductEditorPage'));

const AdminKits = lazyWithReload(() => import('../pages/admin/AdminKits'));
const SetEditorPage = lazyWithReload(() => import('../pages/admin/kits/SetEditorPage'));

const AdminCategories = lazyWithReload(() => import('../pages/admin/AdminCategories'));
const AdminCategoryForm = lazyWithReload(() => import('../pages/admin/AdminCategoryForm'));

const AdminCollections = lazyWithReload(() => import('../pages/admin/AdminCollections'));
const AdminCollectionForm = lazyWithReload(() => import('../pages/admin/AdminCollectionForm'));

const AdminBanners = lazyWithReload(() => import('../pages/admin/AdminBanners'));
const AdminBannerForm = lazyWithReload(() => import('../pages/admin/AdminBannerForm'));

const AdminCoupons = lazyWithReload(() => import('../pages/admin/AdminCoupons'));
const AdminCouponForm = lazyWithReload(() => import('../pages/admin/AdminCouponForm'));

const AdminStaff = lazyWithReload(() => import('../pages/admin/AdminStaff'));
const AdminStaffForm = lazyWithReload(() => import('../pages/admin/AdminStaffForm'));
const AdminRoles = lazyWithReload(() => import('../pages/admin/AdminRoles'));

// ============================================
// MASTER PANEL 🆕
// ============================================
const MasterPanelHub = lazyWithReload(() => import('../pages/admin/master/MasterPanelHub'));
const MasterListPage = lazyWithReload(() => import('../pages/admin/master/MasterListPage'));
const MasterFormPage = lazyWithReload(() => import('../pages/admin/master/MasterFormPage'));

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
          Browse Jewellery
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
          <Route path="price-alerts/cancel" element={<StopPriceAlertPage />} />
          <Route path="bag-reminders/stop" element={<StopBagRemindersPage />} />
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
          {/* open to guests: they fill their details, then sign in only to pay */}
          <Route path="checkout" element={<CheckoutPage />} />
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

        <Route
          path="/forgot-password"
          element={
            <PublicRoute>
              <AuthLayout />
            </PublicRoute>
          }
        >
          <Route index element={<ForgotPasswordPage />} />
        </Route>

        {/* ADMIN LOGIN (separate from customer login) */}
        {/* printable tax invoice / gift slip — no site chrome */}
        <Route path="/invoice/:id" element={<ProtectedRoute><InvoicePage /></ProtectedRoute>} />
        <Route path="/report/sales" element={<ProtectedRoute adminOnly><RequireAccess module="reports"><SalesReportPage /></RequireAccess></ProtectedRoute>} />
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
          <Route index element={<AdminHome dashboard={<AdminDashboard />} />} />
          <Route path="analytics" element={<RequireAccess module="reports"><AdminAnalytics /></RequireAccess>} />

          <Route path="products" element={<RequireAccess module="catalogue"><AdminProducts /></RequireAccess>} />
          <Route path="products/new" element={<RequireAccess module="catalogue" level="write"><ProductEditorPage /></RequireAccess>} />
          <Route path="products/:id/edit" element={<RequireAccess module="catalogue" level="write"><ProductEditorPage /></RequireAccess>} />

          <Route path="kits" element={<RequireAccess module="catalogue"><AdminKits /></RequireAccess>} />
          <Route path="kits/new" element={<RequireAccess module="catalogue" level="write"><SetEditorPage /></RequireAccess>} />
          <Route path="kits/:id/edit" element={<RequireAccess module="catalogue" level="write"><SetEditorPage /></RequireAccess>} />

          <Route path="inventory" element={<RequireAccess module="inventory"><AdminInventory /></RequireAccess>} />

          <Route path="categories" element={<RequireAccess module="catalogue"><AdminCategories /></RequireAccess>} />
          <Route path="categories/new" element={<RequireAccess module="catalogue" level="write"><AdminCategoryForm /></RequireAccess>} />
          <Route path="categories/:id/edit" element={<RequireAccess module="catalogue" level="write"><AdminCategoryForm /></RequireAccess>} />

          <Route path="collections" element={<RequireAccess module="catalogue"><AdminCollections /></RequireAccess>} />
          <Route path="collections/new" element={<RequireAccess module="catalogue" level="write"><AdminCollectionForm /></RequireAccess>} />
          <Route path="collections/:id/edit" element={<RequireAccess module="catalogue" level="write"><AdminCollectionForm /></RequireAccess>} />

          <Route path="banners" element={<RequireAccess module="content"><AdminBanners /></RequireAccess>} />
          <Route path="banners/new" element={<RequireAccess module="content" level="write"><AdminBannerForm /></RequireAccess>} />
          <Route path="banners/:id/edit" element={<RequireAccess module="content" level="write"><AdminBannerForm /></RequireAccess>} />

          <Route path="orders" element={<RequireAccess module="orders"><AdminOrders /></RequireAccess>} />
          <Route path="orders/:id" element={<RequireAccess module="orders"><AdminOrderDetail /></RequireAccess>} />
          <Route path="shipping" element={<RequireAccess module="orders"><AdminShipping /></RequireAccess>} />

          <Route path="coupons" element={<RequireAccess module="coupons"><AdminCoupons /></RequireAccess>} />
          <Route path="coupons/new" element={<RequireAccess module="coupons" level="write"><AdminCouponForm /></RequireAccess>} />
          <Route path="coupons/:id/edit" element={<RequireAccess module="coupons" level="write"><AdminCouponForm /></RequireAccess>} />

          <Route path="customers" element={<RequireAccess module="customers"><AdminCustomers /></RequireAccess>} />
          <Route path="reviews" element={<RequireAccess module="reviews"><AdminReviews /></RequireAccess>} />

          <Route path="staff" element={<RequireAccess ownerOnly><AdminStaff /></RequireAccess>} />
          <Route path="staff/new" element={<RequireAccess ownerOnly><AdminStaffForm /></RequireAccess>} />
          <Route path="roles" element={<RequireAccess ownerOnly><AdminRoles /></RequireAccess>} />

          <Route path="pricing" element={<RequireAccess module="pricing"><PricingMasterPage /></RequireAccess>} />

          {/* 🆕 MASTER PANEL */}
          <Route path="master" element={<RequireAccess module="pricing"><MasterPanelHub /></RequireAccess>} />
          <Route path="master/:masterKey" element={<RequireAccess module="pricing"><MasterListPage /></RequireAccess>} />
          <Route path="master/:masterKey/new" element={<RequireAccess module="pricing" level="write"><MasterFormPage /></RequireAccess>} />
          <Route path="master/:masterKey/:id/edit" element={<RequireAccess module="pricing" level="write"><MasterFormPage /></RequireAccess>} />

          <Route path="chat-history" element={<RequireAccess module="chat"><AdminChatHistory /></RequireAccess>} />

          <Route path="activity" element={<RequireAccess module="activity"><AdminActivity /></RequireAccess>} />
          <Route path="emails" element={<RequireAccess module="customers"><AdminEmails /></RequireAccess>} />
          <Route path="abandoned" element={<RequireAccess module="customers"><AdminAbandoned /></RequireAccess>} />
          <Route path="settings" element={<RequireAccess module="settings"><AdminSettings /></RequireAccess>} />
        </Route>
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;