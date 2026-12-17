import { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  // Read the saved session synchronously, so the very first render already knows
  // the visitor is signed in (otherwise pages like Checkout briefly see a guest
  // with an empty bag and redirect away on refresh).
  // The sign-in itself is an httpOnly cookie; "user" in storage is only the profile we
  // show, and it is checked with the server right after the page loads.
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser) return JSON.parse(storedUser);
    } catch {
      try { localStorage.removeItem('user'); } catch { /* blocked */ }
    }
    return null;
  });
  const [loading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    // the API client tells us when the session is really gone
    const onSignedOut = () => setUser(null);
    window.addEventListener('luxe-signed-out', onSignedOut);
    // confirm the remembered session (refreshes the cookie if needed)
    if (user) {
      authService.getCurrentUser()
        .then((r) => {
          if (!r?.data) return;
          // only replace the user object if something really changed, so pages that
          // react to "user" (e.g. checkout) don't run their effects again for nothing
          const fresh = { id: r.data.id, name: r.data.name, email: r.data.email, phone: r.data.phone ?? null, role: r.data.role, access: r.data.access };
          setUser((cur) => {
            // staff permissions may have changed since the last visit
            const same = cur && ['id', 'name', 'email', 'role'].every((k) => cur[k] === fresh[k])
              && JSON.stringify(cur.access ?? null) === JSON.stringify(fresh.access ?? null);
            if (same) return cur;
            const u = { ...cur, ...fresh };
            try { localStorage.setItem('user', JSON.stringify(u)); } catch { /* blocked */ }
            return u;
          });
        })
        .catch(() => { /* handled by the API client */ });
    }
    return () => window.removeEventListener('luxe-signed-out', onSignedOut);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================================
  // REGISTER
  // ============================================
  const register = async (data) => {
    try {
      setError(null);
      const response = await authService.register(data);

      if (response.success) {
        const { user } = response.data;
        localStorage.setItem('user', JSON.stringify(user));
        setUser(user);
        return { success: true, data: response.data };
      }

      setError(response.message);
      return { success: false, message: response.message };
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.errors?.[0]?.message ||
        'Registration failed';
      setError(message);
      return { success: false, message };
    }
  };

  // a session handed back by another flow (e.g. password reset)
  const startSession = ({ user: u }) => {
    localStorage.setItem('user', JSON.stringify(u));
    setUser(u);
  };

  // ============================================
  // LOGIN
  // ============================================
  const login = (data) => performLogin(authService.login, data);
  const adminLogin = (data) => performLogin(authService.adminLogin, data);

  const performLogin = async (loginFn, data) => {
    try {
      setError(null);
      const response = await loginFn(data);

      if (response.success) {
        const { user } = response.data;
        localStorage.setItem('user', JSON.stringify(user));
        setUser(user);
        return { success: true, data: response.data };
      }

      setError(response.message);
      return { success: false, message: response.message };
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.errors?.[0]?.message ||
        'Login failed';
      setError(message);
      return { success: false, message };
    }
  };

  // ============================================
  // LOGOUT
  // ============================================
  const logout = () => {
    authService.logout().catch(() => { /* cookies may already be gone */ });
    localStorage.removeItem('user');
    setUser(null);
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'ADMIN';

  return (
    <AuthContext.Provider
      value={{
        user,
        startSession,
        loading,
        error,
        register,
        login,
        adminLogin,
        logout,
        updateUser,
        isAuthenticated,
        isAdmin
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};