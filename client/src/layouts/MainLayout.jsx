import { Outlet } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import TawkChat from '../components/chat/TawkChat';
import MiniBag from '../components/layout/MiniBag';

const MainLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-obsidian-900 relative">
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Fixed Navbar */}
        <Navbar />

        {/* Main — padding-top compensates for fixed Navbar height */}
        <main className="flex-grow pt-[104px] lg:pt-[116px]">
          <Outlet />
        </main>

        <Footer />
      </div>

      {/* bag drawer opened by "Add to bag" */}
      <MiniBag />

      {/* AI Chatbot widget */}
      <TawkChat />
    </div>
  );
};

export default MainLayout;