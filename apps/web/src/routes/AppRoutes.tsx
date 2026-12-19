import { Suspense, type ReactNode } from 'react';
import lazyWithReload from '../utils/lazyWithReload';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import RequireAccess from '../components/admin/RequireAccess';
import AdminHome from '../components/admin/AdminHome';

import MainLayout from '../layouts/MainLayout';
import AuthLayout from '../layouts/AuthLayout';
import AdminLayout from '../layouts/AdminLayout';
import Loader from '../components/common/Loader';
import NotFoundPage from '../pages/NotFoundPage';

// ============================================
// LAZY LOAD — PUBLIC
// ============================================
const HomePage = lazyWithReload(() => import('../pages/home/HomePage'));
const LoginPage = lazyWithReload(() => import('../pages/auth/LoginPage'));
const InvoicePage = lazyWithReload(() => import('../pages/account/InvoicePage'));
const ForgotPasswordPage = lazyWithReload(() => import('../pages/auth/ForgotPasswordPage'));
const StopPriceAlertPage = lazyWithReload(() => import('../pages/info/StopPriceAlertPage'));
const NewsletterUnsubscribePage = lazyWithReload(() => import('../pages/info/NewsletterUnsubscribePage'));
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
const GrievancePage = lazyWithReload(() => import('../pages/legal/GrievancePage'));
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
const AdminNewsletter = lazyWithReload(() => import('../pages/admin/AdminNewsletter'));
const AdminCustomerDetail = lazyWithReload(() => import('../pages/admin/AdminCustomerDetail'));
const AdminPages = lazyWithReload(() => import('../pages/admin/AdminPages'));
const AdminMessages = lazyWithReload(() => import('../pages/admin/AdminMessages'));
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

// only internal paths, never another site
export const safeReturn = (p: unknown): string => (typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') && !p.startsWith('/login') && !p.startsWith('/register') ? p : '/');

const ProtectedRoute = ({ children, adminOnly = false }: { children: ReactNode; adminOnly?: boolean }) => {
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

const PublicRoute = ({ children }: { children: ReactNode }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader size="lg" />
      </div>
    );
  }

  const from = (location.state as { from?: unknown } | null)?.from;
  if (user) return <Navigate to={safeReturn(from)} replace />;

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

          <Route path="cart" element={<CartPage />} />

          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="terms" element={<TermsPage />} />
          <Route path="shipping" element={<ShippingPage />} />
          <Route path="grievance" element={<GrievancePage />} />
          <Route path="about" element={<InfoPage />} />
          <Route path="faq" element={<InfoPage />} />
          <Route path="contact" element={<InfoPage />} />
          <Route path="size-guide" element={<InfoPage />} />
          <Route path="care" element={<InfoPage />} />
          <Route path="price-alerts/cancel" element={<StopPriceAlertPage />} />
          <Route path="newsletter/unsubscribe" element={<NewsletterUnsubscribePage />} />
          <Route path="bag-reminders/stop" element={<StopBagRemindersPage />} />
          <Route path="sustainability" element={<InfoPage />} />
          <Route path="certifications" element={<InfoPage />} />
          <Route path="press" element={<InfoPage />} />

          {/* open to guests: their list is kept in this browser until they sign in */}
          <Route path="wishlist" element={<WishlistPage />} />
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

          <Route path="*" element={<NotFoundPage />} />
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
          <Route path="customers/:id" element={<RequireAccess module="customers"><AdminCustomerDetail /></RequireAccess>} />
          <Route path="newsletter" element={<RequireAccess module="customers"><AdminNewsletter /></RequireAccess>} />
          <Route path="messages" element={<RequireAccess module="customers"><AdminMessages /></RequireAccess>} />
          <Route path="pages" element={<RequireAccess module="content"><AdminPages /></RequireAccess>} />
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
          <Route path="*" element={<NotFoundPage admin />} />
        </Route>
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;