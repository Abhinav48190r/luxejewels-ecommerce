import { Toaster } from 'react-hot-toast';
import { useTheme } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import ScrollToTop from './components/common/ScrollToTop';
import AppRoutes from './routes/AppRoutes';

function App() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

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
          style: isDark
            ? {
                background: '#1F1F1F',
                color: '#F5F5F5',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
              }
            : {
                background: '#FFFFFF',
                color: '#0A0A0A',
                border: '1px solid rgba(10, 10, 10, 0.08)',
                boxShadow: '0 8px 32px rgba(10, 10, 10, 0.12)',
              },
          success: { duration: 3000 },
          error: { duration: 4000 },
        }}
      />
    </>
  );
}

export default App;