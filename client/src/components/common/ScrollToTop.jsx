import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    // Don't scroll top when using browser back/forward
    const navigationEntries = window.performance.getEntriesByType('navigation');
    const navigationType = navigationEntries[0]?.type;

    if (navigationType === 'back_forward') {
      return;
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
};

export default ScrollToTop;