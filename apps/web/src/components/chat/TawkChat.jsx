import { useEffect, useRef, useState } from 'react';
import TawkMessengerReact from '@tawk.to/tawk-messenger-react';
import { useAuth } from '../../context/AuthContext';

// Public Tawk.to IDs (embedded in every embed script)
const TAWK_PROPERTY_ID = '6aba3a03497bdf3441c94e15';
const TAWK_WIDGET_ID = '1k3jn59ge';

// ============================================
// Wipe Tawk.to session data from the browser
// ============================================
const clearTawkStorage = () => {
  try {
    // Cookies — try every possible scope
    const cookies = document.cookie.split(';');
    for (const c of cookies) {
      const name = c.split('=')[0].trim();
      if (name.toLowerCase().includes('tawk')) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname};`;
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.${window.location.hostname};`;
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.tawk.to;`;
      }
    }

    // LocalStorage
    Object.keys(localStorage).forEach((k) => {
      if (k.toLowerCase().includes('tawk')) {
        localStorage.removeItem(k);
      }
    });

    // SessionStorage
    Object.keys(sessionStorage).forEach((k) => {
      if (k.toLowerCase().includes('tawk')) {
        sessionStorage.removeItem(k);
      }
    });
  } catch (e) {
    // Silently ignore — some browsers restrict storage in private mode
  }
};

// ============================================
// TawkChat component
// ============================================
const TawkChat = () => {
  const { user, isAuthenticated } = useAuth();
  const tawkRef = useRef(null);

  // Track previous auth state so we can detect changes
  const prevAuthRef = useRef(undefined);
  const prevUserIdRef = useRef(undefined);

  // key forces the widget to fully unmount + remount on reset
  const [tawkKey, setTawkKey] = useState(0);

  // ============================================
  // Watch auth changes — reset chat session
  // ============================================
  useEffect(() => {
    const currentUserId = user?.id || null;

    // First render — just record initial state
    if (prevAuthRef.current === undefined) {
      prevAuthRef.current = isAuthenticated;
      prevUserIdRef.current = currentUserId;
      return;
    }

    const authChanged = prevAuthRef.current !== isAuthenticated;
    const userChanged = prevUserIdRef.current !== currentUserId;

    if (!authChanged && !userChanged) return;

    console.log('🔄 Auth changed — resetting Tawk chat session', {
      from: { auth: prevAuthRef.current, userId: prevUserIdRef.current },
      to: { auth: isAuthenticated, userId: currentUserId },
    });

    // 1. End the current chat on Tawk's side
    try {
      if (window.Tawk_API?.endChat) {
        window.Tawk_API.endChat();
      }
    } catch (e) {
      // Widget may not be ready — that's fine
    }

    // 2. Wipe client-side session storage
    clearTawkStorage();

    // 3. Force the widget to remount (reloads iframe with fresh session)
    setTawkKey((k) => k + 1);

    // 4. Update our prev refs
    prevAuthRef.current = isAuthenticated;
    prevUserIdRef.current = currentUserId;
  }, [isAuthenticated, user]);

  // ============================================
  // Widget loaded callback
  // ============================================
  const handleLoad = () => {
    console.log('✅ Tawk widget loaded');

    // If the user is already logged in, identify them
    if (isAuthenticated && user && tawkRef.current) {
      try {
        tawkRef.current.visitor = {
          name: user.name,
          email: user.email,
        };
      } catch (e) {
        console.warn('Could not identify Tawk visitor:', e);
      }
    }
  };

  return (
    <TawkMessengerReact
      key={tawkKey}
      ref={tawkRef}
      propertyId={TAWK_PROPERTY_ID}
      widgetId={TAWK_WIDGET_ID}
      onLoad={handleLoad}
    />
  );
};

export default TawkChat;