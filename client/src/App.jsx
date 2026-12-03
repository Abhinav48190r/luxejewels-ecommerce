import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import ScrollToTop from './components/common/ScrollToTop';
import AppRoutes from './routes/AppRoutes';

function App() {

  return (
    <>
      <ScrollToTop />

      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <AppRoutes />
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          // theme tokens switch with light/dark on their own
          style: {
            background: 'var(--color-surface)',
            color: 'var(--color-text)',
            border: '1px solid var(--color-border-strong)',
            borderRadius: 'var(--radius-control)',
            boxShadow: 'var(--shadow-float)',
            fontSize: '14px',
          },
          success: { duration: 3000 },
          error: { duration: 4000 },
        }}
      />
    </>
  );
}

export default App;