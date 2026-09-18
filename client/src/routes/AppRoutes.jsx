import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Layouts — eager loaded because they wrap every page
import MainLayout from '../layouts/MainLayout';
import AuthLayout from '../layouts/AuthLayout';
import AdminLayout from '../layouts/AdminLayout';
import Loader from '../components/common/Loader';

// ============================================
// LAZY LOAD PAGES
// ============================================
const HomePage = lazy(() => import('../pages/home/HomePage'));
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'));

const ProductsPage = lazy(() => import('../pages/products/ProductsPage'));
const ProductDetailPage = lazy(() => import('../pages/products/ProductDetailPage'));
const CategoryPage = lazy(() => import('../pages/categories/CategoryPage'));
const CollectionsPage = lazy(() => import('../pages/collections/CollectionsPage'));
const CollectionPage = lazy(() => import('../pages/collections/CollectionPage'));

const CartPage = lazy(() => import('../pages/cart/CartPage'));
const CheckoutPage = lazy(() => import('../pages/checkout/CheckoutPage'));
const OrderSuccessPage = lazy(() => import('../pages/checkout/OrderSuccessPage'));

const AccountPage = lazy(() => import('../pages/account/AccountPage'));
const OrdersPage = lazy(() => import('../pages/account/OrdersPage'));
const OrderDetailPage = lazy(() => import('../pages/account/OrderDetailPage'));
const AddressesPage = lazy(() => import('../pages/account/AddressesPage'));
const WishlistPage = lazy(() => import('../pages/account/WishlistPage'));

// Admin — lazy load all
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'));
const AdminAnalytics = lazy(() => import('../pages/admin/AdminAnalytics'));
const AdminProducts = lazy(() => import('../pages/admin/AdminProducts'));
const AdminInventory = lazy(() => import('../pages/admin/AdminInventory'));
const AdminOrders = lazy(() => import('../pages/admin/AdminOrders'));
const AdminOrderDetail = lazy(() => import('../pages/admin/AdminOrderDetail'));
const AdminShipping = lazy(() => import('../pages/admin/AdminShipping'));
const AdminCustomers = lazy(() => import('../pages/admin/AdminCustomers'));
const AdminCategories = lazy(() => import('../pages/admin/AdminCategories'));
const AdminCollections = lazy(() => import('../pages/admin/AdminCollections'));
const AdminBanners = lazy(() => import('../pages/admin/AdminBanners'));
const AdminCoupons = lazy(() => import('../pages/admin/AdminCoupons'));
const AdminReviews = lazy(() => import('../pages/admin/AdminReviews'));
const AdminStaff = lazy(() => import('../pages/admin/AdminStaff'));
const AdminActivity = lazy(() => import('../pages/admin/AdminActivity'));
const AdminSettings = lazy(() => import('../pages/admin/AdminSettings'));

// ============================================
// SUSPENSE FALLBACK
// ============================================
const PageLoader = () => (
  <div className="flex justify-center items-center min-h-[70vh]">
    <Loader size="lg" />
  </div>
);

// ============================================
// 404
// ============================================
const NotFound = () => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] px-4">
    <h1 className="text-6xl font-serif font-bold text-ink-900 mb-4">404</h1>
    <p className="text-xl text-taupe-500 mb-8">Page not found</p>
    <a href="/" className="btn btn-primary">
      Go Home
    </a>
  </div>
);

// ============================================
// PROTECTED / PUBLIC WRAPPERS
// ============================================
const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader size="lg" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'ADMIN') return <Navigate to="/" replace />;

  return children;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader size="lg" />
      </div>
    );
  }

  if (user) return <Navigate to="/" replace />;

  return children;
};

// ============================================
// APP ROUTES
// ============================================
const AppRoutes = () => {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<HomePage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="products/:slug" element={<ProductDetailPage />} />
          <Route path="categories/:slug" element={<CategoryPage />} />
          <Route path="collections" element={<CollectionsPage />} />
          <Route path="collections/:slug" element={<CollectionPage />} />
          <Route path="cart" element={<CartPage />} />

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
          <Route path="products/new" element={<AdminProducts />} />
          <Route path="products/:id/edit" element={<AdminProducts />} />
          <Route path="inventory" element={<AdminInventory />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="collections" element={<AdminCollections />} />
          <Route path="banners" element={<AdminBanners />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="orders/:id" element={<AdminOrderDetail />} />
          <Route path="shipping" element={<AdminShipping />} />
          <Route path="coupons" element={<AdminCoupons />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="reviews" element={<AdminReviews />} />
          <Route path="staff" element={<AdminStaff />} />
          <Route path="activity" element={<AdminActivity />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;