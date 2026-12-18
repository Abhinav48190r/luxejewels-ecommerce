import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import TawkChat from '../components/chat/TawkChat';
import MiniBag from '../components/layout/MiniBag';
import ErrorBoundary from '../components/common/ErrorBoundary';
import ConsentBanner from '../components/layout/ConsentBanner';

const MainLayout = () => {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen flex flex-col bg-obsidian-900 relative">
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Fixed Navbar */}
        <Navbar />

        {/* Main — padding-top compensates for fixed Navbar height */}
        <main className="flex-grow pt-[104px] lg:pt-[116px]">
          {/* a crashing page keeps the header and footer; another page clears it */}
          <ErrorBoundary resetKey={pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>

        <Footer />
      </div>

      {/* bag drawer opened by "Add to bag" */}
      <MiniBag />

      {/* AI Chatbot widget */}
      <TawkChat />

      {/* cookie choices (only once Tag Manager is set up in Admin → Settings → Analytics) */}
      <ConsentBanner />
    </div>
  );
};

export default MainLayout;
